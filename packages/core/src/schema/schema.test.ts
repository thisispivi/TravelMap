import { describe, expect, it } from "vitest";

import {
  CityJsonSchema,
  DEFAULT_MAP_SETTINGS,
  hasSource,
  ImageSchema,
  isTripJson,
  LocalDateSchema,
  resolveMapSettings,
  SiteConfigSchema,
  TripJsonSchema,
} from "./index";

const city = {
  coordinates: [12.4964, 41.9028],
  countryId: "IT",
  id: "rome",
  name: "Rome",
  timeZone: "Europe/Rome",
};

const trip = {
  eDate: "2026-05-03",
  id: "rome-2026",
  originCityId: "milan",
  sDate: "2026-05-01",
  steps: [
    { legs: [{ mode: "train", toId: "rome" }], type: "move" },
    {
      checkIn: "2026-05-01",
      checkOut: "2026-05-03",
      cityId: "rome",
      outings: [
        {
          date: "2026-05-02",
          legs: [
            { mode: "bus", photoPath: "Italy/Tivoli/tr", toId: "tivoli" },
            { mode: "bus", toId: "rome" },
          ],
        },
      ],
      type: "stay",
    },
  ],
  title: "Rome",
};

describe("authored data schemas", () => {
  it("accepts a valid linked dataset document set", () => {
    expect(CityJsonSchema.parse(city)).toEqual(city);
    expect(TripJsonSchema.parse(trip)).toEqual(trip);
  });

  it("accepts a nationality from the catalogue and rejects any other", () => {
    expect(SiteConfigSchema.safeParse({ nationality: "IT" }).success).toBe(
      true,
    );
    expect(SiteConfigSchema.safeParse({ nationality: "Italy" }).success).toBe(
      false,
    );
  });

  it("rejects unknown fields instead of silently discarding them", () => {
    expect(CityJsonSchema.safeParse({ ...city, typo: true }).success).toBe(
      false,
    );
  });

  it("rejects a time zone the date maths cannot use", () => {
    expect(
      CityJsonSchema.safeParse({ ...city, timeZone: "Europe/Atlantis" })
        .success,
    ).toBe(false);
    expect(
      CityJsonSchema.safeParse({ ...city, timeZone: "Asia/Kathmandu" }).success,
    ).toBe(true);
  });

  it("rejects out-of-range coordinates and unsupported transport modes", () => {
    expect(
      CityJsonSchema.safeParse({ ...city, coordinates: [181, 41.9] }).success,
    ).toBe(false);
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [{ legs: [{ mode: "teleport", toId: "rome" }], type: "move" }],
      }).success,
    ).toBe(false);
  });

  it("reads an older configuration and drops the settings the site no longer uses", () => {
    expect(
      SiteConfigSchema.parse({
        map: {
          defaultCenter: [0, 20],
          defaultMaxZoom: 150,
          defaultMinZoom: 1,
          defaultZoom: 2,
          hoveredCityZoom: 100,
          marker: { defaultScale: 0.15, maxScale: 0.2, minScale: 0.05 },
        },
        trips: { groupByCitiesCutoffYear: 2022 },
      }),
    ).toEqual({
      map: { defaultCenter: [0, 20], defaultZoom: 2, hoveredCityZoom: 100 },
    });
  });

  it("rejects unexpected site configuration keys", () => {
    expect(
      SiteConfigSchema.safeParse({
        site: { name: "Travel Map" },
        token: "secret",
      }).success,
    ).toBe(false);
  });
});

describe("authored dates", () => {
  it("accepts a plain date and an optional wall-clock time", () => {
    expect(LocalDateSchema.safeParse("2026-05-01").success).toBe(true);
    expect(LocalDateSchema.safeParse("2026-05-01T14:30").success).toBe(true);
  });

  it("rejects the shapes a hand edit slips into", () => {
    for (const value of [
      "2026-5-1",
      "01-05-2026",
      "2026-05-01T14:30:00",
      "2026-05-01 14:30",
      "2026-02-29",
      "2026-04-31",
      "2026-05-01T24:00",
      "2026-05-01T12:60",
      "2026-05-01T12:30Z",
    ])
      expect(LocalDateSchema.safeParse(value).success).toBe(false);
  });
});

it("accepts leap days and local times independently of the viewer's timezone", () => {
  expect(LocalDateSchema.safeParse("2024-02-29").success).toBe(true);
  expect(LocalDateSchema.safeParse("2026-03-29T02:30").success).toBe(true);
});

