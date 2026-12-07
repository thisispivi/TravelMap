import { City } from "@travelmap/core";
import { filter, pipe, uniqueBy } from "remeda";

import { visitedTrips } from "@/data/world";

import { parameters } from "./parameters";
import { getCityOffsetMinutesOnDate } from "./timezoneOffset";

const DEFAULT_LOCALE = "en-US";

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
      destination.city.id === city.id ? [destination.sDate.getTime()] : [],
    ),
  );
  return starts.length > 0 ? new Date(Math.min(...starts)) : new Date();
}

/**
 * Get the number of timezones jumped.
 * @param {City[]} countries - The list of countries
 * @returns {number} The number of timezones jumped
 */
export function getNumberOfTimezonesJumped(countries: City[]): number {
  const birthCity = parameters.homeCity;
  if (!birthCity) return 0;
  return pipe(
    filter(countries, (city) => {
      const referenceDate = firstVisit(city);
      const cityOffset = getCityOffsetMinutesOnDate(
        DEFAULT_LOCALE,
        city,
        referenceDate,
      );
      const birthOffset = getCityOffsetMinutesOnDate(
        DEFAULT_LOCALE,
        birthCity,
        referenceDate,
      );
      return cityOffset !== birthOffset;
    }),
    uniqueBy((city) => {
      const referenceDate = firstVisit(city);
      return getCityOffsetMinutesOnDate(DEFAULT_LOCALE, city, referenceDate);
    }),
  ).length;
}
