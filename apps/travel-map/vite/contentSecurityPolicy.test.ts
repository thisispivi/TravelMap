import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { expect, it } from "vitest";

import { metaPolicy } from "./contentSecurityPolicy.ts";

it("reads the policy the Docker image sends, without the header-only directive", () => {
  const policy = metaPolicy(
    readFileSync(
      resolve(import.meta.dirname, "../../../docker/security-headers.conf"),
      "utf8",
    ),
  );
  expect(policy).toContain("default-src 'self'");
  expect(policy).toContain("script-src 'self'");
  expect(policy).not.toContain("frame-ancestors");
});

it("refuses to build without a policy", () => {
  expect(() => metaPolicy("")).toThrow();
});
