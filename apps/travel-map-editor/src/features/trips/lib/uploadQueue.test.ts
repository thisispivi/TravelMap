import { describe, expect, it } from "vitest";

import { nextManifest } from "./uploadQueue";

/**
 * Builds a gallery entry with a recognisable thumbnail.
 * @param {string} name - The file stem
 * @param {number} [width=4] - The stored width ratio
 * @returns {{ height: number; original: string; thumbnail: string; width: number }} The entry
 */
function entry(
  name: string,
  width = 4,
): { height: number; original: string; thumbnail: string; width: number } {
  return {
    height: 3,
    original: `/Travels/Italy/Rome/${name}c.webp`,
    thumbnail: `/Travels/Italy/Rome/${name}t.webp`,
    width,
  };
}

describe("nextManifest", () => {
  it("sorts old and new names naturally regardless of upload completion order", () => {
    expect(
      nextManifest(
        [entry("10"), entry("1")],
        [entry("3-abcd1234"), entry("2")],
        false,
      ),
    ).toEqual([entry("1"), entry("2"), entry("3-abcd1234"), entry("10")]);
  });

  it("ignores the generated thumbnail suffix when comparing name prefixes", () => {
    expect(nextManifest([], [entry("AB"), entry("A")], false)).toEqual([
      entry("A"),
      entry("AB"),
    ]);
  });

  it("preserves numbered positions and sorts only new files for shared ranges", () => {
    expect(
      nextManifest(
        [entry("d"), entry("b")],
        [entry("c"), entry("d", 16), entry("a")],
        true,
      ),
    ).toEqual([entry("d", 16), entry("b"), entry("a"), entry("c")]);
  });

  it("keeps the last write and the authored alt text without duplicating photos", () => {
    expect(
      nextManifest(
        [{ ...entry("a"), alt: "Rome" }],
        [entry("a"), entry("a", 16)],
        false,
      ),
    ).toEqual([{ ...entry("a", 16), alt: "Rome" }]);
    expect(nextManifest([], [entry("a"), entry("a", 16)], false)).toEqual([
      entry("a", 16),
    ]);
  });
});
