import { expect, it } from "vitest";

import { hasPhotoRanges, unusedManifests } from "./dataset";
import type { DatasetSnapshot } from "./store";

it("protects galleries linked by stays, journeys and outings", () => {
  const day = "2026-03-26";
  const dataset: DatasetSnapshot = {
    cities: [],
    config: { path: "site.config.json", value: {} },
    photos: ["stay", "move", "outing", "unused"].map((name) => ({
      path: `photos/Italy/${name}.json`,
      value: [],
    })),
    trips: [
      {
        path: "trips/italy.json",
        value: {
          id: "italy",
          title: "Italy",
          originCityId: "Milan",
          sDate: day,
          eDate: day,
          steps: [
            {
              type: "move",
              legs: [{ mode: "train", toId: "Rome", photoPath: "Italy/move" }],
            },
            {
              type: "stay",
              cityId: "Rome",
              checkIn: day,
              checkOut: day,
              photoPath: "Italy/stay",
              outings: [
                {
                  date: day,
                  legs: [
                    {
                      mode: "train",
                      toId: "Tivoli",
                      photoPath: "Italy/outing",
                      photoRange: { from: 2 },
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    ],
  };
  expect(hasPhotoRanges(dataset, "Italy/outing")).toBe(true);
  expect(hasPhotoRanges(dataset, "Italy/stay")).toBe(false);
  expect(unusedManifests(dataset)).toEqual(["photos/Italy/unused.json"]);
});
