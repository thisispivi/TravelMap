import { City } from "@travelmap/core";
import { ReactNode } from "react";

import { futureCities, livedCities, visitedCities } from "@/data/world";

import { Marker, MarkerVariant } from "../Marker/Marker";

/**
 * Properties accepted by the grouped map markers.
 * @property {City | null} hoveredCity - The currently highlighted city
 * @property {City[]} layoverCities - Auxiliary cities shown as layovers
 * @property {(city: City) => void} onFocusCity - Brings a city reached with the keyboard into view
 * @property {(city: City | null) => void} onHoverCity - Updates the highlighted city
 * @property {(city: City) => void} onSelectCity - Selects a city marker
 * @property {Set<string> | null} tripCityIds - The open trip's cities, whose
 * pins stay at full strength, or null when no trip is open
 */
interface MapMarkersProps {
  hoveredCity: City | null;
  layoverCities: City[];
  onFocusCity: (city: City) => void;
  onHoverCity: (city: City | null) => void;
  onSelectCity: (city: City) => void;
  tripCityIds: Set<string> | null;
}

/**
 * Orders markers north-to-south and then west-to-east for stable rendering.
 * @param {City} firstCity - The first city to compare
 * @param {City} secondCity - The second city to compare
 * @returns {number} The relative sort order
 */
function sortByCoordinates(firstCity: City, secondCity: City): number {
  const [firstLongitude, firstLatitude] = firstCity.coordinates;
  const [secondLongitude, secondLatitude] = secondCity.coordinates;

  if (firstLatitude !== secondLatitude) {
    return firstLatitude < secondLatitude ? 1 : -1;
  }
  if (firstLongitude !== secondLongitude) {
    return firstLongitude < secondLongitude ? -1 : 1;
  }
  return 0;
}

/**
 * MapMarkers component
 * Renders every city marker in its corresponding visit-state group.
 * @component
 * @param {MapMarkersProps} props
 * @param {City | null} props.hoveredCity - The currently highlighted city
 * @param {City[]} props.layoverCities - Auxiliary cities shown as layovers
 * @param {(city: City) => void} props.onFocusCity - Brings a city reached with the keyboard into view
 * @param {(city: City | null) => void} props.onHoverCity - Updates the highlighted city
 * @param {(city: City) => void} props.onSelectCity - Selects a city marker
 * @param {Set<string> | null} props.tripCityIds - The open trip's cities, or
 * null when no trip is open
 * @returns {ReactNode} The grouped city markers
 */
export function MapMarkers({
  hoveredCity,
  layoverCities,
  onFocusCity,
  onHoverCity,
  onSelectCity,
  tripCityIds,
}: MapMarkersProps): ReactNode {
  const groups: [City[], MarkerVariant][] = [
    [visitedCities, "visited"],
    [futureCities, "future"],
    [livedCities, "lived"],
    [layoverCities, "layover"],
  ];

  return (
    <>
      {groups.map(([cities, variant]) =>
        cities
          .toSorted(sortByCoordinates)
          .map((city) => (
            <Marker
              city={city}
              hoveredCity={hoveredCity}
              isMuted={tripCityIds ? !tripCityIds.has(city.id) : false}
              key={`${variant}-${city.id}`}
              onFocusCity={onFocusCity}
              onHoverCity={onHoverCity}
              onSelectCity={onSelectCity}
              variant={variant}
            />
          )),
      )}
    </>
  );
}
