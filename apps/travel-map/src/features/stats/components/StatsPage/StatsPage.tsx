import "./StatsPage.scss";

import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { EmptyState } from "@travelmap/ui/components/EmptyState/EmptyState";
import { PanelFrame } from "@travelmap/ui/components/PanelFrame/PanelFrame";
import { TransportModeIcon } from "@travelmap/ui/components/TransportModeIcon/TransportModeIcon";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { formatDuration } from "@travelmap/ui/i18n/format";
import { MODE_COLORS } from "@travelmap/ui/lib/modeColors";
import {
  BedDouble,
  Building2,
  CalendarDays,
  Camera,
  Earth,
  Globe,
  Milestone,
  Route,
  Sunrise,
} from "lucide-react";
import { ReactNode } from "react";

import { getCurrencyDisplay } from "../../lib/countries";
import { kilometresIn } from "../../lib/kilometres";
import { stats } from "../../lib/stats";
import { ClockTile } from "../ClockTile/ClockTile";
import { CompaniesTile } from "../CompaniesTile/CompaniesTile";
import { ContinentsTile } from "../ContinentsTile/ContinentsTile";
import { DistanceTile } from "../DistanceTile/DistanceTile";
import { EdgesTile } from "../EdgesTile/EdgesTile";
import { Figure } from "../Figure/Figure";
import { FlightTypesTile } from "../FlightTypesTile/FlightTypesTile";
import { HemispheresTile } from "../HemispheresTile/HemispheresTile";
import { LinesTile } from "../LinesTile/LinesTile";
import { RecordsTile } from "../RecordsTile/RecordsTile";
import { StatBars } from "../StatBars/StatBars";
import { StatTile } from "../StatTile/StatTile";
import { TopPlacesTile } from "../TopPlacesTile/TopPlacesTile";
import { TopTripsTile } from "../TopTripsTile/TopTripsTile";
import { WondersTile } from "../WondersTile/WondersTile";
import { WorldTile } from "../WorldTile/WorldTile";
import { YearChart } from "../YearChart/YearChart";

/**
 * StatsPage component
 * The record in numbers as one bento grid: every figure and chart is a tile
 * on the same columns, so their edges line up, laid out unevenly on purpose —
 * the headline numbers beside the map, the distance set against the Earth and
 * the Moon, the habits stacked beside the years — and rearranged for the room
 * the page actually has.
 * @component
 * @returns {ReactNode} The statistics page
 */
export function StatsPage(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);

  if (stats.trips === 0)
    return (
      <PanelFrame>
        <div className="stats-page">
          <EmptyState message={t("stats.empty")} />
        </div>
      </PanelFrame>
    );

  return (
    <PanelFrame>
      <div className="stats-page">
        <div className="stats-page__bento">
          <Figure
            area="f1"
            icon={Globe}
            label={t("stats.countries")}
            suffix={`/ ${stats.totalCountries}`}
            value={stats.countries}
          />
          <Figure
            area="f2"
            icon={Building2}
            label={t("stats.cities")}
            value={stats.cities}
          />
          <Figure
            area="f3"
            icon={Route}
            label={t("stats.trips")}
            value={stats.trips}
          />
          <Figure
            area="f4"
            icon={BedDouble}
            label={t("stats.nights")}
            value={stats.nights}
          />
          <Figure
            area="f5"
            icon={Milestone}
            label={t("stats.km")}
            value={stats.km}
          />
          <Figure
            area="f6"
            icon={Earth}
            label={t("stats.continents")}
            suffix={`/ ${stats.totalContinents}`}
            value={stats.visitedContinents}
          />
          <Figure
            area="h1"
            icon={CalendarDays}
            isInline
            label={t("stats.avgTrip")}
            suffix={t("stats.daysUnit", { count: stats.avgTripDays })}
            value={stats.avgTripDays}
          />
          <Figure
            area="h2"
            icon={Sunrise}
            isInline
            label={t("stats.yearsTraveling")}
            value={stats.yearsTraveling}
          />
          <Figure
            area="h3"
            icon={Camera}
            isInline
            label={t("stats.photos")}
            value={stats.photos}
          />

          <StatTile area="currencies" title={t("stats.currencies")}>
            <ul className="stats-tile__chips">
              {stats.currencies.map((country) => {
                const currency = getCurrencyDisplay(country, currLanguage);
                return (
                  <li className="stats-tile__chip" key={currency.code}>
                    <CountryFlag countryId={currency.countryId} />
                    <span className="stats-tile__chip-symbol">
                      {currency.symbol}
                    </span>
                    {currency.name}
                  </li>
                );
              })}
            </ul>
          </StatTile>

          <ContinentsTile />

          <DistanceTile />

          <WorldTile />

          <StatTile area="countries" title={t("stats.byCountry")}>
            <StatBars
              bars={stats.countriesByCities
                .slice(0, 8)
                .map(({ country, cities }) => ({
                  display: String(cities),
                  key: country.id,
                  label: (
                    <>
                      <CountryFlag countryId={country.id} />
                      {country.getLocalizedName(currLanguage)}
                    </>
                  ),
                  value: cities,
                }))}
            />
          </StatTile>

          <StatTile area="modes" title={t("stats.modes")}>
            <StatBars
              bars={stats.modes.map(({ mode, count, km, minutes }) => ({
                color: MODE_COLORS[mode],
                display: `${kilometresIn(km, currLanguage)} · ${formatDuration(minutes)}`,
                key: mode,
                label: (
                  <>
                    <TransportModeIcon mode={mode} />
                    {t(`trip.mode.${mode}`, { count })}
                  </>
                ),
                value: count,
              }))}
            />
          </StatTile>

          {stats.flightTypes.count > 0 ? <FlightTypesTile /> : null}

          <TopTripsTile />

          <TopPlacesTile />

          <RecordsTile />

          <ClockTile />

          <EdgesTile />

          <HemispheresTile />

          <LinesTile />

          <WondersTile isAncient={false} />

          <WondersTile isAncient />

          <StatTile area="days" title={t("stats.daysPerYear")}>
            <YearChart
              unit={(count) => t("stats.tooltip.days", { count })}
              years={stats.perYear.map(({ year, days }) => ({
                value: days,
                year,
              }))}
            />
          </StatTile>

          <StatTile area="trips" title={t("stats.tripsPerYear")}>
            <YearChart
              unit={(count) => t("stats.tooltip.trips", { count })}
              years={stats.perYear.map(({ year, trips }) => ({
                value: trips,
                year,
              }))}
            />
          </StatTile>

          {stats.companies.length > 0 ? <CompaniesTile /> : null}
        </div>
      </div>
    </PanelFrame>
  );
}
