import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createServer } from "vite";
import { expect, it } from "vitest";

import { mediaServer } from "./mediaServer";

it("revalidates photos replaced at the same address", async () => {
  const root = await mkdtemp(join(tmpdir(), "travelmap-media-"));
  const server = await createServer({
    configFile: false,
    root,
    plugins: [mediaServer(root)],
    server: { host: "127.0.0.1", port: 0, watch: null },
  });
  try {
    await server.listen();
    const url = new URL("media/photo.webp", server.resolvedUrls?.local[0]);
    for (const content of ["first", "other"]) {
      await writeFile(join(root, "photo.webp"), content);
      const response = await fetch(url);
      expect(await response.text()).toBe(content);
      expect(response.headers.get("cache-control")).toContain("no-cache");
    }
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
});
