import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createServer } from "vite";
import { afterAll, describe, expect, it } from "vitest";

import { photoFlags, photoManifests } from "./photoManifests.ts";

const dir = mkdtempSync(join(tmpdir(), "photo-manifests-"));
const server = await createServer({
  configFile: false,
  plugins: [photoManifests()],
  root: dir,
  server: { middlewareMode: true, watch: null },
});

afterAll(async () => {
  await server.close();
  rmSync(dir, { force: true, recursive: true });
});

/**
 * Writes a manifest and reads its publish flags.
 * @param {string} name - The manifest file name
 * @param {string} manifest - Its contents
 * @returns {string} The flags
 */
function flagsOf(name: string, manifest: string): string {
  writeFileSync(join(dir, name), manifest);
  return photoFlags(join(dir, name));
}

describe("photoFlags", () => {
  it("flags each entry by whether it can be published", () => {
    const photo = {
      height: 2,
      original: "/a.webp",
      thumbnail: "/t.webp",
      width: 3,
    };
    const unfinishedVideo = { ...photo, original: "", youtube: true };

    expect(
      flagsOf("trip.json", JSON.stringify([photo, unfinishedVideo, photo])),
    ).toBe("101");
  });

  it("names the file when a manifest is not JSON at all", () => {
    expect(() => flagsOf("garbled.json", "{")).toThrow(/garbled\.json/);
  });

  it("stops on a malformed manifest and names the file", () => {
    expect(() =>
      flagsOf("broken.json", JSON.stringify([{ original: "/a.webp" }])),
    ).toThrow(/broken\.json/);
  });
});

describe("photoManifests", () => {
  it("still answers when Vite adds its own query parameters", async () => {
    writeFileSync(join(dir, "hmr.json"), JSON.stringify([]));
    const module = await server.ssrLoadModule("/hmr.json?photo-manifest&t=1");

    expect(module.default).toEqual([]);
  });

  it("ships nothing of an unfinished entry but keeps its position", async () => {
    const photo = {
      alt: "Harbour",
      height: 2,
      original: "/a.webp",
      thumbnail: "/t.webp",
      width: 3,
    };
    const draft = {
      alt: "DRAFT-MARKER",
      height: 9,
      original: "",
      thumbnail: "/draft-marker.webp",
      width: 16,
      youtube: true,
    };
    writeFileSync(
      join(dir, "album.json"),
      JSON.stringify([photo, draft, photo]),
    );
    const module = await server.ssrLoadModule("/album.json?photo-manifest");
    const shipped = await server.transformRequest(
      "/album.json?photo-manifest",
      {
        ssr: true,
      },
    );

    expect(module.default).toEqual([photo, null, photo]);
    expect(shipped?.code).not.toMatch(/draft-marker/i);
  });
});
