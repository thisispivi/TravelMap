import {
  Gallery,
  galleryPhotos,
  Image,
  ImageSchema,
  PublishedImage,
} from "@travelmap/core";

/**
 * Turns a manifest's module path into the key trips name it by.
 * @param {string} path - The module path Vite reports
 * @returns {string} The manifest key, relative to `data/photos` and without `.json`
 */
function manifestKey(path: string): string {
  return path.replace(/^.*\/data\/photos\//, "").replace(/\.json$/, "");
}

/**
 * Re-keys a Vite module map by manifest key.
 * @param {Record<string, T>} modules - Modules keyed by path
 * @returns {Record<string, T>} The same modules keyed by manifest key
 */
function byManifestKey<T>(modules: Record<string, T>): Record<string, T> {
  return Object.fromEntries(
    Object.entries(modules).map(([path, value]) => [manifestKey(path), value]),
  );
}

/*
 * Each manifest's publish flags, built by the `photo-index` Vite plugin. This is
 * all the first page needs to count photos; it is raw data that `buildWorld`
 * validates.
 */
export const photoIndex: Record<string, unknown> = byManifestKey(
  import.meta.glob("../../../../data/photos/**/*.json", {
    eager: true,
    import: "default",
    query: "?photo-index",
  }),
);

/*
 * Every manifest is its own chunk, fetched only by the album that shows it. The
 * `photo-manifest` plugin query ships only published entries' public fields and
 * leaves `null` where an unfinished one stands.
 */
const manifests = byManifestKey(
  import.meta.glob<unknown>("../../../../data/photos/**/*.json", {
    import: "default",
    query: "?photo-manifest",
  }),
);

/** The shape of a shipped manifest: an entry, or `null` for an unfinished one. */
const ShippedManifestSchema = ImageSchema.nullable().array();

/*
 * The lightbox re-runs its album's loader on every photo it moves to, so a
 * manifest is fetched and validated once and the promise is kept. A failed load
 * is forgotten, so a dropped connection or a chunk replaced by a newer deploy
 * is retried on the next visit rather than failing until a reload.
 */
const loaded = new Map<string, Promise<(Image | null)[]>>();

/**
 * Loads and validates the manifest a gallery points into. A lazily loaded
 * manifest never passed through `buildWorld`, so this is its trust boundary.
 * @param {string} path - The manifest key
 * @returns {Promise<(Image | null)[]>} The manifest, or nothing for a key with no file
 */
function loadManifest(path: string): Promise<(Image | null)[]> {
  let manifest = loaded.get(path);
  if (!manifest) {
    const load = manifests[path];
    manifest = load
      ? load().then(
          (value) => ShippedManifestSchema.parse(value),
          (error: unknown) => {
            loaded.delete(path);
            throw error;
          },
        )
      : Promise.resolve([]);
    loaded.set(path, manifest);
  }
  return manifest;
}

/**
 * Loads a visit's photos: its part of the manifest, without the entries that
 * cannot be published yet. The result holds `gallery.count` photos.
 * @param {Gallery} gallery - The visit's part of a manifest
 * @returns {Promise<PublishedImage[]>} The visit's photos, in authored order
 */
export async function loadGallery(gallery: Gallery): Promise<PublishedImage[]> {
  return galleryPhotos(await loadManifest(gallery.path), gallery);
}
