import { City } from "@travelmap/core";

import { homeCity, visitedTrips } from "@/data/world";

import { getCityOffsetMinutesOnDate } from "./timezoneOffset";

/**
 * Get the short abbreviation of a time zone as of now (e.g. "GMT+2", "JST").
 * @param {string | undefined} timeZone - IANA time zone id (e.g. "Europe/Rome")
 * @returns {string | null} The abbreviation, or null when the zone is unknown
 */
export function getTimeZoneAbbreviation(
  timeZone: string | undefined,
): string | null {
  if (!timeZone) return null;
  try {
    return (
      Intl.DateTimeFormat("en", { timeZone, timeZoneName: "short" })
        .formatToParts(new Date())
        .find((part) => part.type === "timeZoneName")?.value ?? null
    );
  } catch {
    return null;
  }
}

/**
 * Finds when a city was first visited, the date its offset is read at.
 * @param {City} city - The city
 * @returns {Date} The first visit's start, or now for a city never visited
 */
function firstVisit(city: City): Date {
  const starts = visitedTrips.flatMap((trip) =>
    trip.destinations.flatMap((destination) =>
      destination.city.id === city.id ? [destination.start.getTime()] : [],
    ),
  );
  return starts.length > 0 ? new Date(Math.min(...starts)) : new Date();
}

/**
 * Counts the time zones visited away from home: distinct UTC offsets, each read
 * on the day the city was first visited, that differ from home's that day.
 * @param {City[]} cities - The visited cities
 * @returns {number} How many offsets other than home's were visited
 */
export function countTimezonesVisited(cities: City[]): number {
  const home = homeCity;
  if (!home) return 0;
  const offsets = cities.flatMap((city) => {
    const visited = firstVisit(city);
    const offset = getCityOffsetMinutesOnDate(city, visited);
    return offset === getCityOffsetMinutesOnDate(home, visited) ? [] : [offset];
  });
  return new Set(offsets).size;
}
