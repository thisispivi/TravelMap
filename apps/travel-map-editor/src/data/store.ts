import {
  CityJson,
  CityJsonSchema,
  Image,
  ImageSchema,
  SiteConfig,
  SiteConfigSchema,
  TripJson,
  TripJsonSchema,
} from "@travelmap/core";

import { responseError } from "./httpResponse";
import { DEFAULT_CONFIG } from "./siteConfig";

/**
 * A dataset file loaded by Vite and saved through the localhost middleware.
 * @property {string} path - Dataset-relative JSON path
 * @property {T} value - Parsed JSON value
 */
export interface DataFile<T> {
  path: string;
  value: T;
}

/**
 * Every authored document, as one immutable value.
 * A new object is produced on every mutation so `useSyncExternalStore` can
 * compare snapshots by identity instead of walking the dataset.
 * @property {DataFile<CityJson>[]} cities - City documents, sorted by path
 * @property {DataFile<SiteConfig>} config - The site configuration
 * @property {DataFile<Image[]>[]} photos - Gallery manifests
 * @property {DataFile<TripJson>[]} trips - Trip documents
 */
export interface DatasetSnapshot {
  cities: DataFile<CityJson>[];
  config: DataFile<SiteConfig>;
  photos: DataFile<Image[]>[];
  trips: DataFile<TripJson>[];
}

/**
 * One document to persist as part of a batch.
 * @property {string} path - Dataset-relative JSON path
 * @property {unknown} value - Serializable JSON value
 */
export interface DocumentWrite {
  path: string;
  value: unknown;
}

const DATA_PREFIX = "../../../../data/";
const CONFIG_PATH = "site.config.json";

/**
 * Converts Vite's eager JSON modules into stable, editable data files.
 * @param {Record<string, { default: unknown }>} modules - Eager JSON modules
 * @param {(value: unknown) => T} parse - Boundary parser for each document
 * @returns {DataFile<T>[]} Files sorted by dataset path
 */
function files<T>(
  modules: Record<string, { default: unknown }>,
  parse: (value: unknown) => T,
): DataFile<T>[] {
  return Object.entries(modules)
    .map(([path, { default: value }]) => ({
      path: path.replace(DATA_PREFIX, ""),
      value: parse(value),
    }))
    .sort((first, second) => first.path.localeCompare(second.path));
}

/*
 * The eager globs are read exactly once, to seed the store. Everything after
 * that flows through the mutations below, which is what lets a created or
 * deleted document appear without reloading the document the way the previous
 * editor had to.
 */
const seededConfig = files(
  import.meta.glob("../../../../data/site.config.json", { eager: true }),
  (value) => SiteConfigSchema.parse(value),
)[0];

let snapshot: DatasetSnapshot = {
  cities: files(
    import.meta.glob("../../../../data/cities/*/*/*.json", { eager: true }),
    (value) => CityJsonSchema.parse(value),
  ),
  config: seededConfig ?? { path: CONFIG_PATH, value: DEFAULT_CONFIG },
  photos: files(
    import.meta.glob("../../../../data/photos/**/*.json", { eager: true }),
    (value) => ImageSchema.array().parse(value),
  ),
  trips: files(
    import.meta.glob("../../../../data/trips/*.json", { eager: true }),
    (value) => TripJsonSchema.parse(value),
  ),
};

const listeners = new Set<() => void>();
/*
 * What the editor last saw on disk for each document, sent with every write so
 * the middleware can refuse one that would overwrite a change made outside this
 * tab. Without it a tab left open on a stale draft silently clobbers the file,
 * and with `data/` gitignored there is nothing to restore from.
 */
const baselines = new Map<string, unknown>(
  [
    ...snapshot.cities,
    ...snapshot.trips,
    ...snapshot.photos,
    ...(seededConfig ? [seededConfig] : []),
  ].map(({ path, value }) => [path, value] as const),
);

/**
 * Publishes a new snapshot to every subscriber.
 * @param {DatasetSnapshot} next - The replacement snapshot
 * @returns {void}
 */
function publish(next: DatasetSnapshot): void {
  snapshot = next;
  for (const listener of listeners) listener();
}

/**
 * Decides which collection a dataset path belongs to from its shape alone,
 * because the layout encodes the kind.
 * @param {string} path - Dataset-relative JSON path
 * @returns {keyof DatasetSnapshot} The collection the path belongs to
 */