describe("authored stays and moves", () => {
  it("rejects a stay that checks out before it checks in", () => {
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [
          {
            checkIn: "2026-05-03",
            checkOut: "2026-05-01",
            cityId: "rome",
            type: "stay",
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("accepts a stay tagged with a wonder and rejects a landmark off the list", () => {
    /**
     * Parses a trip whose only stay is tagged with the given wonders.
     * @param {string[]} wonders - The tags
     * @returns {boolean} Whether the trip passed
     */
    const parses = (wonders: string[]): boolean =>
      TripJsonSchema.safeParse({
        ...trip,
        steps: [
          {
            checkIn: "2026-05-01",
            checkOut: "2026-05-03",
            cityId: "rome",
            type: "stay",
            wonders,
          },
        ],
      }).success;
    expect(parses(["colosseum"])).toBe(true);
    expect(parses(["eiffelTower"])).toBe(false);
  });

  it("accepts a photo range and rejects one that ends before it starts", () => {
    /**
     * Builds a trip with one stay owning part of a shared gallery.
     * @param {object} photoRange - The range under test
     * @returns {object} The trip document
     */
    const stay = (photoRange: object): object => ({
      ...trip,
      steps: [
        {
          checkIn: "2026-05-01",
          checkOut: "2026-05-03",
          cityId: "rome",
          photoPath: "Italy/Rome/tr",
          photoRange,
          type: "stay",
        },
      ],
    });
    expect(TripJsonSchema.safeParse(stay({ to: 538 })).success).toBe(true);
    expect(TripJsonSchema.safeParse(stay({ from: 15, to: 61 })).success).toBe(
      true,
    );
    expect(TripJsonSchema.safeParse(stay({ from: 61, to: 15 })).success).toBe(
      false,
    );
    expect(TripJsonSchema.safeParse(stay({ from: 0 })).success).toBe(false);
  });

  it("accepts a night spent on board, arriving the day after departing", () => {
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [
          {
            legs: [
              {
                arrive: "2026-05-02T07:10",
                depart: "2026-05-01T21:30",
                mode: "train",
                toId: "rome",
              },
            ],
            type: "move",
          },
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects a move or a day trip with no legs", () => {
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [{ legs: [], type: "move" }],
      }).success,
    ).toBe(false);
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [
          {
            checkIn: "2026-05-01",
            checkOut: "2026-05-03",
            cityId: "rome",
            outings: [{ date: "2026-05-02", legs: [] }],
            type: "stay",
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects the legacy flat stop format", () => {
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [
          {
            cityId: "rome",
            eDate: "2026-05-03",
            sDate: "2026-05-01",
            type: "stop",
          },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("transport companies", () => {
  it("accepts a company tagged with what it runs, or not tagged yet", () => {
    expect(
      SiteConfigSchema.safeParse({
        companies: {
          flixbus: { mode: "bus", name: "FlixBus" },
          ryanair: { name: "Ryanair" },
        },
      }).success,
    ).toBe(true);
  });

  it("rejects a tag for a mode that records no company", () => {
    expect(
      SiteConfigSchema.safeParse({
        companies: { boots: { mode: "walk", name: "Boots" } },
      }).success,
    ).toBe(false);
  });
});

describe("authored transport legs", () => {
  const leg = { mode: "plane", toId: "tokyo" };

  it("accepts any operator id, so a fork can name its own airlines", () => {
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [
          {
            legs: [{ ...leg, flight: { company: "some-regional-carrier" } }],
            type: "move",
          },
        ],
      }).success,
    ).toBe(true);
  });

  it("accepts a company on a bus or a taxi ride", () => {
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [
          {
            legs: [
              { bus: { company: "flixbus" }, mode: "bus", toId: "tokyo" },
              { mode: "taxi", taxi: { company: "mk" }, toId: "tokyo" },
            ],
            type: "move",
          },
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects an empty operator id rather than storing a blank name", () => {
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [
          { legs: [{ ...leg, flight: { company: "  " } }], type: "move" },
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects flight fields the app cannot render", () => {
    expect(
      TripJsonSchema.safeParse({
        ...trip,
        steps: [
          { legs: [{ ...leg, flight: { departure: "09:15" } }], type: "move" },
        ],
      }).success,
    ).toBe(false);
  });
});

describe("resolveMapSettings", () => {
  it("opens on the defaults when the configuration sets no map", () => {
    expect(resolveMapSettings(undefined)).toBe(DEFAULT_MAP_SETTINGS);
  });

  it("keeps the map a configuration sets", () => {
    const map = {
      defaultCenter: [9, 39] as [number, number],
      defaultZoom: 4,
      hoveredCityZoom: 50,
    };
    expect(resolveMapSettings(map)).toBe(map);
  });
});

describe("isTripJson", () => {
  it("separates a trip from the other documents an import may contain", () => {
    expect(isTripJson(trip)).toBe(true);
    expect(isTripJson(city)).toBe(false);
    expect(isTripJson(null)).toBe(false);
  });
});

describe("photo manifest entries", () => {
  const withoutPath = {
    height: 2,
    thumbnail: "/Travels/Italy/Rome/001t.webp",
    width: 3,
  };
  const photo = { ...withoutPath, original: "/Travels/Italy/Rome/001c.webp" };

  it("accepts a photo with its full-size path", () => {
    expect(ImageSchema.safeParse(photo).success).toBe(true);
  });

  /*
   * The uploader cannot know a YouTube id, so it writes the entry without one
   * and the author pastes it in later. Refusing the intermediate state made the
   * whole site fail to load over an unfinished video.
   */
  it("accepts a video still waiting for its YouTube id", () => {
    expect(
      ImageSchema.safeParse({ ...withoutPath, youtube: true }).success,
    ).toBe(true);
    expect(
      ImageSchema.safeParse({ ...photo, original: "", youtube: true }).success,
    ).toBe(true);
  });

  it("still refuses a photo with no path, which could never render", () => {
    expect(ImageSchema.safeParse({ ...photo, original: "" }).success).toBe(
      false,
    );
    expect(ImageSchema.safeParse(withoutPath).success).toBe(false);
  });

  it("reports which item is unrenderable", () => {
    expect(hasSource(photo)).toBe(true);
    expect(hasSource({ ...photo, original: "", youtube: true })).toBe(false);
  });
});
