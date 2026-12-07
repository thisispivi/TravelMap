import { createInstance } from "i18next";
import { describe, expect, it } from "vitest";

import { EditorError, errorFromResponse } from "@/data/httpResponse";

import { errorText } from "./editorError";

const i18n = createInstance();
await i18n.init({
  lng: "en",
  resources: {
    en: {
      translation: {
        errors: { conflict: "Changed on disk." },
        save: { failed: "Not saving" },
      },
    },
  },
});
const { t } = i18n;

describe("errorText", () => {
  it("words a coded failure through its translation", () => {
    expect(
      errorText(
        new EditorError("conflict", "Changed on disk."),
        t,
        "save.failed",
      ),
    ).toBe("Changed on disk.");
  });

  it("shows the screen's fallback for anything else", () => {
    expect(errorText(new TypeError("x is undefined"), t, "save.failed")).toBe(
      "Not saving",
    );
    expect(errorText(null, t, "save.failed")).toBe("Not saving");
    expect(
      errorText(new EditorError("notTranslated", "Missing."), t, "save.failed"),
    ).toBe("Not saving");
  });
});

describe("errorFromResponse", () => {
  it("keeps the code and message an endpoint answered with", () => {
    const error = errorFromResponse(409, {
      code: "conflict",
      error: "This file changed on disk.",
    });

    expect(error.code).toBe("conflict");
    expect(error.message).toBe("This file changed on disk.");
  });

  it("falls back to a generic code with the status for an unknown body", () => {
    const error = errorFromResponse(502, "<html>Bad gateway</html>");

    expect(error.code).toBe("requestFailed");
    expect(error.params).toEqual({ status: 502 });
  });
});
