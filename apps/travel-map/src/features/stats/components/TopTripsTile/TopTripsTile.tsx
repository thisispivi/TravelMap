import "./TopTripsTile.scss";

import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { SegmentedControl } from "@travelmap/ui/components/SegmentedControl/SegmentedControl";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode, useState } from "react";
import { Link } from "react-router";

import { TripMeasure } from "../../lib/rankings";
import { stats } from "../../lib/stats";
import { StatBars } from "../StatBars/StatBars";
import { StatTile } from "../StatTile/StatTile";

/**
 * TopTripsTile component
 * One tile of the statistics bento: the biggest trips as a bar chart, by how
 * long they lasted or how many places they saw. Each bar's name opens its trip.
 * @component
 * @returns {ReactNode} The tile
 */
export function TopTripsTile(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const [measure, setMeasure] = useState<TripMeasure>("days");

  return (
    <StatTile area="topTrips" title={t("stats.topTrips.title")}>
      <SegmentedControl
        id="top-trips"
        label={t("stats.topTrips.title")}
        onChange={setMeasure}
        options={(["days", "cities"] as const).map((value) => ({
          label: t(`stats.topTrips.${value}`),
          value,
        }))}
        value={measure}
      />
      <StatBars
        bars={stats.tripRankings[measure].map(({ trip, value }) => ({
          color: "var(--c-blue)",
          display:
            measure === "days"
              ? `${value} ${t("stats.daysUnit", { count: value })}`
              : t("common:cityCount", { count: value }),
          key: trip.id,
          label: (
            <Link
              className="stats-tile__bar-link"
              to={`/trip/${encodeURIComponent(trip.id)}`}
            >
              {trip.getLocalizedTitle(currLanguage)}
              <span className="stats-tile__trip-flags">
                {trip.getCountriesVisited().map((country) => (
                  <CountryFlag countryId={country.id} key={country.id} />
                ))}
              </span>
            </Link>
          ),
          value,
        }))}
        key={measure}
      />
    </StatTile>
  );
}
