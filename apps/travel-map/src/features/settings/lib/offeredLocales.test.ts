import { describe, expect, it } from "vitest";

import { offeredLocales } from "./offeredLocales";

describe("offeredLocales", () => {
  it("offers the default and the configured translated languages", () => {
    expect(offeredLocales(["it-IT"], "en-US")).toEqual(["en-US", "it-IT"]);
  });

  it("offers every language when the configuration names none", () => {
    expect(offeredLocales(undefined, "en-US")).toEqual(["en-US", "it-IT"]);
  });

  it("ignores a configured language with no translations", () => {
    expect(offeredLocales(["fr-FR"], "en-US")).toEqual(["en-US"]);
  });

  it("keeps the active language even when it is not configured", () => {
    expect(offeredLocales([], "it-IT")).toEqual(["en-US", "it-IT"]);
  });
});
