import { readFileSync } from "node:fs";

import type { Plugin } from "vite";

/** The import query that asks for a trip only if the public site may ship it. */
const PUBLISHED_TRIP_QUERY = "published-trip";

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
 * Answers `*.json?published-trip` imports with the trip, or `null` when it has
 * not ended yet, so an unfinished trip never reaches the bundle. The dev server
 * keeps planned trips when `VITE_SHOW_FUTURE_TRIPS` is `true`, for previewing.
 * Validation stays in `buildWorld`; this reads only `eDate`.
 * @param today - The day the build runs, for tests
 * @returns Vite plugin answering `*.json?published-trip` imports
 */
export function publishedTrips(today: Date = new Date()): Plugin {
  let showAll = false;
  return {
    name: "published-trips",
    enforce: "pre",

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
     * Loads one trip, or `null` in its place when it may not ship yet.
     * @param id - The resolved module id
     * @returns The module, or nothing for other ids
     */
    load(id): { code: string; moduleType: "js" } | undefined {
      const [path = "", query = ""] = id.split("?");
      if (!new URLSearchParams(query).has(PUBLISHED_TRIP_QUERY)) return;
      const trip: unknown = JSON.parse(readFileSync(path, "utf8"));
      const eDate =
        trip !== null && typeof trip === "object" && "eDate" in trip
          ? String(trip.eDate)
          : "";
      const ships = showAll || isTripOver(eDate, localDay(today));
      return {
        code: `export default ${ships ? JSON.stringify(trip) : "null"};`,
        moduleType: "js",
      };
    },
  };
}
