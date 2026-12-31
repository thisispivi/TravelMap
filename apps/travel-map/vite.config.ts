import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { sharedViteConfig } from "@travelmap/ui/vite";
import { defineConfig, mergeConfig } from "vite";
import { qrcode } from "vite-plugin-qrcode";

import { buildInfoDefine } from "./vite/buildInfo.ts";
import { contentSecurityPolicy } from "./vite/contentSecurityPolicy.ts";
import { photoManifests } from "./vite/photoManifests.ts";
import { publishedDataset } from "./vite/publishedDataset.ts";
import { siteBranding } from "./vite/siteBranding.ts";

/*
 * Dependencies grouped by runtime concern, so a chunk's contents change only when
 * that concern's dependencies do and the rest stay cached.
 *
 * List only what the first page load actually needs. Assigning a chunk to a
 * lazily imported dependency makes that chunk a static import, and everything
 * sharing it then loads eagerly too — a catch-all `return "vendor"` used to put
 * a charting library in the same chunk as zod, which preloaded ~250 kB of
 * charting on every visit for a statistics page most visitors never open. Anything absent
 * here is left to automatic splitting, which keeps a dynamic import async.
 */
const CHUNKS_BY_PACKAGE: Record<string, string> = {
  "react-photo-album": "gallery",
  "maplibre-gl": "map",
  "react-map-gl": "map",
  "topojson-client": "map",
  react: "react-core",
  "react-dom": "react-core",
  scheduler: "react-core",
  "react-router": "router",
  "framer-motion": "framer",
  i18next: "i18n",
  "i18next-browser-languagedetector": "i18n",
  "i18next-http-backend": "i18n",
  "react-i18next": "i18n",
  remeda: "utils",
  swr: "vendor",
  zod: "vendor",
};

const siteConfigPath = resolve(
  import.meta.dirname,
  "../../data/site.config.json",
);
const siteConfig: unknown = existsSync(siteConfigPath)
  ? JSON.parse(readFileSync(siteConfigPath, "utf8"))
  : {};

export default defineConfig(
  mergeConfig(sharedViteConfig(import.meta.dirname), {
    plugins: [
      qrcode(),
      photoManifests(),
      publishedDataset(resolve(import.meta.dirname, "../../data")),
      contentSecurityPolicy(
        resolve(import.meta.dirname, "../../docker/security-headers.conf"),
      ),
      siteBranding(siteConfig),
    ],
    base: "/",
    define: buildInfoDefine(import.meta.dirname),
    /* Prepare the lazy album dependency before the first gallery navigation. */
    optimizeDeps: { include: ["react-photo-album"] },
    server: { watch: { usePolling: true } },
    build: {
      license: { fileName: "third-party-licenses.md" },
      target: "esnext",
      chunkSizeWarningLimit: 800,
      minify: "oxc",
      rolldownOptions: {
        output: {
          /**
           * Groups large dependencies by runtime concern for stable cacheable chunks.
           * @param {string} id - The resolved module identifier
           * @returns {string | undefined} The manual chunk name when the module is grouped
           */
          manualChunks(id: string) {
            const path = id.replace(/\\/g, "/");
            const marker = "node_modules/";
            const at = path.lastIndexOf(marker);
            if (at === -1) return;

            /*
             * Read the package name from the last node_modules segment rather than
             * testing the whole id for substrings: pnpm nests a dependency's own
             * copies under its parent, so some-wrapper/node_modules/react/...
             * has to read as `react` and not match an earlier rule by accident.
             */
            const segments = path.slice(at + marker.length).split("/");
            const name = segments[0]?.startsWith("@")
              ? `${segments[0]}/${segments[1]}`
              : (segments[0] ?? "");

            return CHUNKS_BY_PACKAGE[name];
          },
        },
      },
    },
    envDir: "../..",
  }),
);
