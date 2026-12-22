import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer as createHttpServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { sharedViteConfig } from "@travelmap/ui/vite";
import { createServer } from "vite";
import { expect, it } from "vitest";

it("does not serve backups, uploader files or environment files", async () => {
  const root = mkdtempSync(join(tmpdir(), "vite-preset-"));
  const files = {
    ".data-snapshots/a.json": 403,
    ".env": 403,
    "public.json": 200,
    "scripts/uploader/env/prod.txt": 403,
  };
  for (const name of Object.keys(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), "{}");
  }
  const vite = await createServer({
    ...sharedViteConfig(root),
    configFile: false,
    logLevel: "silent",
    root,
    server: {
      ...sharedViteConfig(root).server,
      middlewareMode: true,
      watch: null,
      ws: false,
    },
  });
  const server = createHttpServer(vite.middlewares);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("No port");
    const statuses = await Promise.all(
      Object.keys(files).map(async (name) => {
        const path = join(root, name).replaceAll("\\", "/").replace(/^\//, "");
        const response = await fetch(
          `http://127.0.0.1:${address.port}/@fs/${path}`,
        );
        return [name, response.status];
      }),
    );
    expect(Object.fromEntries(statuses)).toEqual(files);
  } finally {
    server.close();
    await vite.close();
    rmSync(root, { force: true, recursive: true });
  }
});
