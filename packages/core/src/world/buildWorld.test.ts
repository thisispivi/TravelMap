import { describe, expect, it } from "vitest";

import type { WorldSources } from "../schema";
import { buildWorld } from "./buildWorld";

/**
 * Builds a city document in Italy for the fixtures below.
 * @param {string} id - The city id
 * @param {[number, number]} coordinates - Longitude and latitude
 * @returns {WorldSources["cities"][number]} The city document
 */
function italianCity(
  id: string,
  coordinates: [number, number],
): WorldSources["cities"][number] {
  return {
    coordinates,
    countryId: "IT",
    id,
    name: id[0].toUpperCase() + id.slice(1),
    timeZone: "Europe/Rome",
  };
}

const rome = {
  checkIn: "2026-05-01",
  checkOut: "2026-05-04",
  cityId: "rome",
  type: "stay" as const,
};

const sources: WorldSources = {
  cities: [
    italianCity("cagliari", [9.11, 39.22]),
    italianCity("rome", [12.4964, 41.9028]),
    italianCity("tivoli", [12.7977, 41.9637]),
    italianCity("ostia", [12.2858, 41.7319]),
    italianCity("florence", [11.2558, 43.7696]),
  ],
  photos: {},
  trips: [
    {
      eDate: "2026-05-06",
      id: "rome-2026",
      originCityId: "cagliari",
      sDate: "2026-05-01",
      steps: [
        {
          legs: [
            {
              arrive: "2026-05-01T09:10",
              depart: "2026-05-01T08:00",
              mode: "plane",
              toId: "rome",
            },
          ],
          type: "move",
        },
        {
          ...rome,
          outings: [
            {
              date: "2026-05-02",
              legs: [
                { distanceInKm: 30, mode: "bus", toId: "tivoli" },
                { distanceInKm: 40, mode: "bus", toId: "ostia" },
                { distanceInKm: 25, mode: "walk", toId: "rome" },
              ],
            },
          ],
        },
        {
          legs: [{ distanceInKm: 280, mode: "train", toId: "florence" }],
          type: "move",
        },
        {
          checkIn: "2026-05-04",
          checkOut: "2026-05-06",
          cityId: "florence",
          type: "stay",
        },
        {
          legs: [
            { mode: "train", toId: "rome" },
            { mode: "plane", toId: "cagliari" },
          ],
          type: "move",
        },
      ],
      title: "Rome",
    },
  ],
};

