import { mediaUrl, PhotoRange } from "@travelmap/core";

import { isSafeImageUrl } from "./imageUrl";
import { DatasetSnapshot, getDataset } from "./store";

/**
 * Turns a gallery manifest's path into the key a trip stop references: the
 * path without its `photos/` prefix and `.json` suffix.
 * @param {string} path - The manifest's dataset path
 * @returns {string} The gallery key
 */
function galleryKey(path: string): string {
  return path.replace(/^photos\//, "").replace(/\.json$/, "");
}

/**
 * Lists the gallery manifest keys a trip stop can reference.
 * @param {DatasetSnapshot} dataset - The current dataset
 * @returns {string[]} Referenceable manifest keys
 */
export function photoKeys(dataset: DatasetSnapshot): string[] {
  return dataset.photos.map(({ path }) => galleryKey(path));
}

function* galleryVisits(
  dataset: DatasetSnapshot,
): Generator<{ photoPath?: string; photoRange?: PhotoRange }> {
  for (const { value } of dataset.trips) {
    for (const step of value.steps) {
      if (step.type === "move") {
        yield* step.legs;
      } else {
        yield step;
        for (const outing of step.outings ?? []) yield* outing.legs;
      }
    }
  }
}

/**
 * A single range anywhere in the itinerary pins the gallery's positions.
 * @param dataset - Current editor snapshot
 * @param key - Gallery key stored on a visit
 * @returns Whether reordering could move photos between visits
 */
export function hasPhotoRanges(dataset: DatasetSnapshot, key: string): boolean {
  for (const visit of galleryVisits(dataset)) {
    if (visit.photoPath === key && visit.photoRange) return true;
  }
  return false;
}

/**
 * Only manifests unlinked from every saved visit can be removed.
 * @param {DatasetSnapshot} dataset - Current editor snapshot
 * @returns {string[]} Dataset-relative paths, including the JSON extension
 */
export function unusedManifests(dataset: DatasetSnapshot): string[] {
  const linked = new Set<string>();
  for (const visit of galleryVisits(dataset)) {
    if (visit.photoPath) linked.add(visit.photoPath);
  }
  return dataset.photos.flatMap(({ path }) =>
    linked.has(galleryKey(path)) ? [] : [path],
  );
}

/**
 * Counts each gallery's entries by key, so validation can tell when a visit's
 * photo range starts past the end of its gallery.
 * @param {DatasetSnapshot} dataset - The current dataset
 * @returns {Map<string, number>} Entries per gallery key
 */
export function photoCounts(dataset: DatasetSnapshot): Map<string, number> {
  return new Map(
    dataset.photos.map(({ path, value }) => [galleryKey(path), value.length]),
  );
}

/**
 * Reads the locales a fork authors translations for.
 * @returns {string[]} Configured locale tags
 */
export function locales(): string[] {
  return getDataset().config.value.locales ?? [];
}

/*
 * Logos live in the dataset, outside either app's served root, so both apps
 * bundle them by filename rather than linking /logos/*.svg directly.
 */
const logoUrls = import.meta.glob<string>(
  ["../../../../data/logos/*.svg", "../../../../data/logos/*.png"],
  { eager: true, import: "default", query: "?url" },
);
const logosByFilename = new Map(
  Object.entries(logoUrls).map(([path, url]) => [
    path.slice(path.lastIndexOf("/") + 1),
    url,
  ]),
);

/**
 * Resolves a company's stored `/logos/<file>` path to a URL the editor's own
 * dev server can actually load, falling back to the stored path unresolved
 * when the file isn't in the editor's module graph (for instance, immediately
 * after an upload, before the next reload picks it up).
 * @param {string} [logo] - The stored public logo path
 * @returns {string | undefined} A URL the editor can load
 */
export function resolveLogoUrl(logo?: string): string | undefined {
  if (!logo) return undefined;
  const bundled = logosByFilename.get(logo.slice(logo.lastIndexOf("/") + 1));
  if (bundled) return bundled;
  return isSafeImageUrl(logo) ? logo : undefined;
}

/**
 * Resolves an authored media path against the public site's CDN while leaving
 * absolute URLs intact.
 * @param {string} [path] - Authored cover or city image path
 * @returns {string | undefined} A browser-ready image URL
 */
export function resolveMediaUrl(path?: string): string | undefined {
  if (!path) return undefined;
  if (!isSafeImageUrl(path)) return undefined;
  if (/^(?:https?:)?\/\//.test(path) || path.startsWith("data:")) return path;
  return mediaUrl(path);
}
