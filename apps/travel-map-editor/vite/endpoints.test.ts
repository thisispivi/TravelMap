import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { unzipSync } from "fflate";
import {
  createServer as createViteServer,
  normalizePath,
  type ViteDevServer,
} from "vite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { assetWriter } from "./assetWriter.ts";
import { cityIndex } from "./cityIndex.ts";
import { dataExport } from "./dataExport.ts";
import { dataWriter } from "./dataWriter.ts";
import { snapshots } from "./snapshots.ts";

let root: string;
let origin: string;
let server: Server;
let vite: ViteDevServer;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "travelmap-endpoints-"));
  vite = await createViteServer({
    configFile: false,
    root,
    server: { middlewareMode: true, watch: null },
    plugins: [
      dataWriter(root),
      dataExport(root),
      assetWriter(join(root, "logos")),
      snapshots(join(root, "snapshots")),
      cityIndex(),
    ],
  });
  server = createServer(vite.middlewares);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("Missing test server port");
  origin = `http://127.0.0.1:${address.port}`;
});

afterEach(async () => {
  server.closeAllConnections();
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  await vite.close();
  await rm(root, { recursive: true, force: true });
});

/**
 * Sends a JSON request through the actual middleware stack.
 * @param {string} endpoint - Mounted endpoint
 * @param {unknown} body - Untrusted payload
 * @returns {Promise<Response>} HTTP response
 */
function post(endpoint: string, body: unknown): Promise<Response> {
  return fetch(`${origin}${endpoint}`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json", Origin: origin },
  });
}

