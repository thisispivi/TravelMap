import "./FlightTypesTile.scss";

import { SegmentedControl } from "@travelmap/ui/components/SegmentedControl/SegmentedControl";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { formatMileage } from "@travelmap/ui/i18n/format";
import { classNames } from "@travelmap/ui/lib/classNames";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m, useReducedMotionConfig } from "framer-motion";
import { ReactNode, useState } from "react";

import { Tooltip, TooltipBody } from "@/shared/components/Tooltip/Tooltip";
import { useTooltip } from "@/shared/hooks/useTooltip";

import {
  FlightMeasure,
  FlightReach,
  getDonutSegments,
} from "../../lib/flightTypes";
import { kilometresIn } from "../../lib/kilometres";
import { stats } from "../../lib/stats";
import { StatNumber } from "../StatNumber/StatNumber";
import { StatTile } from "../StatTile/StatTile";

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
  const [activeType, setActiveType] = useState<FlightReach | null>(null);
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
    <StatTile area="flightTypes" title={t("stats.flightTypes.title")}>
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
    </StatTile>
  );
}
