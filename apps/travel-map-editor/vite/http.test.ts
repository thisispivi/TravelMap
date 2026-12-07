import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const viteDirectory = import.meta.dirname;
const localesDirectory = join(viteDirectory, "..", "public", "locales");

/**
 * Collects every error code the editor middleware can answer with. The 500
 * code is left out: the editor shows the screen's own message for it.
 * @returns {Set<string>} The codes
 */
function middlewareCodes(): Set<string> {
  const codes = new Set<string>();
  for (const file of readdirSync(viteDirectory)) {
    if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue;
    const source = readFileSync(join(viteDirectory, file), "utf8");
    for (const [, code] of source.matchAll(
      /(?:RequestError\(\s*|code: )"([a-zA-Z]+)"/g,
    ))
      codes.add(code);
  }
  codes.delete("unexpected");
  return codes;
}

describe("middleware error codes", () => {
  it.each(["en-US", "it-IT"])("each has a %s translation", (locale) => {
    const messages: unknown = JSON.parse(
      readFileSync(join(localesDirectory, locale, "editor.json"), "utf8"),
    );
    const errors =
      typeof messages === "object" && messages !== null && "errors" in messages
        ? messages.errors
        : {};
    const missing = [...middlewareCodes()].filter(
      (code) =>
        typeof errors !== "object" || errors === null || !(code in errors),
    );

    expect(missing).toEqual([]);
  });
});