describe("buildWorld", () => {
  it("numbers a city's stays across trips in date order", () => {
    const later = {
      ...sources.trips[0],
      eDate: "2027-05-06",
      id: "a-later-rome",
      sDate: "2027-05-01",
    };
    const { trips } = buildWorld({
      ...sources,
      trips: [later, ...sources.trips],
    });

    expect(trips.map((trip) => trip.stays[0].visitIndex)).toEqual([0, 1]);
    expect(trips[1].id).toBe("a-later-rome");
  });

  it.each(["cities", "trips"] as const)(
    "refuses duplicate %s identifiers instead of shadowing documents",
    (kind) => {
      expect(() =>
        buildWorld({
          ...sources,
          [kind]: [...sources[kind], ...sources[kind]],
        }),
      ).toThrow(/Duplicate id/);
    },
  );

  it("resolves a city's country from the catalogue by its code", () => {
    const city = buildWorld(sources).citiesById.get("rome");
    expect(city?.country.name).toBe("Italy");
    expect(city?.country.stamp.emblem).toBe("/stamp-emblems/IT.webp");
  });

  it("refuses a city in a country the catalogue does not know", () => {
    expect(() =>
      buildWorld({
        ...sources,
        cities: [{ ...sources.cities[0], countryId: "Italy" }],
      }),
    ).toThrow(/unknown id "Italy"/);
  });

  it("resolves references to shared domain objects", () => {
    const world = buildWorld(sources);
    const [trip] = world.trips;

    expect(trip.stays[0].city).toBe(world.citiesById.get("rome"));
    expect(trip.origin).toBe(world.citiesById.get("cagliari"));
    expect(trip.start).toEqual(new Date(2026, 4, 1));
  });

  it("starts every leg where the previous one ended", () => {
    const legs = buildWorld(sources).trips[0].getLegs();

    expect(legs.map((leg) => `${leg.from.id}>${leg.to.id}`)).toEqual([
      "cagliari>rome",
      "rome>tivoli",
      "tivoli>ostia",
      "ostia>rome",
      "rome>florence",
      "florence>rome",
      "rome>cagliari",
    ]);
  });

  it("names the company of a bus ride, as it does a flight's", () => {
    const steps = [
      {
        legs: [
          {
            bus: { company: "flixbus" },
            mode: "bus" as const,
            toId: "rome",
          },
        ],
        type: "move" as const,
      },
      ...sources.trips[0].steps.slice(1),
    ];
    const { trips } = buildWorld({
      ...sources,
      trips: [{ ...sources.trips[0], steps }],
    });

    expect(trips[0].getLegs()[0].company).toBe("flixbus");
  });

  it("names a ride's company only for the mode the ride has now", () => {
    const steps = [
      {
        legs: [
          {
            flight: { company: "ryanair" },
            mode: "train" as const,
            toId: "rome",
          },
        ],
        type: "move" as const,
      },
      ...sources.trips[0].steps.slice(1),
    ];
    const { trips } = buildWorld({
      ...sources,
      trips: [{ ...sources.trips[0], steps }],
    });

    expect(trips[0].getLegs()[0].company).toBeUndefined();
  });

  it("dates every day-trip leg with the day trip", () => {
    const [outing] = buildWorld(sources).trips[0].stays[0].outings;

    expect(outing.legs.map((leg) => leg.date)).toEqual([
      "2026-05-02",
      "2026-05-02",
      "2026-05-02",
    ]);
  });

  it("reads a leg's duration from its local clocks when none is authored", () => {
    const [flight] = buildWorld(sources).trips[0].getLegs();

    expect(flight.duration).toEqual({ estimated: false, value: 70 });
  });

  it("keeps the wonders a stay is tagged with, and none for an untagged one", () => {
    const world = buildWorld({
      ...sources,
      trips: sources.trips.map((trip) => ({
        ...trip,
        steps: trip.steps.map((step) =>
          step.type === "stay" && step.cityId === "rome"
            ? { ...step, wonders: ["colosseum" as const] }
            : step,
        ),
      })),
    });
    expect(
      world.trips[0].stays.map(({ city, wonders }) => [city.id, wonders]),
    ).toEqual([
      ["rome", ["colosseum"]],
      ["florence", []],
    ]);
  });

  it("fails at the boundary for malformed documents", () => {
    expect(() =>
      buildWorld({
        ...sources,
        cities: [{ ...sources.cities[0], coordinates: [999, 41.9] }],
      }),
    ).toThrow(/Malformed dataset/);
  });

  it("names unresolved references close to their source", () => {
    expect(() =>
      buildWorld({
        ...sources,
        trips: [{ ...sources.trips[0], originCityId: "missing" }],
      }),
    ).toThrow('trip rome-2026 references unknown id "missing"');
  });

  it("orders trips by start date, then id, whatever order they loaded in", () => {
    const later = {
      ...sources.trips[0],
      eDate: "2027-01-04",
      id: "rome-2027",
      sDate: "2027-01-01",
    };
    const alsoLater = { ...later, id: "aaa-2027" };

    expect(
      buildWorld({
        ...sources,
        trips: [later, sources.trips[0], alsoLater],
      }).trips.map((trip) => trip.id),
    ).toEqual(["rome-2026", "aaa-2027", "rome-2027"]);
  });

  it("attaches galleries to stays and to places seen on a day trip", () => {
    const trip = sources.trips[0];
    const world = buildWorld({
      ...sources,
      photos: { "Italy/Rome/tr": "11", "Italy/Tivoli/tr": "1" },
      trips: [
        {
          ...trip,
          steps: [
            trip.steps[0],
            {
              ...rome,
              outings: [
                {
                  date: "2026-05-02",
                  legs: [
                    {
                      mode: "bus",
                      photoPath: "Italy/Tivoli/tr",
                      toId: "tivoli",
                    },
                    { mode: "bus", toId: "rome" },
                  ],
                },
              ],
              photoPath: "Italy/Rome/tr",
            },
          ],
        },
      ],
    });
    const tivoli = world.citiesById.get("tivoli")!;

    expect(world.trips[0].stays[0].gallery).toEqual({
      count: 2,
      path: "Italy/Rome/tr",
      range: undefined,
    });
    expect(
      world.trips[0].destinations.find(
        (destination) => destination.city.id === tivoli.id,
      )?.gallery?.count,
    ).toBe(1);
  });

  it("counts only a stay's own part of a gallery it shares", () => {
    const trip = sources.trips[0];
    const world = buildWorld({
      ...sources,
      photos: { "Italy/Rome/tr": "1111" },
      trips: [
        {
          ...trip,
          steps: [
            {
              ...rome,
              photoPath: "Italy/Rome/tr",
              photoRange: { from: 2, to: 3 },
            },
          ],
        },
      ],
    });

    expect(world.trips[0].stays[0].gallery?.count).toBe(2);
  });

  it("leaves a stay pointing at a missing manifest with an empty gallery", () => {
    const trip = sources.trips[0];
    const world = buildWorld({
      ...sources,
      trips: [{ ...trip, steps: [{ ...rome, photoPath: "nothing/here" }] }],
    });

    expect(world.trips[0].stays[0].gallery?.count).toBe(0);
  });

  it("does not count a video that has no YouTube id yet", () => {
    const world = buildWorld({
      ...sources,
      photos: { "Italy/Rome/tr": "10" },
      trips: [
        {
          ...sources.trips[0],
          steps: [{ ...rome, photoPath: "Italy/Rome/tr" }],
        },
      ],
    });

    expect(world.trips[0].stays[0].gallery?.count).toBe(1);
  });

  it("refuses a photo index that is not a string of publish flags", () => {
    expect(() =>
      buildWorld({ ...sources, photos: { "Italy/Rome/tr": "1x" } }),
    ).toThrow(/Malformed dataset/);
  });

  it("lists a lived-in city once when both the city and the config say so", () => {
    const world = buildWorld({
      ...sources,
      cities: sources.cities.map((city) =>
        city.id === "rome" ? { ...city, isLived: true } : city,
      ),
      livedCityIds: ["rome"],
    });

    expect(world.livedCities.map((city) => city.id)).toEqual(["rome"]);
  });

  it("refuses a value that is not a dataset at all", () => {
    expect(() => buildWorld(null)).toThrow(/Malformed dataset/);
    expect(() => buildWorld({})).toThrow(/Malformed dataset/);
  });
});

describe("Trip", () => {
  const [trip] = buildWorld(sources).trips;

  it("counts only nights slept in a stay", () => {
    expect(trip.getNights()).toBe(5);
  });

  it("adds up every mode, walking included", () => {
    const totals = trip.getModeTotals();

    expect(totals.walk).toEqual({
      count: 1,
      km: 25,
      minutes: expect.any(Number),
    });
    expect(totals.bus?.km).toBe(70);
    expect(totals.train?.count).toBe(2);
  });

  it("never counts a flight without an airline as zero kilometres", () => {
    expect(
      trip
        .getLegs()
        .filter((leg) => leg.mode === "plane")
        .every((leg) => leg.distance.value > 0),
    ).toBe(true);
  });

  it("tells stays, places seen, and places passed through apart", () => {
    expect(
      trip.destinations.map(({ city, kind }) => `${kind}:${city.id}`),
    ).toEqual([
      "stopover:cagliari",
      "stay:rome",
      "visit:tivoli",
      "visit:ostia",
      "stay:florence",
      "stopover:rome",
      "stopover:cagliari",
    ]);
  });

  it("ends where the last leg arrives", () => {
    expect(trip.returnTo.id).toBe("cagliari");
  });
});