function collectionFor(path: string): keyof DatasetSnapshot {
  if (path === CONFIG_PATH) return "config";
  if (path.startsWith("trips/")) return "trips";
  if (path.startsWith("photos/")) return "photos";
  if (path.startsWith("cities/")) return "cities";
  throw new Error(`Unknown dataset path: ${path}`);
}

/**
 * Inserts or replaces one document in a collection, keeping path order.
 * @param {DataFile<T>[]} collection - The current collection
 * @param {string} path - Dataset-relative JSON path
 * @param {T} value - Parsed JSON value
 * @returns {DataFile<T>[]} A new collection carrying the document
 */
function upsert<T>(
  collection: DataFile<T>[],
  path: string,
  value: T,
): DataFile<T>[] {
  const existing = collection.some((file) => file.path === path);
  if (existing)
    return collection.map((file) =>
      file.path === path ? { path, value } : file,
    );
  return [...collection, { path, value }].sort((first, second) =>
    first.path.localeCompare(second.path),
  );
}

/**
 * Reads the current dataset. The returned object is stable until something
 * changes, so it is safe as a `useSyncExternalStore` snapshot.
 * @returns {DatasetSnapshot} The current dataset
 */
export function getDataset(): DatasetSnapshot {
  return snapshot;
}

/**
 * Subscribes to dataset changes.
 * @param {() => void} listener - Called after every mutation
 * @returns {() => void} Unsubscribes the listener
 */
