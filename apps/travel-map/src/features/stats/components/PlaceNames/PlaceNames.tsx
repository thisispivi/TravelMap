import "./PlaceNames.scss";

import { City } from "@travelmap/core";
import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode } from "react";

/**
 * Properties accepted by the PlaceNames component.
 * @property {City[]} cities - The places, in order
 * @property {boolean} [isRoute] - Whether they are the stops of one journey
 */
interface PlaceNamesProps {
  cities: City[];
  isRoute?: boolean;
}

/**
 * PlaceNames component
 * Names places with their flags, an arrow between them when they are the two
 * ends of a journey.
 * @component
 * @param {PlaceNamesProps} props - The names props
 * @param {City[]} props.cities - The places, in order
 * @param {boolean} [props.isRoute=false] - Whether they are the stops of one journey
 * @returns {ReactNode} The names
 */
export function PlaceNames({
  cities,
  isRoute = false,
}: PlaceNamesProps): ReactNode {
  const { currLanguage } = useLanguage(["home"]);

  return (
    <span className="stats-tile__places">
      {cities.map((city, index) => (
        <span className="stats-tile__place" key={`${city.id}-${index}`}>
          {isRoute && index > 0 ? "→ " : null}
          <CountryFlag countryId={city.country.id} />
          {city.getLocalizedName(currLanguage)}
        </span>
      ))}
    </span>
  );
}
