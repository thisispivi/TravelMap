import { TravelType } from "@travelmap/core/typings/Travel";
import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { TransportModeIcon } from "@travelmap/ui/components/TransportModeIcon/TransportModeIcon";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { formatDuration, formatMileage } from "@travelmap/ui/i18n/format";
import { classNames } from "@travelmap/ui/lib/classNames";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m, useReducedMotionConfig } from "framer-motion";
import {
  Check,
  Circle,
  Clock,
  Hourglass,
  Landmark,
  LucideIcon,
  MapPinned,
  Moon,
  Plane,
  Ship,
  Sunrise,
  TrainFront,
} from "lucide-react";
import { ReactNode, useState } from "react";
import { Link } from "react-router";

import { resolveCompany } from "@/data/companies";
import { SegmentedControl } from "@/shared/components/SegmentedControl/SegmentedControl";
import { Tooltip, TooltipBody } from "@/shared/components/Tooltip/Tooltip";
import { useTooltip } from "@/shared/hooks/useTooltip";

import { FlightMeasure, getDonutSegments } from "../../lib/flightTypes";
import { PlaceMeasure, TripMeasure } from "../../lib/rankings";
import { RecordHolder, RecordId, TravelRecord } from "../../lib/records";
import { stats } from "../../lib/stats";
import { OperatorGroup as OperatorGroupStat } from "../../lib/transport";
import { WonderVisit } from "../../lib/wonders";
import { StatBars } from "../StatBars/StatBars";
import {
  Card,
  kilometresIn,
  PlaceNames,
  Record,
  StatNumber,
} from "./StatsPage.parts";
import { useShowCity } from "./StatsPage.places";

/**
 * FlightTypesTile component
 * One tile of the statistics bento: the flights split into national,
 * international and intercontinental, as a donut sized by flights or by
 * kilometres beside a legend. A segment and its legend row highlight each other;
 * the rows are what a keyboard reaches, since the picture is one image to a
 * screen reader, which reads the same figures from a hidden table.
 * @component
 * @returns {ReactNode} The tile
 */
