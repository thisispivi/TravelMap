import { describe, expect, it } from "vitest";

import { localeName } from "./localeName";

describe("localeName", () => {
  it("names the region only when it is not the language's usual one", () => {
    expect(localeName("it-IT", "en-US")).toBe("Italian");
    expect(localeName("it-IT", "it-IT")).toBe("italiano");
    expect(localeName("en-GB", "en-US")).toBe("British English");
  });

  it("returns a tag it cannot read as written", () => {
    expect(localeName("not a tag", "en-US")).toBe("not a tag");
  });
});
