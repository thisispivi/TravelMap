import { createReadStream } from "node:fs";
import { extname, resolve, sep } from "node:path";

import type { Plugin } from "vite";

const MEDIA_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

/**
 * Resolves a development media request only when it remains below media/.
 * @param {string} mediaRoot - Absolute repository media directory
 * @param {string} requestUrl - Middleware-relative request URL
 * @returns {string} Validated absolute media file path
 */
function resolveMediaPath(mediaRoot: string, requestUrl: string): string {
  const relativePath = decodeURIComponent(requestUrl.split("?")[0]).replace(
    /^\/+/,
    "",
  );
  const path = resolve(mediaRoot, relativePath);
  if (!path.startsWith(`${mediaRoot}${sep}`))
    throw new Error("Only files inside media/ can be served.");
  return path;
}

/**
 * Serves the repository media volume during development without adding it to
 * the production bundle, where nginx owns the same URL prefix.
 * @param {string} mediaRoot - Absolute repository media directory
 * @returns {Plugin} Serve-only Vite plugin
 */
export function mediaServer(mediaRoot: string): Plugin {
  return {
    name: "media-server",
    apply: "serve",

    /**
     * Mounts read-only local media under `/media`.
     * @param {import("vite").ViteDevServer} server - Active Vite server
     * @returns {void}
     */
    configureServer(server): void {
      server.middlewares.use("/media", (request, response) => {
        try {
          const path = resolveMediaPath(mediaRoot, request.url ?? "");
          const contentType = MEDIA_TYPES[extname(path).toLowerCase()];
          if (!contentType) {
            response.writeHead(404);
            response.end();
            return;
          }
          const stream = createReadStream(path);
          stream.on("error", () => {
            if (!response.headersSent) response.writeHead(404);
            response.end();
          });
          response.setHeader(
            "Cache-Control",
            "public, max-age=31536000, immutable",
          );
          response.setHeader("Content-Type", contentType);
          stream.pipe(response);
        } catch {
          response.writeHead(403);
          response.end();
        }
      });
    },
  };
}
