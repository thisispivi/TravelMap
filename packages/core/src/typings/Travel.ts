import { City } from "../classes/City";

/**
 * Flight distance category relative to country and continent boundaries.
 * @property {string} NATIONAL - The national travel category
 * @property {string} INTERNATIONAL - The international travel category
 * @property {string} INTERCONTINENTAL - The intercontinental travel category
 */
export enum TravelType {
  NATIONAL = "national",
  INTERNATIONAL = "international",
  INTERCONTINENTAL = "intercontinental",
}

/**
 * Classifies a flight by how far it reaches across borders.
 * @param {City} from - Where the flight left
 * @param {City} to - Where it landed
 * @returns {TravelType} National, international or intercontinental
 */
export function travelType(from: City, to: City): TravelType {
  if (from.country === to.country) return TravelType.NATIONAL;
  return from.country.continent === to.country.continent
    ? TravelType.INTERNATIONAL
    : TravelType.INTERCONTINENTAL;
}
