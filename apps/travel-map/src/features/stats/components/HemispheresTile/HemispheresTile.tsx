import "./HemispheresTile.scss";

import { City } from "@travelmap/core";
import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { Popover } from "@travelmap/ui/components/Popover/Popover";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { classNames } from "@travelmap/ui/lib/classNames";
import { ReactNode, useRef, useState } from "react";

import { stats } from "../../lib/stats";
import { PlaceNames } from "../PlaceNames/PlaceNames";
import { StatTile } from "../StatTile/StatTile";

/**
 * Properties accepted by the QuadrantCities component.
 * @property {string} label - The quarter's name
 * @property {City[]} cities - Every city slept in there, at least one
 */
interface QuadrantCitiesProps {
  label: string;
  cities: City[];
}

/**
 * QuadrantCities component
 * A quarter's first two cities, and for the rest a "+N more" that opens a
 * frosted list of every city slept in that quarter.
 * @component
 * @param {QuadrantCitiesProps} props - The cities props
 * @param {string} props.label - The quarter's name
 * @param {City[]} props.cities - Every city slept in there
 * @returns {ReactNode} The cities
 */
function QuadrantCities({ label, cities }: QuadrantCitiesProps): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <span className="stats-tile__quadrant-cities">
      <PlaceNames cities={cities.slice(0, 2)} />
      {cities.length > 2 ? (
        <>
          {" "}
          <button
            aria-expanded={anchor !== null}
            aria-haspopup="dialog"
            className="stats-tile__more"
            onClick={(event) =>
              setAnchor(
                anchor ? null : event.currentTarget.getBoundingClientRect(),
              )
            }
            ref={triggerRef}
            type="button"
          >
            {t("stats.hemispheres.more", { count: cities.length - 2 })}
          </button>
          <Popover
            anchor={anchor}
            label={t("stats.hemispheres.citiesIn", { quarter: label })}
            onClose={() => setAnchor(null)}
            placement="below"
            triggerRef={triggerRef}
          >
            <ul className="stats-tile__city-list">
              {cities.map((city) => (
                <li className="stats-tile__city-item" key={city.id}>
                  <CountryFlag countryId={city.country.id} />
                  {city.getLocalizedName(currLanguage)}
                </li>
              ))}
            </ul>
          </Popover>
        </>
      ) : null}
    </span>
  );
}

/**
 * HemispheresTile component
 * One tile of the statistics bento: the four quarters of the globe, each with a
 * couple of the cities slept in there and the rest a press away, or muted until
 * one is.
 * @component
 * @returns {ReactNode} The tile
 */
export function HemispheresTile(): ReactNode {
  const { t } = useLanguage(["home"]);
  const { halves, quadrants } = stats.hemispheres;

  return (
    <StatTile area="hemispheres" title={t("stats.hemispheres.title")}>
      <ul className="stats-tile__quadrants">
        {quadrants.map(({ id, cities }) => (
          <li
            className={classNames(
              "stats-tile__quadrant",
              cities.length === 0 && "stats-tile__quadrant--empty",
            )}
            key={id}
          >
            <span className="stats-tile__edge-label">
              {t(`stats.hemispheres.${id}`)}
            </span>
            {cities.length > 0 ? (
              <QuadrantCities
                cities={cities}
                label={t(`stats.hemispheres.${id}`)}
              />
            ) : (
              <span className="stats-tile__quadrant-cities">
                {t("stats.hemispheres.notYet")}
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="stats-tile__note">
        {t("stats.hemispheres.halves", halves)}
      </p>
    </StatTile>
  );
}
