/**
 * Names a locale tag in words. The region is left out when it is the language's
 * usual one, so `it-IT` is `Italian` but `en-GB` stays `British English`. A tag
 * the browser cannot read is returned as it was written.
 * @param {string} locale - The locale to name
 * @param {string} displayLocale - The language to name it in
 * @returns {string} The name
 */
export function localeName(locale: string, displayLocale: string): string {
  try {
    const { language, region } = new Intl.Locale(locale);
    const isUsualRegion =
      new Intl.Locale(language).maximize().region === region;
    const names = new Intl.DisplayNames([displayLocale], { type: "language" });
    return names.of(isUsualRegion ? language : locale) ?? locale;
  } catch {
    return locale;
  }
}