export function subscribeToDataset(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Reads one document's current value, whatever kind it is.
 * @param {string} path - Dataset-relative JSON path
 * @returns {unknown} The stored value, or undefined when absent
 */
function readDocument(path: string): unknown {
  switch (collectionFor(path)) {
    case "config":
      return snapshot.config.value;
    case "cities":
      return snapshot.cities.find((file) => file.path === path)?.value;
    case "photos":
      return snapshot.photos.find((file) => file.path === path)?.value;
    case "trips":
      return snapshot.trips.find((file) => file.path === path)?.value;
  }
}

/**
 * Reports whether a document still exists, so a late save cannot bring back
 * one that was deleted or moved.
 * @param {string} path - Dataset-relative JSON path
 * @returns {boolean} Whether the dataset holds it
 */
export function hasDocument(path: string): boolean {
  return readDocument(path) !== undefined;
}

/**
 * Applies a write to the in-memory dataset without touching disk.
 * @param {string} path - Dataset-relative JSON path
 * @param {unknown} value - Parsed JSON value
 * @returns {void}
 */
function putDocument(path: string, value: unknown): void {
  const collection = collectionFor(path);
  switch (collection) {
    case "config":
      publish({
        ...snapshot,
        config: { path, value: SiteConfigSchema.parse(value) },
      });
      return;
    case "cities":
      publish({
        ...snapshot,
        cities: upsert(snapshot.cities, path, CityJsonSchema.parse(value)),
      });
      return;
    case "photos":
      publish({
        ...snapshot,
        photos: upsert(snapshot.photos, path, ImageSchema.array().parse(value)),
      });
      return;
    case "trips":
      publish({
        ...snapshot,
        trips: upsert(snapshot.trips, path, TripJsonSchema.parse(value)),
      });
  }
}

/**
 * Removes a document from the in-memory dataset without touching disk.
 * @param {string} path - Dataset-relative JSON path
 * @returns {void}
 */
function dropDocument(path: string): void {
  const collection = collectionFor(path);
  switch (collection) {
    case "config":
      return;
    case "cities":
      publish({
        ...snapshot,
        cities: snapshot.cities.filter((file) => file.path !== path),
      });
      return;
    case "photos":
      publish({
        ...snapshot,
        photos: snapshot.photos.filter((file) => file.path !== path),
      });
      return;
    case "trips":
      publish({
        ...snapshot,
        trips: snapshot.trips.filter((file) => file.path !== path),
      });
  }
}

/**
 * Sends one JSON body to the local-only writer middleware.
 * @param {string} endpoint - Writer endpoint, `write` or `delete`
 * @param {object} body - Request payload
 * @returns {Promise<void>} Completion once the write is acknowledged
 */
async function callWriter(endpoint: string, body: object): Promise<void> {
  const response = await fetch(`/__data/${endpoint}`, {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  if (!response.ok) throw await responseError(response);
}

/**
 * How a write should treat what is already on disk.
 * @property {boolean} [isOverwrite] - Skip the stale-write check, for a restore
 */
export interface WriteOptions {
  isOverwrite?: boolean;
}

const lastWrites = new Map<string, Promise<void>>();

/**
 * Runs a document's writes one after another. Two screens can edit one file, and
 * a second write sent before the first is acknowledged would carry a baseline
 * the server has just replaced, and be refused as a conflict.
 * @param {string} path - Dataset-relative JSON path
 * @param {() => Promise<void>} write - The write, which reads its baseline when it runs
 * @returns {Promise<void>} The write's own outcome
 */
function inTurn(path: string, write: () => Promise<void>): Promise<void> {
  const previous = lastWrites.get(path) ?? Promise.resolve();
  /* An earlier failure was reported to its own caller. */
  const turn = previous.catch(() => undefined).then(write);
  lastWrites.set(path, turn);
  return turn;
}

/**
 * Publishes a document only after disk acknowledges it. The screen owns its
 * draft; publishing earlier would mark a failed save clean and erase recovery.
 * @param {string} path - Dataset-relative JSON path
 * @param {unknown} value - Serializable JSON value
 * @param {WriteOptions} [options] - How to treat what is already on disk
 * @returns {Promise<void>} Completion once the write is acknowledged
 */
export function saveDocument(
  path: string,
  value: unknown,
  options: WriteOptions = {},
): Promise<void> {
  return inTurn(path, async () => {
    const base = options.isOverwrite
      ? undefined
      : (baselines.get(path) ?? null);
    await callWriter("write", { base, path, value });
    putDocument(path, value);
    /* The server stored the parsed document, so the raw draft would read as a conflict next time. */
    baselines.set(path, readDocument(path));
  });
}

/**
 * Removes one document from disk and from the dataset.
 * @param {string} path - Dataset-relative JSON path
 * @returns {Promise<void>} Completion once the delete is acknowledged
 */
export function deleteDocument(path: string): Promise<void> {
  return inTurn(path, async () => {
    await callWriter("delete", { base: baselines.get(path) ?? null, path });
    dropDocument(path);
    baselines.delete(path);
  });
}

/**
 * Moves a document, which is what changing a city's country amounts to because
 * the owning country is part of the dataset path.
 * @param {string} fromPath - Current dataset-relative path
 * @param {string} toPath - Destination dataset-relative path
 * @param {unknown} value - Serializable JSON value
 * @returns {Promise<void>} Completion once both operations are acknowledged
 */
export async function moveDocument(
  fromPath: string,
  toPath: string,
  value: unknown,
): Promise<void> {
  await saveDocument(toPath, value);
  if (fromPath !== toPath) await deleteDocument(fromPath);
}

/**
 * Persists a batch and attempts to restore completed writes after a failure.
 * Rollback uses conflict checks too, so it cannot erase another tab's changes.
 * A failed rollback is reported alongside the original failure.
 * @param {DocumentWrite[]} writes - Documents to persist, in order
 * @param {WriteOptions} [options] - How to treat what is already on disk
 * @returns {Promise<void>} Completion once every write is acknowledged
 */
export async function applyWrites(
  writes: DocumentWrite[],
  options: WriteOptions = {},
): Promise<void> {
  const previous = writes.map(({ path }) => ({
    path,
    value: readDocument(path),
  }));
  const done: string[] = [];

  try {
    for (const { path, value } of writes) {
      /* react-doctor-disable-next-line react-doctor/async-await-in-loop -- writes land in order so a failure rolls back only what succeeded */
      await saveDocument(path, value, options);
      done.push(path);
    }
  } catch (error) {
    const failures: unknown[] = [error];
    const before = new Map(previous.map((entry) => [entry.path, entry.value]));
    for (const path of done.toReversed()) {
      const restored = before.get(path);
      try {
        /* react-doctor-disable-next-line react-doctor/async-await-in-loop -- undone newest first, the reverse of the order they were written */
        if (restored === undefined) await deleteDocument(path);
        else await saveDocument(path, restored);
      } catch (rollbackError) {
        failures.push(rollbackError);
      }
    }
    if (failures.length > 1)
      throw new AggregateError(
        failures,
        "The operation failed and some files could not be restored. Reload and check the dataset before retrying.",
        { cause: error },
      );
    throw error;
  }
}
