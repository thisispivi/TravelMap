import { omit } from "remeda";
import { z } from "zod";

import { COUNTRIES } from "../countries/catalogue.ts";
import { WONDERS } from "../countries/wonders.ts";

/** A finite number used by authored coordinates, dimensions, and map settings. */
const finiteNumberSchema = z.number().finite();

/** A non-empty stable identifier used for cross-document references. */
const idSchema = z.string().trim().min(1);

/**
 * A transport operator id. Operators are fork-owned: an id is resolved against
 * `SiteConfig.companies` for its display name and logo, so a fork can name its
 * own airlines and ferry lines without changing this package.
 */
export type CompanyId = string;

/** A country's code, as the catalogue in this package knows it. */
const CountryCodeSchema = z
  .string()
  .refine((code) => COUNTRIES.has(code), "Expected a country code such as IT.");

/** A locale-to-label mapping stored alongside a canonical name. */
const localizedNamesSchema = z.record(
  z.string().min(1),
  z.string().trim().min(1),
);

/**
 * Reports whether the runtime recognises an IANA time zone. `Intl` throws a
 * bare RangeError on an unknown name, which would otherwise surface far from
 * the city that carries it.
 * @param {string} timeZone - Candidate zone name
 * @returns {boolean} Whether `Intl` can format dates in that zone
 */
function isKnownTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** An IANA time zone the date maths can actually use. */
const TimeZoneSchema = z
  .string()
  .trim()
  .min(1)
  .refine(isKnownTimeZone, "Expected an IANA time zone such as Europe/Rome.");

/** Longitude and latitude in GeoJSON order. */
export const CoordinatesSchema = z.tuple([
  finiteNumberSchema.min(-180).max(180),
  finiteNumberSchema.min(-90).max(90),
]);

/** Serializable city data authored in the forkable dataset. */
export const CityJsonSchema = z.strictObject({
  backgroundImages: z.array(z.string().trim().min(1)).optional(),
  coordinates: CoordinatesSchema,
  countryId: idSchema,
  id: idSchema,
  isLived: z.boolean().optional(),
  minMarkerScale: finiteNumberSchema.positive().optional(),
  name: z.string().trim().min(1),
  nameByLocale: localizedNamesSchema.optional(),
  population: finiteNumberSchema.int().nonnegative().optional(),
  timeZone: TimeZoneSchema,
});

/** Transport modes supported by authored itinerary legs. */
export const TransportModeSchema = z.enum([
  "plane",
  "ferry",
  "car",
  "train",
  "bus",
  "taxi",
  "walk",
]);

/** The transport modes whose rides can name the company that ran them. */
export const CompanyModeSchema = TransportModeSchema.extract([
  "plane",
  "ferry",
  "bus",
  "taxi",
]);

/** A local calendar date with an optional wall-clock time. */
export const LocalDateSchema = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?$/,
    "Expected YYYY-MM-DD or YYYY-MM-DDTHH:mm.",
  )
  .pipe(
    z.union([z.iso.date(), z.iso.datetime({ local: true, precision: -1 })]),
  );

/** A calendar day, read in the city where it happens. */
const CalendarDateSchema = z.iso.date();

/**
 * Which photos of a gallery belong to this visit, numbered from 1 and both
 * ends included. Lets two visits share one folder — Sydney before and after
 * Cairns — with each showing only its own part.
 */
const PhotoRangeSchema = z
  .strictObject({
    from: finiteNumberSchema.int().positive().optional(),
    to: finiteNumberSchema.int().positive().optional(),
  })
  .refine((range) => (range.from ?? 1) <= (range.to ?? Infinity), {
    error: "A photo range cannot end before it starts.",
    path: ["to"],
  });

/** Gallery row overrides for a visit's photos. */
const RowConstraintsSchema = z.strictObject({
  maxPhotos: finiteNumberSchema.int().positive().optional(),
  minPhotos: finiteNumberSchema.int().positive().optional(),
});

/** The company that ran a ride whose mode records nothing else about it. */
const RideCompanySchema = z.strictObject({
  company: idSchema.optional(),
});

/**
 * One ride from wherever the traveller stands to `toId`. A leg never names its
 * departure city: it starts where the previous leg ended, at its stay, or at the
 * trip's origin, so a chain of legs can never disagree with itself. `depart` is
 * the wall clock in the departure city and `arrive` in the arrival city.
 */
