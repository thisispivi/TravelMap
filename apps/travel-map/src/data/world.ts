import {
  buildWorld,
  City,
  Country,
  resolveMapSettings,
  SiteConfig,
  SiteConfigSchema,
  Trip,
} from "@travelmap/core";
import { partition, unique } from "remeda";
import { cities, config, photoIndex, trips } from "virtual:dataset";

/*
 * `data/` is authored by hand and by the editor, so it is validated rather than
 * trusted, by `buildWorld`, which owns the dataset contract. The build has
 * already left out whatever is not public yet (`vite/publishedDataset.ts`).
 */
const worldConfig: SiteConfig | undefined = config
  ? SiteConfigSchema.parse(config)
  : undefined;
const world = buildWorld({
  cities,
  futureCityIds: worldConfig?.futureCityIds,
  homeCityId: worldConfig?.homeCityId,
  livedCityIds: worldConfig?.livedCityIds,
  photos: photoIndex,
  trips,
});

/*
 * Planned travel is split off here rather than filtered at each call site, so
 * every downstream total — trips, statistics, visited places — describes
 * journeys that already happened without each feature repeating the rule.
 */
const [plannedTrips, takenTrips] = partition(world.trips, (trip) =>
  trip.isFuture(),
);

export const visitedTrips: Trip[] = takenTrips;
export const futureTrips: Trip[] = plannedTrips;
export const livedCities: City[] = world.livedCities;
export const homeCity: City | null = world.homeCity;

/**
 * Collects the cities a trip actually stays in. Layovers are excluded because
 * passing through an airport is not visiting a place, and the origin and return
 * cities are excluded because they describe where a journey began rather than
 * somewhere it went.
 * @param {Trip[]} trips - The trips to read stops from
 * @returns {City[]} Every stayed-in city, with duplicates removed
 */
function stayedInCities(trips: Trip[]): City[] {
  return unique(
    trips.flatMap((trip) =>
      trip.destinations.flatMap((destination) =>
        destination.kind === "stopover" ? [] : [destination.city],
      ),
    ),
  );
}

/* Lived-in cities are their own category and must not inflate visited totals. */
const livedCityIds = new Set(livedCities.map((city) => city.id));

export const visitedCities: City[] = stayedInCities(visitedTrips)
  .filter((city) => !livedCityIds.has(city.id))
  .sort((first, second) => first.name.localeCompare(second.name));
export const futureCities: City[] = unique([
  ...world.futureCities,
  ...stayedInCities(futureTrips),
]).sort((first, second) => first.name.localeCompare(second.name));
export const visitedCountries: Country[] = unique(
  visitedCities.map((city) => city.country),
).sort((first, second) => first.id.localeCompare(second.id));
export const siteConfig = worldConfig;
export const mapSettings = resolveMapSettings(worldConfig?.map);
