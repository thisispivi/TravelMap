import type { TFunction } from "i18next";

import { EditorError } from "@/data/httpResponse";

/**
 * Words a caught failure for the author in their language. Anything that is not
 * an `EditorError` is a bug rather than something the author can fix, so it
 * reads as the screen's own fallback message.
 * @param {unknown} error - The caught value
 * @param {TFunction} t - The editor's translator
 * @param {string} fallbackKey - The screen's message for an unexpected failure
 * @returns {string} The text to show
 */
export function errorText(
  error: unknown,
  t: TFunction,
  fallbackKey: string,
): string {
  return error instanceof EditorError
    ? t(`errors.${error.code}`, {
        ...error.params,
        defaultValue: t(fallbackKey),
      })
    : t(fallbackKey);
}
