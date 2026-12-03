import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createServer } from "vite";
import { afterAll, describe, expect, it } from "vitest";

import { isTripOver, publishedTrips } from "./publishedTrips.ts";

const dir = mkdtempSync(join(tmpdir(), "published-trips-"));
const server = await createServer({
  configFile: false,
  envDir: dir,
  plugins: [publishedTrips(new Date(2026, 11, 3, 12))],
  root: dir,
  server: { middlewareMode: true, watch: null },
});

afterAll(async () => {
  await server.close();
  rmSync(dir, { force: true, recursive: true });
});

/**
 * Writes a trip and imports it the way the site's world does.
 * @param name - The trip file name
 * @param eDate - Its last day
 * @returns The module's default export
 */
async function importTrip(name: string, eDate: string): Promise<unknown> {
  writeFileSync(join(dir, name), JSON.stringify({ eDate, id: name }));
  const module = await server.ssrLoadModule(`/${name}?published-trip`);
  return module.default;
}

describe("publishedTrips", () => {
  it("ships a trip that ended before the build day", async () => {
    expect(await importTrip("past.json", "2026-12-02")).toEqual({
      eDate: "2026-12-02",
      id: "past.json",
    });
  });

  it("leaves out a trip that ends today, later, or is planned", async () => {
    expect(await importTrip("today.json", "2026-12-03")).toBeNull();
    expect(await importTrip("ongoing.json", "2026-12-10T18:00")).toBeNull();
    expect(await importTrip("planned.json", "2027-06-01")).toBeNull();
  });

  it("compares calendar days, ignoring a time of day", () => {
    expect(isTripOver("2026-12-02T23:59", "2026-12-03")).toBe(true);
    expect(isTripOver("2026-12-03T00:01", "2026-12-03")).toBe(false);
  });
});
