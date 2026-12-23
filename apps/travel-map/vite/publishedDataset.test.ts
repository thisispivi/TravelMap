import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { build, createServer } from "vite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { photoManifests } from "./photoManifests.ts";
import { isTripOver, publishedDataset } from "./publishedDataset.ts";

let root: string;

/**
 * Writes one document of the made-up dataset.
 * @param path - Path below `data/`
 * @param value - Its content
 */
function write(path: string, value: unknown): void {
  const file = join(root, "data", path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value));
}

/**
 * Writes a city document.
 * @param id - The city id, which is also its name
 */
function writeCity(id: string): void {
  write(`cities/IT/${id}/${id}.json`, {
    coordinates: [9, 45],
    countryId: "IT",
    id,
    name: id,
    timeZone: "Europe/Rome",
  });
}

/**
 * Builds a one-stay trip with an album named after its city.
 * @param id - The trip id
 * @param cityId - Where the stay is
 * @param eDate - The last day
 * @returns The authored trip
 */
function trip(id: string, cityId: string, eDate?: string): object {
  return {
    eDate,
    id,
    originCityId: "Home",
    sDate: "2026-01-01",
    steps: [
      {
        checkIn: "2026-01-01",
        checkOut: "2026-01-02",
        cityId,
        photoPath: `IT/${cityId}/album`,
        type: "stay",
      },
    ],
    title: id,
  };
}

/**
 * Builds the made-up site and joins everything it would publish.
 * @returns Every output file's name and content
 */
async function published(): Promise<string> {
  const result = await build({
    build: { rolldownOptions: { input: join(root, "main.js") }, write: false },
    configFile: false,
    logLevel: "silent",
    plugins: [
      photoManifests(),
      publishedDataset(join(root, "data"), new Date(2026, 11, 3, 12)),
    ],
    root,
  });
  return JSON.stringify(result);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "published-dataset-"));
  writeFileSync(
    join(root, "main.js"),
    'import * as dataset from "virtual:dataset"; globalThis.dataset = dataset;',
  );
  for (const id of ["Home", "Pasttown", "Secrettown", "Nexttown", "Idletown"])
    writeCity(id);
  for (const id of ["Pasttown", "Secrettown"])
    write(`photos/IT/${id}/album.json`, [
      {
        height: 1,
        original: `/${id}.webp`,
        thumbnail: `/${id}t.webp`,
        width: 1,
      },
    ]);
  write("site.config.json", { futureCityIds: ["Nexttown"] });
  write("trips/past.json", trip("past", "Pasttown", "2026-12-02"));
});

afterEach(() => rmSync(root, { force: true, recursive: true }));

describe("the published dataset", () => {
  it("ships finished trips with their cities and albums, and nothing of a planned one", async () => {
    write("trips/planned.json", trip("planned", "Secrettown", "2027-06-01"));
    const output = await published();

    for (const shipped of ["past", "Home", "Pasttown", "Nexttown"])
      expect(output).toContain(shipped);
    for (const hidden of ["planned", "Secrettown", "Idletown"])
      expect(output).not.toContain(hidden);
  });

  it("escapes markup in the module without changing the data", async () => {
    const homeCityId = "</script>\u2028home";
    write("site.config.json", { homeCityId });
    const server = await createServer({
      appType: "custom",
      configFile: false,
      logLevel: "silent",
      plugins: [publishedDataset(join(root, "data"))],
      root,
      server: { middlewareMode: true, ws: false },
    });
    try {
      const source = await server.pluginContainer.load("\0virtual:dataset");
      expect(JSON.stringify(source)).not.toContain("</script>");
      const dataset = await server.ssrLoadModule("virtual:dataset");
      expect(dataset.config).toMatchObject({ homeCityId });
    } finally {
      await server.close();
    }
  });

  it.each([undefined, "01/09/2027", "2026-13-40"])(
    "stops the build when a trip's end date is %s",
    async (eDate) => {
      write("trips/broken.json", trip("broken", "Secrettown", eDate));
      await expect(published()).rejects.toThrow(/broken\.json/);
    },
  );

  it("compares calendar days, ignoring a time of day", () => {
    expect(isTripOver("2026-12-02T23:59", "2026-12-03")).toBe(true);
    expect(isTripOver("2026-12-03T00:01", "2026-12-03")).toBe(false);
    expect(isTripOver("2026-12-10T18:00", "2026-12-03")).toBe(false);
  });
});
