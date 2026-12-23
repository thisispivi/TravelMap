import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { SegmentedControl } from "@travelmap/ui/components/SegmentedControl/SegmentedControl";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode, useState } from "react";

import { useShowCity } from "../../hooks/useShowCity";
import { PlaceMeasure } from "../../lib/rankings";
import { stats } from "../../lib/stats";
import { StatBars } from "../StatBars/StatBars";
import { StatTile } from "../StatTile/StatTile";

/**
 * TopPlacesTile component
 * One tile of the statistics bento: the places slept in as a bar chart, by
 * nights, by returns, or by photos. A measure nothing scores on is not offered.
 * Each bar's name shows its place on the map.
 * @component
 * @returns {ReactNode} The tile, or nothing before the first night away
 */
export function TopPlacesTile(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const { showCity } = useShowCity();
  const options = (["nights", "visits", "photos"] as const).filter(
    (value) => stats.placeRankings[value].length > 0,
  );
  const [chosen, setChosen] = useState<PlaceMeasure | null>(null);
  const measure = chosen ?? options[0];
  if (!measure) return null;

  /**
   * Prints a place's score in the chosen measure.
   * @param {number} count - The score
   * @returns {string} The score in words
   */
  const scoreOf = (count: number): string => {
    switch (measure) {
      case "nights":
        return t("common:stay.nightsCount", { count });
      case "photos":
        return t("stats.photoCount", { count });
      case "visits":
        return t("stats.visitCount", { count });
    }
  };

  return (
    <StatTile area="topPlaces" title={t("stats.topPlaces.title")}>
      <SegmentedControl
        id="top-places"
        label={t("stats.topPlaces.title")}
        onChange={setChosen}
        options={options.map((value) => ({
          label: t(`stats.topPlaces.${value}`),
          value,
        }))}
        value={measure}
      />
      <StatBars
        bars={stats.placeRankings[measure].map(({ city, value }) => ({
          color: "var(--c-green)",
          display: scoreOf(value),
          key: city.id,
          label: (
            <button
              className="stats-tile__bar-link"
              onClick={() => showCity(city)}
              type="button"
            >
              <CountryFlag countryId={city.country.id} />
              {city.getLocalizedName(currLanguage)}
            </button>
          ),
          value,
        }))}
        key={measure}
      />
    </StatTile>
  );
}
