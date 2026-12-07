import { describe, expect, it } from "vitest";

import { toAuthoredZoom, toMapLibreZoom } from "./derive";

describe("authored zoom", () => {
  it("maps the authored scale onto MapLibre's", () => {
    expect(toMapLibreZoom(1)).toBe(1);
    expect(toMapLibreZoom(2)).toBe(2);
    expect(toMapLibreZoom(100)).toBeCloseTo(7.64, 2);
  });

  it("reads anything below one as the widest view", () => {
    expect(toMapLibreZoom(0)).toBe(1);
  });

  it("converts back to what the editor stores", () => {
    expect(toAuthoredZoom(toMapLibreZoom(150))).toBe(150);
  });
});