export function FlightTypesTile(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const isReduced = useReducedMotionConfig() ?? false;
  const [measure, setMeasure] = useState<FlightMeasure>("count");
  const [activeType, setActiveType] = useState<TravelType | null>(null);
  const { tip, triggerProps } = useTooltip();
  const { count, types } = stats.flightTypes;
  const segments = getDonutSegments(types.map((type) => type[measure]));
  const rows = types.map((stat, index) => ({
    ...stat,
    name: t(`stats.flightTypes.type.${stat.type}`),
    segment: segments[index],
    share: stats.flightTypes[measure]
      ? (stat[measure] / stats.flightTypes[measure]) * 100
      : 0,
  }));

  return (
    <Card area="flightTypes" title={t("stats.flightTypes.title")}>
      <SegmentedControl
        id="flight-types"
        label={t("stats.flightTypes.measure")}
        onChange={setMeasure}
        options={[
          { label: t("stats.flightTypes.byCount"), value: "count" },
          { label: t("stats.flightTypes.byKm"), value: "km" },
        ]}
        value={measure}
      />
      <div className="stats-tile__flight-types">
        <div className="stats-tile__donut">
          <svg
            aria-label={t("stats.flightTypes.summary", {
              count,
              types: rows
                .map(({ name, count: flights, share, km }) =>
                  t("stats.flightTypes.row", {
                    count: flights,
                    km: formatMileage(km, currLanguage, 0),
                    share: Math.round(share),
                    type: name,
                  }),
                )
                .join("; "),
            })}
            className="stats-tile__ring"
            role="img"
            viewBox="0 0 120 120"
          >
            {rows.map(({ type, segment, name, count: flights, share, km }) =>
              segment.length > 0 ? (
                <m.circle
                  key={type}
                  {...triggerProps(
                    type,
                    <TooltipBody
                      lines={[
                        t("stats.tooltip.flights", { count: flights }),
                        kilometresIn(km, currLanguage),
                        t("stats.tooltip.share", {
                          share: Math.round(share).toLocaleString(currLanguage),
                        }),
                      ]}
                      swatch={`var(--c-flight-${type})`}
                      title={name}
                    />,
                  )}
                  className={classNames(
                    "stats-tile__donut-segment",
                    `stats-tile--${type}`,
                    activeType !== null &&
                      activeType !== type &&
                      "stats-tile__donut-segment--muted",
                  )}
                  cx="60"
                  cy="60"
                  initial={{ pathLength: 0, pathOffset: 0 }}
                  onMouseEnter={() => setActiveType(type)}
                  onMouseLeave={() => setActiveType(null)}
                  r="52"
                  transition={isReduced ? { duration: 0 } : easeOut}
                  viewport={{ once: true }}
                  whileInView={{
                    pathLength: segment.length,
                    pathOffset: segment.offset,
                  }}
                />
              ) : null,
            )}
          </svg>
          <p className="stats-tile__donut-total">
            <span className="stats-tile__world-value">
              <StatNumber locale={currLanguage} value={count} />
            </span>
            <span className="stats-tile__world-label">
              {t("stats.flightTypes.flights", { count })}
            </span>
          </p>
        </div>
        <ul className="stats-tile__flight-legend">
          {rows.map(({ type, name, count: flights, share, km }) => (
            <li key={type}>
              <button
                className={classNames(
                  "stats-tile__flight-row",
                  `stats-tile--${type}`,
                  activeType === type && "stats-tile__flight-row--active",
                )}
                onBlur={() => setActiveType(null)}
                onFocus={() => setActiveType(type)}
                onMouseEnter={() => setActiveType(type)}
                onMouseLeave={() => setActiveType(null)}
                type="button"
              >
                <span aria-hidden="true" className="stats-tile__flight-dot" />
                <span className="stats-tile__flight-name">{name}</span>
                <span className="stats-tile__flight-count">
                  <StatNumber locale={currLanguage} value={flights} />
                </span>
                <span className="stats-tile__flight-detail">
                  <StatNumber locale={currLanguage} value={share} />%{" · "}
                  <StatNumber locale={currLanguage} value={km} /> km
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Tooltip tip={tip} />
      <table className="stats-tile__flight-table">
        <caption>{t("stats.flightTypes.title")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("stats.flightTypes.typeHeader")}</th>
            <th scope="col">{t("stats.flightTypes.byCount")}</th>
            <th scope="col">{t("stats.flightTypes.shareHeader")}</th>
            <th scope="col">{t("stats.flightTypes.byKm")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ type, name, count: flights, share, km }) => (
            <tr key={type}>
              <th scope="row">{name}</th>
              <td>{flights}</td>
              <td>{Math.round(share)}%</td>
              <td>{formatMileage(km, currLanguage, 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/**
 * Prints a time of day on the reader's clock.
 * @param {number} minute - Minutes since midnight
 * @param {string} locale - The active locale
 * @returns {string} Such as `05:45`
 */
function clockIn(minute: number, locale: string): string {
  return new Date(
    2000,
    0,
    1,
    Math.floor(minute / 60),
    minute % 60,
  ).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

/**
 * ClockTile component
 * One tile of the statistics bento: the hours of the day the journeys left and
 * arrived, departures rising from a shared baseline and arrivals hanging from
 * it, with the earliest start and the latest finish beneath. Every hour reads on
 * the clock of the city it happened in.
 * @component
 * @returns {ReactNode} The tile, or nothing when no ride recorded a time
 */
export function ClockTile(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const { tip, triggerProps } = useTooltip();
  const { arrivals, departures, earliest, latest } = stats.clock;
  if (!earliest && !latest) return null;

  const max = Math.max(...departures, ...arrivals, 1);
  const hours = departures.map((left, hour) => ({
    arrived: arrivals[hour],
    hour,
    label: clockIn(hour * 60, currLanguage),
    left,
  }));

  return (
    <Card area="clock" title={t("stats.clock.title")}>
      <p className="stats-tile__clock-legend">
        <span className="stats-tile__clock-key stats-tile__clock-key--departures">
          {t("stats.clock.departures")}
        </span>
        <span className="stats-tile__clock-key stats-tile__clock-key--arrivals">
          {t("stats.clock.arrivals")}
        </span>
      </p>
      {/* The chart, not each bar, watches for the viewport, as a bar at zero has no area. */}
      <m.div
        aria-label={hours
          .filter(({ arrived, left }) => arrived + left > 0)
          .map(({ arrived, label, left }) =>
            t("stats.clock.hour", {
              arrivals: arrived,
              departures: left,
              hour: label,
            }),
          )
          .join("; ")}
        className="stats-tile__clock"
        initial="hidden"
        role="img"
        viewport={{ once: true }}
        whileInView="visible"
      >
        {hours.map(({ arrived, hour, label, left }) => (
          <div
            className="stats-tile__clock-hour"
            key={hour}
            {...triggerProps(
              String(hour),
              <TooltipBody
                lines={[
                  t("stats.tooltip.departures", { count: left }),
                  t("stats.tooltip.arrivals", { count: arrived }),
                ]}
                title={`${label}–${clockIn(((hour + 1) % 24) * 60, currLanguage)}`}
              />,
            )}
          >
            <span className="stats-tile__clock-side stats-tile__clock-side--departures">
              <m.span
                className="stats-tile__clock-bar stats-tile__clock-bar--departures"
                style={{ height: `${(left / max) * 100}%` }}
                transition={easeOut}
                variants={{ hidden: { scaleY: 0 }, visible: { scaleY: 1 } }}
              />
            </span>
            <span className="stats-tile__clock-side stats-tile__clock-side--arrivals">
              <m.span
                className="stats-tile__clock-bar stats-tile__clock-bar--arrivals"
                style={{ height: `${(arrived / max) * 100}%` }}
                transition={easeOut}
                variants={{ hidden: { scaleY: 0 }, visible: { scaleY: 1 } }}
              />
            </span>
            {hour % 6 === 0 ? (
              <span aria-hidden="true" className="stats-tile__clock-tick">
                {label}
              </span>
            ) : null}
          </div>
        ))}
      </m.div>
      <Tooltip tip={tip} />
      <ul className="stats-tile__records stats-tile__records--pair">
        {earliest ? (
          <Record
            detail={
              <PlaceNames cities={[earliest.from, earliest.to]} isRoute />
            }
            icon={<Sunrise aria-hidden="true" />}
            label={t("stats.clock.earliest")}
            to={`/trip/${encodeURIComponent(earliest.trip.id)}`}
            value={clockIn(earliest.minute, currLanguage)}
          />
        ) : null}
        {latest ? (
          <Record
            detail={<PlaceNames cities={[latest.from, latest.to]} isRoute />}
            icon={<Moon aria-hidden="true" />}
            label={t("stats.clock.latest")}
            to={`/trip/${encodeURIComponent(latest.trip.id)}`}
            value={clockIn(latest.minute, currLanguage)}
          />
        ) : null}
      </ul>
    </Card>
  );
}

/**
 * Properties accepted by the OperatorGroup component.
 * @property {OperatorGroupStat} group - The kind of transport and its operators
 */
interface OperatorGroupProps {
  group: OperatorGroupStat;
}

/**
 * OperatorGroup component
 * One kind of operator under its own heading, each with its logo and how many
 * journeys it carried.
 * @component
 * @param {OperatorGroupProps} props - The group props
 * @param {OperatorGroupStat} props.group - The kind of transport and its operators
 * @returns {ReactNode} The group
 */
function OperatorGroup({ group }: OperatorGroupProps): ReactNode {
  const { t } = useLanguage(["home"]);
  const { companies, mode } = group;

  return (
    <section className="stats-tile__operator-group">
      <h3 className="stats-tile__operator-heading">
        <TransportModeIcon mode={mode} />
        {t(`stats.operatorGroup.${mode}`)}
      </h3>
      <ul className="stats-tile__operators">
        {companies.slice(0, 12).map(({ company, count }) => {
          const { name, logo } = resolveCompany(company);
          return (
            <li className="stats-tile__operator" key={company}>
              {logo ? (
                <img
                  alt=""
                  aria-hidden="true"
                  className="stats-tile__operator-logo"
                  src={logo}
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="stats-tile__operator-logo"
                />
              )}
              <span className="stats-tile__operator-name">{name}</span>
              <span className="stats-tile__operator-count">×{count}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * OperatorsTile component
 * One tile of the statistics bento: the companies used, kept apart by what they
 * run, since a flight and a crossing are not rivals for the same place.
 * @component
 * @returns {ReactNode} The tile
 */
export function OperatorsTile(): ReactNode {
  const { t } = useLanguage(["home"]);

  return (
    <Card area="operators" title={t("stats.operators")}>
      <div className="stats-tile__operator-groups">
        {stats.operators.map((group) => (
          <OperatorGroup group={group} key={group.mode} />
        ))}
      </div>
    </Card>
  );
}

const RECORD_ICONS: { [id in RecordId]: LucideIcon } = {
  biggestZoneJump: Clock,
  furthestCity: MapPinned,
  longestFerry: Ship,
  longestFlight: Plane,
  longestLayover: Hourglass,
  longestOverland: TrainFront,
};

/**
 * Properties accepted by the TravelRecordRow component.
 * @property {TravelRecord} record - The record
 */
interface TravelRecordRowProps {
  record: TravelRecord;
}

/**
 * TravelRecordRow component
 * A computed record in words: the figure, who holds it, the runner-up beneath,
 * leading to the holder's place or trip.
 * @component
 * @param {TravelRecordRowProps} props - The row props
 * @param {TravelRecord} props.record - The record
 * @returns {ReactNode} The record row
 */
function TravelRecordRow({ record }: TravelRecordRowProps): ReactNode {
  const { id, unit, best, runnerUp } = record;
  const { t, currLanguage } = useLanguage(["home"]);
  const { showCity } = useShowCity();
  const Icon = RECORD_ICONS[id];

  /**
   * Prints a record's figure in its own unit.
   * @param {number} value - The figure
   * @returns {string} The figure in words
   */
  const figure = (value: number): string =>
    unit === "km" ? kilometresIn(value, currLanguage) : formatDuration(value);

  /**
   * Names who holds a record: the ride or layover, else the place, else the trip.
   * @param {RecordHolder} holder - The holder
   * @returns {string} Its name
   */
  const subject = (holder: RecordHolder): string =>
    holder.route
      ? holder.route
          .map((stop) => stop.getLocalizedName(currLanguage))
          .join(" → ")
      : (holder.city?.getLocalizedName(currLanguage) ??
        holder.trip?.getLocalizedTitle(currLanguage) ??
        "");

  const { city, trip } = best;

  return (
    <Record
      detail={
        <PlaceNames
          cities={best.route ?? (best.city ? [best.city] : [])}
          isRoute={(best.route?.length ?? 0) > 1}
        />
      }
      icon={<Icon aria-hidden="true" />}
      label={t(`stats.${id}`)}
      onPress={city ? () => showCity(city) : undefined}
      runnerUp={
        runnerUp
          ? `${t("stats.runnerUp")} · ${subject(runnerUp)} · ${figure(runnerUp.value)}`
          : undefined
      }
      to={trip && !city ? `/trip/${encodeURIComponent(trip.id)}` : undefined}
      value={figure(best.value)}
    />
  );
}

/**
 * RecordsTile component
 * One tile of the statistics bento: the few superlatives a chart cannot say
 * better, each a single ride, wait or place. One the dataset cannot support is
 * left out.
 * @component
 * @returns {ReactNode} The tile
 */
export function RecordsTile(): ReactNode {
  const { t } = useLanguage(["home"]);

  return (
    <Card area="records" title={t("stats.records")}>
      <ul className="stats-tile__records">
        {stats.records.map((record) => (
          <TravelRecordRow key={record.id} record={record} />
        ))}
        <Record
          icon={<Clock aria-hidden="true" />}
          label={t("stats.timezones")}
          value={String(stats.timezones)}
        />
        {stats.unesco > 0 ? (
          <Record
            icon={<Landmark aria-hidden="true" />}
            label={t("stats.unesco")}
            value={String(stats.unesco)}
          />
        ) : null}
      </ul>
    </Card>
  );
}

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
    <Card area="topTrips" title={t("stats.topTrips.title")}>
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
              : t("stats.cityCount", { count: value }),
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
    </Card>
  );
}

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
    <Card area="topPlaces" title={t("stats.topPlaces.title")}>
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
    </Card>
  );
}

/**
 * Properties accepted by the WonderRow component.
 * @property {WonderVisit} wonder - The wonder and the trips that saw it
 */
interface WonderRowProps {
  wonder: WonderVisit;
}

/**
 * WonderRow component
 * One line of the wonders checklist: a tick or an empty circle, the wonder and
 * its flag, whether it was seen in words, and a link to every trip that saw it.
 * @component
 * @param {WonderRowProps} props - The row props
 * @param {WonderVisit} props.wonder - The wonder and the trips that saw it
 * @returns {ReactNode} The checklist row
 */
function WonderRow({ wonder }: WonderRowProps): ReactNode {
  const { t, currLanguage } = useLanguage(["home", "common"]);
  const isSeen = wonder.trips.length > 0;
  const Icon = isSeen ? Check : Circle;

  return (
    <li
      className={classNames(
        "stats-tile__wonder",
        isSeen && "stats-tile__wonder--seen",
      )}
    >
      <Icon aria-hidden="true" className="stats-tile__wonder-icon" />
      <span className="stats-tile__wonder-name">
        {t(`common:wonders.${wonder.id}`)}
        <CountryFlag countryId={wonder.countryId} />
      </span>
      <span className="stats-tile__wonder-status">
        {t(isSeen ? "stats.wonders.seen" : "stats.wonders.notSeen")}
      </span>
      {isSeen ? (
        <span className="stats-tile__wonder-trips">
          {wonder.trips.map((trip) => (
            <Link
              className="stats-tile__wonder-trip"
              key={trip.id}
              to={`/trip/${encodeURIComponent(trip.id)}`}
            >
              {trip.getLocalizedTitle(currLanguage)}
            </Link>
          ))}
        </span>
      ) : null}
    </li>
  );
}

/**
 * WondersTile component
 * One tile of the statistics bento: the New7Wonders ticked off out of seven,
 * then the Great Pyramid of Giza on its own as the surviving ancient wonder. A
 * wonder counts only when a stay was tagged with it, never for being in the
 * same city, so every entry is listed whether or not any trip saw it.
 * @component
 * @returns {ReactNode} The tile
 */
export function WondersTile(): ReactNode {
  const { t } = useLanguage(["home"]);
  const modern = stats.wonders.filter(({ isAncient }) => !isAncient);
  const ancient = stats.wonders.filter(({ isAncient }) => isAncient);

  return (
    <Card area="wonders" title={t("stats.wonders.title")}>
      <p className="stats-tile__wonders-count">
        {t("stats.wonders.count", {
          count: modern.filter(({ trips }) => trips.length > 0).length,
          total: modern.length,
        })}
      </p>
      <ul className="stats-tile__wonders">
        {modern.map((wonder) => (
          <WonderRow key={wonder.id} wonder={wonder} />
        ))}
      </ul>
      <h3 className="stats-tile__wonders-heading">
        {t("stats.wonders.ancient")}
      </h3>
      <ul className="stats-tile__wonders">
        {ancient.map((wonder) => (
          <WonderRow key={wonder.id} wonder={wonder} />
        ))}
      </ul>
    </Card>
  );
}
