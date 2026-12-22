import { findCountry, type TripJson } from "@travelmap/core";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DatasetSnapshot } from "@/data/store";
import type { WorldCity } from "@/shared/lib/gazetteer";

import { matchRows, planImport } from "./matchRows";

const dataset: DatasetSnapshot = {
  cities: [
    {
      path: "cities/IT/Milan/Milan.json",
      value: {
        coordinates: [9.19, 45.46],
        countryId: "IT",
        id: "Milan",
        name: "Milan",
        timeZone: "Europe/Rome",
      },
    },
  ],
  config: { path: "site.config.json", value: {} },
  photos: [],
  trips: [],
};
const trip: TripJson = {
  eDate: "2024-05-12",
  id: "japan",
  originCityId: "Milan",
  sDate: "2024-05-12",
  steps: [],
  title: "Japan",
};
const tokyo: WorldCity = {
  coordinates: [139.69, 35.69],
  country: findCountry("JP"),
  countryCode: "JP",
  key: "tokyo",
  name: "Tokyo",
  population: 9_000_000,
  timeZone: "Asia/Tokyo",
};
const row = { line: 1, name: "Tokyo", text: "Tokyo" };

afterEach(() => vi.unstubAllGlobals());

describe("planImport", () => {
  it("flies to a far city the import itself creates", () => {
    const plan = planImport(
      trip,
      [{ candidates: [], chosen: tokyo, disposition: "create", row }],
      dataset,
    );
    expect(plan.created).toBe(1);
    expect(plan.trip.steps[0]).toMatchObject({
      legs: [{ mode: "plane", toId: "Tokyo" }],
    });
  });

  it("creates a city named twice only once, and skips what nothing matched", () => {
    const create = {
      candidates: [],
      chosen: tokyo,
      disposition: "create" as const,
      row,
    };
    const plan = planImport(
      trip,
      [create, create, { candidates: [], disposition: "unmatched", row }],
      dataset,
    );
    expect(plan).toMatchObject({ created: 1, reused: 1, skipped: 1 });
    expect(plan.writes).toHaveLength(1);
  });
});

describe("matchRows", () => {
  it("keeps every row reviewable when the city search is down", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const matched = await matchRows(
      [row, { line: 2, name: "milan", text: "milan" }],
      dataset,
    );
    expect(matched.map(({ disposition }) => disposition)).toEqual([
      "unmatched",
      "reuse",
    ]);
  });
});
