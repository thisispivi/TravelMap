import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, relative, resolve } from "node:path";

import type { Plugin } from "vite";
import { z } from "zod";

import {
  CityJsonSchema,
  SiteConfigSchema,
  type TripJson,
  TripJsonSchema,
} from "../../../packages/core/src/schema/index.ts";
import { photoFlags } from "./photoManifests.ts";

/** The module the site reads its dataset from. */
const DATASET_ID = "virtual:dataset";
const RESOLVED_DATASET_ID = `\0${DATASET_ID}`;

/**
 * Reports whether a trip has ended before `today`. A trip still under way or
 * still planned is not published: its dates and stays would tell anyone where
 * the traveller is, and that the home is empty.
 * @param eDate - The trip's last day, `YYYY-MM-DD` with an optional time
 * @param today - The build day, `YYYY-MM-DD`
 * @returns Whether the trip may ship
 */
export function isTripOver(eDate: string, today: string): boolean {
  return eDate.slice(0, 10) < today;
}

/**
 * Formats a date as the local `YYYY-MM-DD` day it falls on.
 * @param date - The moment
 * @returns The local calendar day
 */
function localDay(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Reads one authored document. A malformed one stops the build, naming the
 * file, because a trip whose end date cannot be read must not count as over.
 * @param path - The JSON file
 * @param schema - What the document has to be
 * @returns The validated document
 */
function readDocument<T>(path: string, schema: z.ZodType<T>): T {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`${path}: not valid JSON`, { cause: error });
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success)
    throw new Error(`${path}: ${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

/**
 * Lists every JSON document below a folder, which a new fork may not have yet.
 * @param directory - The folder
 * @returns Absolute file paths, in a stable order
 */
function jsonFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".json"))
    .map((name) => resolve(directory, name))
    .sort();
}

/**
 * Collects the city ids and gallery keys a trip refers to.
 * @param trip - The trip
 * @returns The city ids it needs and the manifests it shows
 */
function referencesOf(trip: TripJson): {
  cityIds: string[];
  galleries: string[];
} {
  const stays = trip.steps.filter((step) => step.type === "stay");
  const legs = trip.steps.flatMap((step) =>
    step.type === "move"
      ? step.legs
      : (step.outings ?? []).flatMap((outing) => outing.legs),
  );
  return {
    cityIds: [
      trip.originCityId,
      ...stays.map((stay) => stay.cityId),
      ...legs.flatMap((leg) => [
        leg.toId,
        ...(leg.viaIds ?? []),
        ...(leg.ferry?.viaIds ?? []),
      ]),
    ],
    galleries: [...stays, ...legs].flatMap(({ photoPath }) => photoPath ?? []),
  };
}

/**
 * Turns a value into JavaScript source. JSON leaves `<` and the line
 * separators as they are, which can end a script early.
 * @param value - The value to write into a generated module
 * @returns An expression that evaluates to the value
 */
function toSource(value: unknown): string {
  return (JSON.stringify(value) ?? "undefined").replace(
    /[<\u2028\u2029]/g,
    (character) =>
      `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

/**
 * Writes the dataset module: the trips that may ship, and only the cities and
 * albums they or the site's own lists refer to. Everything else is left out by
 * name as well as by content, since a file name alone can give a plan away.
 * @param dataRoot - Absolute path of `data/`
 * @param isPublished - Decides whether a trip may ship
 * @returns The module's source
 */
function datasetModule(
  dataRoot: string,
  isPublished: (trip: TripJson) => boolean,
): string {
  const configPath = resolve(dataRoot, "site.config.json");
  const config = existsSync(configPath)
    ? readDocument(configPath, SiteConfigSchema)
    : undefined;
  const trips = jsonFiles(resolve(dataRoot, "trips"))
    .map((path) => readDocument(path, TripJsonSchema))
    .filter(isPublished);
  const references = trips.map(referencesOf);
  const cityIds = new Set([
    ...references.flatMap((reference) => reference.cityIds),
    ...(config?.homeCityId ? [config.homeCityId] : []),
    ...(config?.livedCityIds ?? []),
    ...(config?.futureCityIds ?? []),
  ]);
  const galleries = new Set(
    references.flatMap((reference) => reference.galleries),
  );
  const cities = jsonFiles(resolve(dataRoot, "cities"))
    .map((path) => readDocument(path, CityJsonSchema))
    .filter((city) => city.isLived || cityIds.has(city.id));
  const photosRoot = resolve(dataRoot, "photos");
  const albums = jsonFiles(photosRoot).flatMap((path) => {
    const key = relative(photosRoot, path)
      .replaceAll("\\", "/")
      .replace(/\.json$/, "");
    return galleries.has(key) ? [{ flags: photoFlags(path), key, path }] : [];
  });

  return [
    `export const cities = ${toSource(cities)};`,
    `export const config = ${toSource(config)};`,
    `export const trips = ${toSource(trips)};`,
    `export const photoIndex = ${toSource(Object.fromEntries(albums.map(({ flags, key }) => [key, flags])))};`,
    "export const manifests = {",
    ...albums.map(
      ({ key, path }) =>
        `${toSource(key)}: () => import(${toSource(`${path.replaceAll("\\", "/")}?photo-manifest`)}).then((module) => module.default),`,
    ),
    "};",
  ].join("\n");
}

/**
 * Provides `virtual:dataset`, everything of `data/` the site may show. The dev
 * server keeps planned trips when `VITE_SHOW_FUTURE_TRIPS` is `true`, for
 * previewing, and reloads when a document changes.
 * @param dataRoot - Absolute path of `data/`
 * @param today - The day the build runs, for tests
 * @returns Vite plugin answering `virtual:dataset`
 */
export function publishedDataset(
  dataRoot: string,
  today: Date = new Date(),
): Plugin {
  let showAll = false;
  return {
    name: "published-dataset",

    /**
     * Turns the preview switch on only for the dev server.
     * @param config - The resolved Vite config
     */
    configResolved(config): void {
      showAll =
        config.command === "serve" &&
        config.env.VITE_SHOW_FUTURE_TRIPS === "true";
    },

    /**
     * Reloads the site after a document is added, changed or removed.
     * @param server - The dev server
     */
    configureServer(server): void {
      server.watcher.add(dataRoot);
      server.watcher.on("all", (_event, path) => {
        const file = resolve(path);
        if (relative(dataRoot, file).startsWith("..")) return;
        if (!basename(file).endsWith(".json")) return;
        const module = server.moduleGraph.getModuleById(RESOLVED_DATASET_ID);
        if (!module) return;
        server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: "full-reload" });
      });
    },

    /**
     * Claims the dataset's id.
     * @param id - The imported id
     * @returns The resolved id, or nothing for other ids
     */
    resolveId(id): string | undefined {
      return id === DATASET_ID ? RESOLVED_DATASET_ID : undefined;
    },

    /**
     * Builds the dataset module.
     * @param id - The resolved module id
     * @returns The module's source, or nothing for other ids
     */
    load(id): string | undefined {
      if (id !== RESOLVED_DATASET_ID) return;
      return datasetModule(
        dataRoot,
        (trip) => showAll || isTripOver(trip.eDate, localDay(today)),
      );
    },
  };
}
