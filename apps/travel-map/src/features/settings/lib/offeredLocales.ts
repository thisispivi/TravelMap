import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  SupportedLocale,
} from "@travelmap/ui/i18n/locale";

/**
 * Lists the languages to offer: the default, plus those the site configuration
 * lists that have translations; every one when it lists none at all. The active
 * language stays in the list, or no option would show as selected.
 * @param {string[] | undefined} configured - The `locales` of the site configuration
 * @param {SupportedLocale} current - The active language
 * @returns {SupportedLocale[]} The languages, in their usual order
 */
export function offeredLocales(
  configured: string[] | undefined,
  current: SupportedLocale,
): SupportedLocale[] {
  if (!configured) return [...SUPPORTED_LOCALES];
  return SUPPORTED_LOCALES.filter(
    (locale) =>
      locale === DEFAULT_LOCALE ||
      locale === current ||
      configured.includes(locale),
  );
}
