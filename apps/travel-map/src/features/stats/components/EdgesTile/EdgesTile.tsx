import "./EdgesTile.scss";

import { City } from "@travelmap/core";
import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { formatMileage } from "@travelmap/ui/i18n/format";
import { classNames } from "@travelmap/ui/lib/classNames";
import { Compass } from "lucide-react";
import { ReactNode } from "react";

import { homeCity } from "@/data/world";

import { useShowCity } from "../../hooks/useShowCity";
import { stats } from "../../lib/stats";
import { StatTile } from "../StatTile/StatTile";

/**
 * Prints a latitude or longitude with its compass letter.
 * @param {number} degrees - The signed coordinate
 * @param {string} positive - The letter for a positive coordinate
 * @param {string} negative - The letter for a negative one
 * @param {string} locale - The active locale
 * @returns {string} Such as `59.33° N`
 */
function coordinateIn(
  degrees: number,
  positive: string,
  negative: string,
  locale: string,
): string {
  return `${formatMileage(Math.abs(degrees), locale)}° ${degrees < 0 ? negative : positive}`;
}

/**
 * Properties accepted by the EdgeCity component.
 * @property {"north" | "south" | "east" | "west"} edge - Which end of the map it is
 * @property {City} city - The city there
 */
interface EdgeCityProps {
  edge: "north" | "south" | "east" | "west";
  city: City;
}

/**
 * EdgeCity component
 * One point of the compass: the city at that end of the map, with its flag and
 * the coordinate that puts it there. Pressing it shows it on the map.
 * @component
 * @param {EdgeCityProps} props - The point's props
 * @param {"north" | "south" | "east" | "west"} props.edge - Which end of the map it is
 * @param {City} props.city - The city there
 * @returns {ReactNode} The compass point
 */
function EdgeCity({ edge, city }: EdgeCityProps): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const { showCity } = useShowCity();
  const name = city.getLocalizedName(currLanguage);
  const [longitude, latitude] = city.coordinates;

  return (
    <button
      aria-label={t("stats.edges.showOnMap", { city: name })}
      className={classNames("stats-tile__edge", `stats-tile__edge--${edge}`)}
      onClick={() => showCity(city)}
      type="button"
    >
      <span className="stats-tile__edge-label">{t(`stats.edges.${edge}`)}</span>
      <span className="stats-tile__edge-name">
        <CountryFlag countryId={city.country.id} />
        {name}
      </span>
      <span className="stats-tile__edge-coordinate">
        {edge === "north" || edge === "south"
          ? coordinateIn(
              latitude,
              t("stats.edges.letter.N"),
              t("stats.edges.letter.S"),
              currLanguage,
            )
          : coordinateIn(
              longitude,
              t("stats.edges.letter.E"),
              t("stats.edges.letter.W"),
              currLanguage,
            )}
      </span>
    </button>
  );
}

/**
 * EdgesTile component
 * One tile of the statistics bento: the furthest cities slept in each way, laid
 * out as a compass around home, with how far apart they lie.
 * @component
 * @returns {ReactNode} The tile, or nothing before the first night away
 */
export function EdgesTile(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const { edges } = stats;
  const home = homeCity;
  if (!edges) return null;

  return (
    <StatTile area="edges" title={t("stats.edges.title")}>
      <div className="stats-tile__compass">
        <EdgeCity city={edges.north} edge="north" />
        <EdgeCity city={edges.west} edge="west" />
        <div className="stats-tile__compass-center">
          {home ? (
            <>
              <span className="stats-tile__edge-label">
                {t("stats.edges.home")}
              </span>
              <span className="stats-tile__edge-name">
                <CountryFlag countryId={home.country.id} />
                {home.getLocalizedName(currLanguage)}
              </span>
            </>
          ) : (
            <Compass aria-hidden="true" className="stats-tile__compass-mark" />
          )}
        </div>
        <EdgeCity city={edges.east} edge="east" />
        <EdgeCity city={edges.south} edge="south" />
      </div>
      <p className="stats-tile__note">
        {t("stats.edges.latitudeSpan", {
          degrees: formatMileage(edges.latitudeSpan, currLanguage, 0),
        })}
        <br />
        {t("stats.edges.longitudeSpan", {
          degrees: formatMileage(edges.longitudeSpan, currLanguage, 0),
        })}
      </p>
    </StatTile>
  );
}