const TripLegJsonSchema = z.strictObject({
  arrive: LocalDateSchema.optional(),
  bus: RideCompanySchema.optional(),
  depart: LocalDateSchema.optional(),
  distanceInKm: finiteNumberSchema.nonnegative().optional(),
  durationMinutes: finiteNumberSchema.nonnegative().optional(),
  ferry: z
    .strictObject({
      company: idSchema.optional(),
      distanceInKm: finiteNumberSchema.nonnegative().optional(),
      durationMinutes: finiteNumberSchema.nonnegative().optional(),
      viaIds: z.array(idSchema).optional(),
    })
    .optional(),
  flight: z
    .strictObject({
      class: z.string().trim().min(1).optional(),
      company: idSchema.optional(),
      distanceInKm: finiteNumberSchema.nonnegative().optional(),
      durationMinutes: finiteNumberSchema.nonnegative().optional(),
      number: z.string().trim().min(1).optional(),
    })
    .optional(),
  mode: TransportModeSchema,
  photoPath: z.string().trim().min(1).optional(),
  photoRange: PhotoRangeSchema.optional(),
  rowConstraints: RowConstraintsSchema.optional(),
  targetRowHeight: finiteNumberSchema.positive().optional(),
  taxi: RideCompanySchema.optional(),
  toId: idSchema,
  viaIds: z.array(idSchema).optional(),
  visited: z.literal(true).optional(),
});

/** Which photos of a shared gallery belong to one visit. */
export type PhotoRange = z.infer<typeof PhotoRangeSchema>;

/** A non-empty chain of legs. */
const LegsSchema = z.array(TripLegJsonSchema).min(1);

/** A day trip that leaves a stay and comes back to it on the same date. */
const TripOutingJsonSchema = z.strictObject({
  date: CalendarDateSchema,
  legs: LegsSchema,
});

/** One of the Wonders of the World a stay's visit included. */
const WonderIdSchema = z.enum(WONDERS.map(({ id }) => id));

/**
 * A place the traveller slept. Nights are `checkOut - checkIn`, so a stay is
 * the one thing that answers "where did I sleep on the 24th".
 */
const TripStayJsonSchema = z
  .strictObject({
    checkIn: CalendarDateSchema,
    checkOut: CalendarDateSchema,
    cityId: idSchema,
    outings: z.array(TripOutingJsonSchema).optional(),
    photoPath: z.string().trim().min(1).optional(),
    photoRange: PhotoRangeSchema.optional(),
    rowConstraints: RowConstraintsSchema.optional(),
    targetRowHeight: finiteNumberSchema.positive().optional(),
    type: z.literal("stay"),
    /*
     * Tagged by hand: sleeping in Rome does not mean seeing the Colosseum, so
     * the city alone never ticks a wonder off.
     */
    wonders: z.array(WonderIdSchema).optional(),
  })
  .refine((stay) => stay.checkOut >= stay.checkIn, {
    error: "A stay cannot check out before it checks in.",
    path: ["checkOut"],
  });

/** Getting from one stay to the next, possibly through changes and stopovers. */
const TripMoveJsonSchema = z.strictObject({
  legs: LegsSchema,
  type: z.literal("move"),
});

/** A serialized trip authored in the forkable dataset. */
export const TripJsonSchema = z.strictObject({
  coverImage: z.string().trim().min(1).optional(),
  eDate: LocalDateSchema,
  id: idSchema,
  mapFocus: z
    .strictObject({
      center: CoordinatesSchema,
      zoom: finiteNumberSchema.positive(),
    })
    .optional(),
  originCityId: idSchema,
  sDate: LocalDateSchema,
  steps: z.array(
    z.discriminatedUnion("type", [TripStayJsonSchema, TripMoveJsonSchema]),
  ),
  title: z.string().trim().min(1),
  titleByLocale: localizedNamesSchema.optional(),
});

/**
 * A gallery item stored in a photo manifest. A photo's `original` is the path to
 * its full-size file; a video's is a YouTube id, which the uploader cannot know
 * and leaves for the author to paste in — so a video may legitimately be waiting
 * for one, while a photo without a path could never render.
 */
export const ImageSchema = z
  .strictObject({
    alt: z.string().optional(),
    height: finiteNumberSchema.positive(),
    original: z.string().optional(),
    thumbnail: z.string().trim().min(1),
    width: finiteNumberSchema.positive(),
    youtube: z.boolean().optional(),
  })
  .refine((image) => image.youtube === true || (image.original ?? "") !== "", {
    error:
      "A photo needs an original path; only a video may be awaiting its id.",
    path: ["original"],
  });

/**
 * A configured transport operator. `mode` is what it runs; a company without
 * one, such as a freshly added entry, is offered for every kind of ride.
 */
const CompanySchema = z.strictObject({
  logo: z.string().trim().min(1).optional(),
  mode: CompanyModeSchema.optional(),
  name: z.string().trim().min(1),
});

/*
 * Settings the site once read and no longer does. Older configurations still
 * carry them, so they are accepted and dropped: those files keep loading, and
 * the editor's next save leaves them out.
 */
const retiredSetting = z.unknown().optional();

/** The page metadata a fork gives its site. */
export const SiteMetadataSchema = z.strictObject({
  author: z.string().optional(),
  description: z.string().optional(),
  domain: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  name: z.string().trim().min(1).optional(),
});

