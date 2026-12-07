import { Trip } from "@travelmap/core";

import { futureTrips, visitedTrips } from "@/data/world";

/*
 * The build already left out every trip that had not ended (see
 * `vite/publishedTrips.ts`), so the list shows all that remain.
 */

/** The trips the list shows. */
export const browsableTrips: Trip[] = [...visitedTrips, ...futureTrips];

/**
 * The trips that started in one year.
 * @property {number} year - The year
 * @property {Trip[]} trips - Its trips, newest first
 */
export interface TripYear {
  year: number;
  trips: Trip[];
}

/**
 * Groups trips by the year they started, newest year and newest trip first.
 * @param {Trip[]} trips - The trips
 * @returns {TripYear[]} One group per year with a trip
 */
export function groupByYear(trips: Trip[]): TripYear[] {
  const years: TripYear[] = [];
  for (const trip of trips.toSorted(
    (first, second) => second.start.getTime() - first.start.getTime(),
  )) {
    const year = trip.start.getFullYear();
    const current = years.at(-1);
    if (current?.year === year) current.trips.push(trip);
    else years.push({ trips: [trip], year });
  }
  return years;
}

/**
 * Finds a trip by id among both taken and planned trips, since a link to a
 * planned one still has to resolve.
 * @param {string | null} id - The trip id
 * @returns {Trip | undefined} The trip
 */
export function findTrip(id: string | null): Trip | undefined {
  return [...visitedTrips, ...futureTrips].find((trip) => trip.id === id);
}
