import { describe, expect, it } from "vitest";

import { anchoredMenuStyle } from "./useAnchoredMenu";

const position = { left: 10, maxHeight: 200, top: 300, width: 120 };

describe("anchoredMenuStyle", () => {
  it("hangs a menu below its anchor from the top edge", () => {
    expect(anchoredMenuStyle({ ...position, placement: "bottom" })).toEqual({
      bottom: undefined,
      left: 10,
      maxHeight: 200,
      top: 300,
      width: 120,
    });
  });

  it("grows a menu above its anchor upwards from the bottom edge", () => {
    const style = anchoredMenuStyle({ ...position, placement: "top" });
    expect(style.top).toBeUndefined();
    expect(style.bottom).toBe(window.innerHeight - 300);
  });
});
