import { expect, it } from "vitest";

import { unreleasedFiles } from "./releaseScope.mjs";

it("lets documentation follow a release without a new one", () => {
  expect(
    unreleasedFiles([
      "docs/GUIDE.md",
      "README.md",
      ".github/workflows/ci.yml",
      "",
    ]),
  ).toEqual([]);
});

it("reports code and dependencies that no release covers", () => {
  expect(
    unreleasedFiles([
      "README.md",
      "pnpm-lock.yaml",
      "apps/travel-map/src/a.ts",
    ]),
  ).toEqual(["pnpm-lock.yaml", "apps/travel-map/src/a.ts"]);
});