/** Fork-owned site, map, media, and classification settings. */
export const SiteConfigSchema = z
  .strictObject({
    companies: z.record(z.string().min(1), CompanySchema).optional(),
    futureCityIds: z.array(idSchema).optional(),
    homeCityId: idSchema.nullable().optional(),
    /* Off unless set: only a site shown on a display needs the kiosk settings. */
    kioskMode: z.boolean().optional(),
    livedCityIds: z.array(idSchema).optional(),
    locales: z.array(z.string().trim().min(1)).optional(),
    map: z
      .strictObject({
        defaultCenter: CoordinatesSchema,
        defaultMaxZoom: retiredSetting,
        defaultMinZoom: retiredSetting,
        defaultZoom: finiteNumberSchema.nonnegative(),
        hoveredCityZoom: finiteNumberSchema.positive(),
        marker: retiredSetting,
      })
      .transform((map) =>
        omit(map, ["defaultMaxZoom", "defaultMinZoom", "marker"]),
      )
      .optional(),
    media: z.strictObject({ root: z.string().trim().min(1) }).optional(),
    /* The country whose passport the site's passport page is made in. */
    nationality: CountryCodeSchema.optional(),
    site: SiteMetadataSchema.optional(),
    trips: retiredSetting,
    /* World Heritage sites seen, listed under each country's code. */
    unescoSites: z.record(CountryCodeSchema, z.array(z.string())).optional(),
  })
  .transform((config) => omit(config, ["trips"]));

/** The map a site opens on when its configuration sets none. */
export const DEFAULT_MAP_SETTINGS: MapSettings = {
  defaultCenter: [0, 20],
  defaultZoom: 2,
  hoveredCityZoom: 100,
};

/**
 * Fills the map section for configurations written before map settings were
 * authored.
 * @param {SiteConfig["map"]} map - Stored map settings, when present
 * @returns {MapSettings} A complete map section
 */
export function resolveMapSettings(map: SiteConfig["map"]): MapSettings {
  return map ?? DEFAULT_MAP_SETTINGS;
}

/*
 * A photo manifest reduced to what the world graph needs: one character per
 * entry, `1` where it can be published. Counting a visit's range needs the
 * positions of the unpublished entries, and the full manifests are too heavy to
 * parse before the first page draws, so they load with their album instead.
 */
const PhotoIndexSchema = z.string().regex(/^[01]*$/);

/** Raw authored data accepted by the world graph builder. */
export const WorldSourcesSchema = z.strictObject({
  cities: z.array(CityJsonSchema),
  futureCityIds: z.array(idSchema).optional(),
  homeCityId: idSchema.nullable().optional(),
  livedCityIds: z.array(idSchema).optional(),
  photos: z.record(z.string(), PhotoIndexSchema),
  trips: z.array(TripJsonSchema),
});

/** Serializable city data authored in the forkable dataset. */
export type CityJson = z.infer<typeof CityJsonSchema>;

/** One ride inside a move or a day trip. */
export type TripLegJson = z.infer<typeof TripLegJsonSchema>;

/** A place the traveller slept. */
export type TripStayJson = z.infer<typeof TripStayJsonSchema>;

/** Getting from one stay to the next. */
export type TripMoveJson = z.infer<typeof TripMoveJsonSchema>;

/** One element of a trip's itinerary. */
export type TripStepJson = TripJson["steps"][number];

/** A serialized trip authored in the forkable dataset. */
export type TripJson = z.infer<typeof TripJsonSchema>;

/** Fork-owned site, map, media, and classification settings. */
export type SiteConfig = z.infer<typeof SiteConfigSchema>;

/** Where the map opens and how close it flies to a city. */
export type MapSettings = NonNullable<SiteConfig["map"]>;

/** A configured transport operator. */
export type Company = z.infer<typeof CompanySchema>;

/** A gallery item stored in a photo manifest, which a video may not yet have a source for. */
export type Image = z.infer<typeof ImageSchema>;

/**
 * A gallery item with a source, which is all a published gallery contains.
 * `buildWorld` drops the rest, so anything that reaches a component can render.
 */
export type PublishedImage = Image & { original: string };

/**
 * Reports whether a gallery item has a source yet. A video's is a YouTube id the
 * author pastes in after the uploader runs, so a stored manifest can hold one
 * that is not renderable.
 * @param {Image} image - The manifest entry to check
 * @returns {boolean} Whether the item can be rendered
 */
export function hasSource(image: Image): image is PublishedImage {
  return (image.original ?? "") !== "";
}

/** Transport modes supported by authored itinerary legs. */
export type TransportMode = z.infer<typeof TransportModeSchema>;

/** The kind of transport a company runs. */
export type CompanyMode = z.infer<typeof CompanyModeSchema>;

/** Raw authored data accepted by the world graph builder. */
export type WorldSources = z.input<typeof WorldSourcesSchema>;

/**
 * Narrows a pasted or imported JSON value to the authored trip shape, for the
 * editor's import flow where several document kinds arrive on the same path.
 * @param {unknown} value - Untrusted JSON value
 * @returns {boolean} Whether the value matches the trip contract
 */
export function isTripJson(value: unknown): value is TripJson {
  return TripJsonSchema.safeParse(value).success;
}
