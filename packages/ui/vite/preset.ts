import { resolve } from "node:path";

import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import autoprefixer from "autoprefixer";
import type { UserConfig } from "vite";
import svgr from "vite-plugin-svgr";

import { mediaServer } from "./mediaServer.ts";
import { sharedPublic } from "./sharedPublic.ts";

const stylesDir = resolve(import.meta.dirname, "../src/styles");
const publicDir = resolve(import.meta.dirname, "../public");
const mediaDir = resolve(import.meta.dirname, "../../../media");

/*
 * What the dev servers never hand out through `/@fs/`: Vite's own defaults,
 * which setting the list replaces, then the backups and the uploader's folder.
 */
const PRIVATE_FILES = [
  ".env",
  ".env.*",
  "*.{crt,pem}",
  "**/.git/**",
  "**/.data-snapshots/**",
  "**/scripts/uploader/**",
];

/**
 * The Vite configuration both apps start from, so they compile React the same
 * way (with React Compiler), import SVGs as components, and read the shared
 * design tokens with a bare `@use "variables" as v`. Both also serve the
 * shared public files: flags, map glyphs and common translations, and in
 * development the photos in `media/`. Each app merges its own plugins, server,
 * and build settings on top with `mergeConfig`. In either app, `@/` names the
 * app's own `src`.
 * @param {string} appDir - The app's directory
 * @returns {UserConfig} The shared configuration
 */
export function sharedViteConfig(appDir: string): UserConfig {
  return {
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      svgr(),
      sharedPublic(publicDir),
      mediaServer(mediaDir),
    ],
    server: { fs: { deny: PRIVATE_FILES } },
    css: {
      preprocessorOptions: { scss: { loadPaths: [stylesDir] } },
      postcss: { plugins: [autoprefixer({})] },
    },
    resolve: {
      alias: [{ find: /^@\//, replacement: `${resolve(appDir, "src")}/` }],
      dedupe: ["react", "react-dom", "i18next", "react-i18next"],
    },
  };
}
