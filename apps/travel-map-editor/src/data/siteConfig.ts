import type { SiteConfig } from "@travelmap/core";

/** Complete map defaults used when an older config omits the map section. */
const DEFAULT_MAP_SETTINGS: NonNullable<SiteConfig["map"]> = {
  defaultCenter: [0, 20],
  defaultZoom: 2,
  hoveredCityZoom: 100,
};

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

/**
 * Fills the map section for configs created before map settings were authored
 * in `site.config.json`.
 * @param {SiteConfig["map"]} map - Stored map settings, when present
 * @returns {NonNullable<SiteConfig["map"]>} A complete editable map section
 */
export function resolveMapSettings(
  map: SiteConfig["map"],
): NonNullable<SiteConfig["map"]> {
  return map ?? DEFAULT_MAP_SETTINGS;
}
