import { City } from "@travelmap/core";
import { describe, expect, it } from "vitest";

import {
  FlightReach,
  flightReach,
  getDonutSegments,
  getFlightTypeStats,
} from "./flightTypes";

/**
 * Builds a city that only knows its country.
 * @param {object} country - The country, compared by identity
 * @returns {City} The stand-in city
 */
function cityIn(country: object): City {
  /* flightReach reads only the country and its continent. */
  return { country } as unknown as City;
}

describe("flightReach", () => {
  const italy = { continent: "europe" };
  const rome = cityIn(italy);

  it("names a flight by the borders it crosses", () => {
    expect(flightReach(rome, cityIn(italy))).toBe(FlightReach.NATIONAL);
    expect(flightReach(rome, cityIn({ continent: "europe" }))).toBe(
      FlightReach.INTERNATIONAL,
    );
    expect(flightReach(rome, cityIn({ continent: "asia" }))).toBe(
      FlightReach.INTERCONTINENTAL,
    );
  });
});

describe("getFlightTypeStats", () => {
  it("counts flights and adds up kilometres for every type", () => {
    expect(
      getFlightTypeStats([
        { km: 9000, type: FlightReach.INTERCONTINENTAL },
        { km: 400, type: FlightReach.NATIONAL },
        { km: 600, type: FlightReach.NATIONAL },
        { km: 1500, type: FlightReach.INTERNATIONAL },
      ]),
    ).toEqual({
      count: 4,
      km: 11500,
      types: [
        { count: 2, km: 1000, type: FlightReach.NATIONAL },
        { count: 1, km: 1500, type: FlightReach.INTERNATIONAL },
        { count: 1, km: 9000, type: FlightReach.INTERCONTINENTAL },
      ],
    });
  });

  it("leaves out the types never flown", () => {
    expect(
      getFlightTypeStats([
        { km: 500, type: FlightReach.INTERNATIONAL },
      ]).types.map(({ type }) => type),
    ).toEqual([FlightReach.INTERNATIONAL]);
  });

  it("has nothing to split without flights", () => {
    expect(getFlightTypeStats([])).toEqual({ count: 0, km: 0, types: [] });
  });

  it("counts a flight with no usable distance without spoiling the kilometres", () => {
    expect(
      getFlightTypeStats([
        { km: Number.NaN, type: FlightReach.NATIONAL },
        { km: 0, type: FlightReach.NATIONAL },
        { km: 300, type: FlightReach.NATIONAL },
      ]),
    ).toEqual({
      count: 3,
      km: 300,
      types: [{ count: 3, km: 300, type: FlightReach.NATIONAL }],
    });
  });
});

describe("getDonutSegments", () => {
  it("closes the ring around a value alone", () => {
    expect(getDonutSegments([7])).toEqual([{ length: 1, offset: 0 }]);
  });

  it("keeps arcs in order, apart and inside the circle", () => {
    const [first, second, third] = getDonutSegments([1, 1, 2]);
    expect(first.offset + first.length).toBeLessThan(second.offset);
    expect(second.offset + second.length).toBeLessThan(third.offset);
    expect(third.offset + third.length).toBeLessThan(1);
    expect(third.length).toBeGreaterThan(first.length);
  });

  it("still draws a sliver smaller than the gap", () => {
    expect(getDonutSegments([1, 999])[0].length).toBeGreaterThan(0);
  });

  it("draws nothing for a value of zero, or when every value is zero", () => {
    expect(getDonutSegments([0, 5])[0].length).toBe(0);
    expect(getDonutSegments([0, 0]).map(({ length }) => length)).toEqual([
      0, 0,
    ]);
  });
});
