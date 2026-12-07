import { DEFAULT_MAP_SETTINGS, SiteConfig } from "@travelmap/core";

/*
 * A fork starts with no data/ at all, so every screen reads through this rather
 * than assuming site.config.json already exists on disk.
 */
export const DEFAULT_CONFIG: SiteConfig = {
  companies: {},
  futureCityIds: [],
  homeCityId: null,
  livedCityIds: [],
  locales: [],
  map: DEFAULT_MAP_SETTINGS,
  media: { root: "/Travels" },
  site: { name: "Travel Map" },
  unescoSites: {},
};

