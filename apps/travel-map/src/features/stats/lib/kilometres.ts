import { formatMileage } from "@travelmap/ui/i18n/format";

/**
 * Prints a distance in kilometres.
 * @param {number} km - The distance
 * @param {string} locale - The active locale
 * @returns {string} Such as `9,853 km`
 */
export function kilometresIn(km: number, locale: string): string {
  return `${formatMileage(km, locale, 0)} km`;
}
