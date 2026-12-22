import { describe, expect, it } from "vitest";

import type { DatasetSnapshot } from "@/data/store";

import {
  canImportForVisit,
  manifestKeyFor,
  manifestPathForVisit,
  parseManifest,
  photoFolderFor,
} from "./photoManifest";

const dataset: DatasetSnapshot = {
  cities: [
    {
      path: "cities/Italy/Monza/Monza.json",
      value: {
        coordinates: [9.2744, 45.5845],
        countryId: "IT",
        id: "Monza",
        name: "Monza",
        timeZone: "Europe/Rome",
      },
    },
  ],
  config: { path: "site.config.json", value: { media: { root: "/Travels" } } },
  photos: [],
  trips: [],
};

const monzaStay = {
  cityId: "Monza",
  eDate: "2026-11-09",
  sDate: "2026-11-05",
};

describe("manifest paths", () => {
  it("names a manifest after the stay's country, city, and dates", () => {
    const path = manifestPathForVisit(dataset, monzaStay);
    expect(path).toBe("photos/Italy/Monza/tr_051126_091126.json");
    expect(manifestKeyFor(path)).toBe("Italy/Monza/tr_051126_091126");
  });
});

describe("canImportForVisit", () => {
  it("allows an import for a resolvable stay", () => {
    expect(canImportForVisit(dataset, monzaStay)).toBe(true);
  });

  it("refuses a stay whose city is not in the dataset", () => {
    expect(canImportForVisit(dataset, { ...monzaStay, cityId: "Ghost" })).toBe(
      false,
    );
  });

  it("refuses a malformed date rather than deriving a wrong path", () => {
    expect(
      canImportForVisit(dataset, { ...monzaStay, sDate: "2026-11-5" }),
    ).toBe(false);
  });
});

describe("parseManifest", () => {
  it("accepts a complete photo entry", () => {
    const valid = parseManifest(
      JSON.stringify([
        {
          height: 2,
          original: "/Travels/Italy/Monza/001c.webp",
          thumbnail: "/Travels/Italy/Monza/001t.webp",
          width: 3,
        },
      ]),
    );

    expect(valid.images).toHaveLength(1);
    expect(valid.problems).toEqual([]);
  });

  it("reports a video entry that never got its source", () => {
    const video = parseManifest(
      JSON.stringify([
        {
          height: 9,
          thumbnail: "/Travels/Italy/Monza/002t.webp",
          width: 16,
          youtube: true,
        },
      ]),
    );

    expect(video.problems[0]?.code).toBe("missingOriginal");
  });

  it("reports every path that sits outside the configured media root", () => {
    const wrongRoot = parseManifest(
      JSON.stringify([
        {
          height: 2,
          original: "/Other/Italy/Monza/001c.webp",
          thumbnail: "/Other/Italy/Monza/001t.webp",
          width: 3,
        },
      ]),
    );

    expect(
      wrongRoot.problems.filter(({ code }) => code === "unexpectedRoot"),
    ).toHaveLength(2);
  });

  it("names the reason a manifest could not be read", () => {
    expect(parseManifest("{}").problems[0]?.code).toBe("notArray");
    expect(parseManifest("not json").problems[0]?.code).toBe("invalidJson");
    expect(
      parseManifest(JSON.stringify([{ thumbnail: "missing dimensions" }]))
        .problems[0]?.code,
    ).toBe("invalidEntry");
  });

  it("refuses a photo with no path while keeping a video awaiting its id", () => {
    const thumbnail = "/Travels/Italy/Monza/003t.webp";
    expect(
      parseManifest(
        JSON.stringify([{ height: 2, original: "", thumbnail, width: 3 }]),
      ).problems[0]?.code,
    ).toBe("invalidEntry");

    const video = parseManifest(
      JSON.stringify([
        { height: 9, original: "", thumbnail, width: 16, youtube: true },
      ]),
    );
    expect(video.images).toHaveLength(1);
    expect(video.images[0]?.original).toBeUndefined();
    expect(video.problems[0]?.code).toBe("missingOriginal");
    expect(video.problems[0]?.severity).toBe("warning");
  });

  it("refuses an entry carrying a field the dataset schema would reject", () => {
    expect(
      parseManifest(
        JSON.stringify([
          {
            height: 2,
            original: "/Travels/Italy/Monza/001c.webp",
            thumbnail: "/Travels/Italy/Monza/001t.webp",
            typo: true,
            width: 3,
          },
        ]),
      ).problems[0]?.code,
    ).toBe("invalidEntry");
  });
});

describe("photoFolderFor", () => {
  it("names the country in words, as the galleries already do", () => {
    expect(photoFolderFor(dataset, "Monza")).toEqual({
      city: "Monza",
      country: "Italy",
    });
  });
});

describe("video ids in a manifest", () => {
  const video = {
    height: 9,
    thumbnail: "/Travels/a.webp",
    width: 16,
    youtube: true,
  };

  it("stores only the id of a pasted address", () => {
    const { images, problems } = parseManifest(
      JSON.stringify([
        { ...video, original: "https://youtube.com/shorts/lRCx0s2LXGg" },
      ]),
    );
    expect(images[0].original).toBe("lRCx0s2LXGg");
    expect(problems).toEqual([]);
  });

  it("asks for the id again when the value is not one", () => {
    expect(
      parseManifest(JSON.stringify([{ ...video, original: "/Travels/x" }]))
        .problems,
    ).toEqual([{ code: "missingOriginal", index: 0, severity: "warning" }]);
  });
});
