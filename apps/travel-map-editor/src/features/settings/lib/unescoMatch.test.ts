import { describe, expect, it } from "vitest";

import { siteKey } from "./unescoMatch";

describe("siteKey", () => {
  it("ignores accents, case, punctuation and footnote numbers", () => {
    expect(siteKey("Works of Antoni Gaudí * 25")).toBe(
      siteKey("works of antoni gaudi"),
    );
  });

  it("keeps a year that belongs to the name", () => {
    expect(siteKey("D-Day Beaches, 1944")).toBe("d day beaches 1944");
  });
});
