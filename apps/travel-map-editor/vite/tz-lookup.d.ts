declare module "tz-lookup" {
  /**
   * Resolves the IANA timezone covering a coordinate.
   * @param {number} latitude - The latitude in degrees
   * @param {number} longitude - The longitude in degrees
   * @returns {string} The IANA timezone name
   */
  export default function tzLookup(latitude: number, longitude: number): string;
}
