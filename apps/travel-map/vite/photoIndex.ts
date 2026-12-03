import { readFileSync } from "node:fs";

import type { Plugin } from "vite";
import { z } from "zod";

import {
  hasSource,
  type Image,
  ImageSchema,
  type PublishedImage,
} from "../../../packages/core/src/schema/index.ts";

/** The import query that asks for a manifest's publish flags instead of its entries. */
const PHOTO_INDEX_QUERY = "photo-index";

/** The import query that asks for the part of a manifest the public site may ship. */
const PHOTO_MANIFEST_QUERY = "photo-manifest";

/**
 * Copies the fields a visitor needs from a publishable entry, one by one, so a
 * field added to the authored shape later is not shipped until it is listed.
 * @param {PublishedImage} image - A validated entry with a source
 * @returns {PublishedImage} The entry as the public site receives it
 */
function publicEntry(image: PublishedImage): PublishedImage {
  return {
    alt: image.alt,
    height: image.height,
    original: image.original,
    thumbnail: image.thumbnail,
    width: image.width,
    youtube: image.youtube,
  };
}

/**
 * Reads and validates a manifest. A malformed one stops the build here, naming
 * the file, rather than surfacing on the first page load.
 * @param {string} path - The manifest file
 * @returns {Image[]} The validated entries
 */
function readManifest(path: string): Image[] {
  let manifest: unknown;
  try {
    manifest = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`${path}: not valid JSON`, { cause: error });
  }
  const parsed = ImageSchema.array().safeParse(manifest);
  if (!parsed.success)
    throw new Error(`${path}: ${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/**
 * Serves photo manifests to the site in the two shapes it ships. `photo-index`
 * reduces a manifest to one character per entry, `1` where it can be
 * published, so the world graph can count every visit's photos without the
 * entry chunk carrying thousands of paths. `photo-manifest` is the lazy chunk
 * an album loads: every publishable entry with only its public fields, and
 * `null` in place of an unfinished one, so nothing of a draft ships while the
 * visits' ranges still count the author's positions.
 * @returns {Plugin} Vite plugin answering `*.json?photo-index` and `*.json?photo-manifest` imports
 */
export function photoIndex(): Plugin {
  return {
    name: "photo-index",
    enforce: "pre",

    /**
     * Loads a manifest as a module in the shape its query asks for. The module
     * type is stated because the `.json` extension would otherwise send the
     * code to the JSON parser.
     * @param {string} id - The resolved module id
     * @returns {{ code: string; moduleType: "js" } | undefined} The module, or nothing for other ids
     */
    load(id): { code: string; moduleType: "js" } | undefined {
      const [path = "", query = ""] = id.split("?");
      /* Vite adds its own parameters, such as an HMR timestamp, after ours. */
      const params = new URLSearchParams(query);
      if (params.has(PHOTO_INDEX_QUERY)) {
        const flags = readManifest(path)
          .map((image) => (hasSource(image) ? "1" : "0"))
          .join("");
        return {
          code: `export default ${JSON.stringify(flags)};`,
          moduleType: "js",
        };
      }
      if (params.has(PHOTO_MANIFEST_QUERY)) {
        const entries = readManifest(path).map((image) =>
          hasSource(image) ? publicEntry(image) : null,
        );
        return {
          code: `export default JSON.parse(${JSON.stringify(JSON.stringify(entries))});`,
          moduleType: "js",
        };
      }
    },
  };
}
