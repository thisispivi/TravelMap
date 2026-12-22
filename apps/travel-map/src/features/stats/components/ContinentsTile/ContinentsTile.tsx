import "./ContinentsTile.scss";

import { Continent } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { CSSProperties, ReactNode } from "react";

import ContinentsMap from "@/assets/icons/Continents.svg?react";

import { CONTINENT_COLORS } from "../../lib/continentColors";
import { stats } from "../../lib/stats";
import { StatBars } from "../StatBars/StatBars";
import { StatTile } from "../StatTile/StatTile";

/**
 * ContinentsTile component
 * One tile of the statistics bento: the map of continents with a bar per continent visited, coloured to match.
 * @component
 * @returns {ReactNode} The tile
 */
export function ContinentsTile(): ReactNode {
  const { t } = useLanguage(["home"]);
  /*
   * Each continent group in the map reads its fill from one of these custom
   * properties, which `CSSProperties` has no keys for — hence the cast.
   */
  const visited = new Set(stats.continents.map(({ continent }) => continent));
  const continentFills = Object.fromEntries(
    Object.values(Continent).map((continent) => [
      `--fill-${continent.toLowerCase()}`,
      visited.has(continent)
        ? CONTINENT_COLORS[continent]
        : "var(--c-card-sunken)",
    ]),
  ) as CSSProperties;

  return (
    <StatTile area="continents" title={t("stats.byContinent")}>
      <div className="stats-tile__continents">
        <ContinentsMap
          aria-hidden="true"
          className="stats-tile__continents-map"
          style={continentFills}
        />
        <StatBars
          bars={stats.continents.map(({ continent, countries, cities }) => ({
            color: CONTINENT_COLORS[continent],
            display: `${t("common:countryCount", { count: countries })} · ${t("common:cityCount", { count: cities })}`,
            key: continent,
            label: t(`continents.${continent}`),
            value: countries,
          }))}
        />
      </div>
    </StatTile>
  );
}
