import { resolve } from "node:path";

import { sharedViteConfig } from "@travelmap/ui/vite";
import { defineConfig, mergeConfig } from "vite";

import { buildInfoDefine } from "../travel-map/vite/buildInfo.ts";
import { assetWriter } from "./vite/assetWriter.ts";
import { cityIndex } from "./vite/cityIndex.ts";
import { dataExport } from "./vite/dataExport.ts";
import { dataWriter } from "./vite/dataWriter.ts";
import { mediaUploader } from "./vite/mediaUploader.ts";
import { snapshots } from "./vite/snapshots.ts";

export default defineConfig(
  mergeConfig(sharedViteConfig(import.meta.dirname), {
    define: buildInfoDefine(resolve(import.meta.dirname, "../travel-map")),
    plugins: [
      dataWriter(resolve(import.meta.dirname, "../../data")),
      dataExport(resolve(import.meta.dirname, "../../data")),
      assetWriter(resolve(import.meta.dirname, "../../data/logos")),
      cityIndex(),
      mediaUploader(
        resolve(import.meta.dirname, "../.."),
        resolve(import.meta.dirname, "../../data"),
      ),
      snapshots(resolve(import.meta.dirname, "../../.data-snapshots")),
    ],
    envDir: resolve(import.meta.dirname, "../travel-map/env"),
    server: { host: "localhost", port: 5174 },
  }),
);