describe("local editor endpoints", () => {
  it("validates document contents before replacing an existing file", async () => {
    const path = "site.config.json";
    const value = { site: { name: "Original" } };
    expect(
      (await post("/__data/write", { path, value, base: null })).status,
    ).toBe(200);
    const response = await post("/__data/write", {
      path,
      value: { token: "sensitive-input" },
      base: value,
    });
    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain("sensitive-input");
    expect(JSON.parse(await readFile(join(root, path), "utf8"))).toEqual(value);
    expect((await readdir(root)).some((name) => name.endsWith(".tmp"))).toBe(
      false,
    );
  });

  it("keeps the page from reloading its store for the editor's own saves", async () => {
    const path = "site.config.json";
    await post("/__data/write", { base: null, path, value: {} });
    const hook = vite.config.plugins.find(
      ({ name }) => name === "data-writer",
    )?.hotUpdate;
    if (typeof hook !== "object") throw new Error("Missing hot update hook");
    const file = normalizePath(join(root, path));
    const saved = await readFile(join(root, path), "utf8");

    /** Passes the file through the hook, holding the given contents. */
    const update = (contents: string): unknown =>
      Reflect.apply(hook.handler, undefined, [
        { file, read: () => contents, type: "update" },
      ]);

    expect(await update(saved)).toEqual([]);
    expect(await update('{"locales":[]}')).toBeUndefined();
  });

  it("allows only one of two concurrent writes from the same baseline", async () => {
    const path = "site.config.json";
    const base = { site: { name: "Original" } };
    await post("/__data/write", { path, value: base, base: null });
    const responses = await Promise.all(
      ["First", "Second"].map((name) =>
        post("/__data/write", { path, base, value: { site: { name } } }),
      ),
    );
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
  });

  it("refuses stale deletes and recreation of a file removed by another writer", async () => {
    const path = "site.config.json";
    const base = { site: { name: "Original" } };
    await post("/__data/write", { path, value: base, base: null });
    expect((await post("/__data/delete", { path, base: {} })).status).toBe(409);
    expect((await post("/__data/delete", { path, base })).status).toBe(200);
    expect(
      (await post("/__data/write", { path, base, value: base })).status,
    ).toBe(409);
  });

  it("saves over a file that still carries retired settings, leaving them out", async () => {
    const path = join(root, "site.config.json");
    await writeFile(
      path,
      JSON.stringify({
        site: { name: "Map" },
        trips: { groupByCitiesCutoffYear: 2022 },
      }),
    );
    const response = await post("/__data/write", {
      path: "site.config.json",
      base: { site: { name: "Map" } },
      value: { site: { name: "Renamed" } },
    });
    expect(response.status).toBe(200);
    expect(JSON.parse(await readFile(path, "utf8"))).toEqual({
      site: { name: "Renamed" },
    });
  });

  it("compares JSON values independently of property order", async () => {
    await writeFile(
      join(root, "site.config.json"),
      '{"site":{"name":"Map","author":"Me"}}',
    );
    const response = await post("/__data/write", {
      path: "site.config.json",
      base: { site: { author: "Me", name: "Map" } },
      value: {},
    });
    expect(response.status).toBe(200);
  });

  it("exports the data folder with its logos as a zip, leaving links, hidden files and partial writes out", async () => {
    await post("/__data/write", {
      path: "site.config.json",
      value: { site: { name: "Map" } },
      base: null,
    });
    await mkdir(join(root, "logos"), { recursive: true });
    await writeFile(join(root, "logos", "airline.svg"), "<svg/>");
    await writeFile(join(root, "half-written.json.tmp"), "{");
    await writeFile(join(root, ".DS_Store"), "");
    const outside = await mkdtemp(join(tmpdir(), "travelmap-outside-"));
    await writeFile(join(outside, "secret.txt"), "secret");
    await symlink(outside, join(root, "linked"), "junction");

    const response = await fetch(`${origin}/__export`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const files = unzipSync(new Uint8Array(await response.arrayBuffer()));
    expect(Object.keys(files).toSorted()).toEqual([
      "data/logos/airline.svg",
      "data/site.config.json",
    ]);
    expect(new TextDecoder().decode(files["data/logos/airline.svg"])).toBe(
      "<svg/>",
    );
    await rm(outside, { recursive: true, force: true });
  });

  it("refuses a read another website triggers, which carries no Origin", async () => {
    const statuses = await Promise.all(
      ["cross-site", "same-site", "same-origin", "none"].map(
        async (site) =>
          (
            await fetch(`${origin}/__export`, {
              headers: { "Sec-Fetch-Site": site },
            })
          ).status,
      ),
    );
    expect(statuses).toEqual([403, 403, 200, 200]);
  });

  it("rejects cross-origin requests and returns responses for unsupported methods", async () => {
    const response = await fetch(`${origin}/__data/write`, {
      method: "POST",
      headers: {
        Origin: "https://example.com",
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    expect(response.status).toBe(403);
    expect((await fetch(`${origin}/__data/write`)).status).toBe(405);
    expect((await fetch(`${origin}/__assets/write`)).status).toBe(405);
  });

  it("rejects traversal and linked directories", async () => {
    expect(
      (await post("/__data/write", { path: "../outside.json", value: {} }))
        .status,
    ).toBe(400);
    await symlink(root, join(root, "photos"), "junction");
    expect(
      (await post("/__data/write", { path: "photos/escape.json", value: [] }))
        .status,
    ).toBe(400);
    await expect(readFile(join(root, "escape.json"))).rejects.toThrow();
  });

  it("rejects malformed JSON without returning its contents", async () => {
    const response = await fetch(`${origin}/__data/write`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"private": secret}',
    });
    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain("secret");
  });

  it("rejects missing coordinates and unbounded city searches", async () => {
    for (const query of [
      "/timezone",
      "/timezone?lat=91&lon=0",
      "?q=Rome&limit=-1",
      "?q=Rome&limit=100000",
    ])
      expect((await fetch(`${origin}/__cities${query}`)).status).toBe(400);
  });

  it("keeps manual snapshots alongside the newest 30 automatic ones", async () => {
    const createdAt = "2026-01-01T00:00:00.000Z";
    for (let index = 0; index <= 31; index++) {
      const reason = index === 0 ? "manual" : "before restore";
      const name = `${String(index).padStart(2, "0")}-${reason.replace(" ", "-")}.json`;
      const response = await post(`/__snapshots?name=${name}`, {
        createdAt,
        documents: [],
        reason,
      });
      expect(response.status).toBe(200);
    }
    const names = await readdir(join(root, "snapshots"));
    expect(names).toContain("00-manual.json");
    expect(names).not.toContain("01-before-restore.json");
    expect(names).toHaveLength(31);
  });

  it("validates snapshot documents and rejects duplicate paths", async () => {
    const document = { path: "site.config.json", value: {} };
    const bundle = {
      createdAt: new Date().toISOString(),
      reason: "test",
      documents: [document],
    };
    expect((await post("/__snapshots?name=test.json", bundle)).status).toBe(
      200,
    );
    expect(
      (
        await post("/__snapshots?name=bad.json", {
          ...bundle,
          documents: [document, document],
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await post("/__snapshots?name=bad.json", {
          ...bundle,
          documents: [{ path: "../outside.json", value: {} }],
        })
      ).status,
    ).toBe(400);
  });

  it("answers a missing snapshot or a garbled map link as a client error", async () => {
    expect((await fetch(`${origin}/__snapshots?name=gone.json`)).status).toBe(
      404,
    );
    expect(
      (await fetch(`${origin}/__data/resolve-map-link?url=not%20a%20url`))
        .status,
    ).toBe(400);
  });
});
