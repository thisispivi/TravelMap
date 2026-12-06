import { City } from "@travelmap/core";

import { homeCity, siteConfig } from "@/data/world";

/**
 * Constants and parameters used throughout the application.
 * @property {number} TOTAL_CONTINENTS - The total number of continents
 * @property {number} TOTAL_COUNTRIES - The total number of countries
 * @property {number} EARTH_CIRCUMFERENCE - The circumference of the Earth in kilometers
 * @property {number} MOON_DISTANCE - The average distance to the Moon in kilometers
 */
export const constants = {
  TOTAL_CONTINENTS: 7,
  TOTAL_COUNTRIES: 195,
  EARTH_CIRCUMFERENCE: 40075,
  MOON_DISTANCE: 384400,
};

/**
 * Parameters used throughout the application.
 * @property {{ defaultZoom: number; defaultCenter: [number, number]; hoveredCityZoom: number }} map - Map configuration
 * @property {City | null} homeCity - The home city
 * @property {{ unescoSites: Record<string, string[]> }} stats - Statistics and metadata
 */
type Parameters = {
  map: {
    defaultZoom: number;
    defaultCenter: [number, number];
    hoveredCityZoom: number;
  };
  homeCity: City | null;
  stats: { unescoSites: Record<string, string[]> };
};

export const parameters: Parameters = {
  map: siteConfig?.map ?? {
    defaultZoom: 2,
    defaultCenter: [0, 20] as [number, number],
    hoveredCityZoom: 100,
  },
  homeCity,
  stats: { unescoSites: siteConfig?.unescoSites ?? {} },
};
