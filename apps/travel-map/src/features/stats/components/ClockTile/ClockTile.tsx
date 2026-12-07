import "./ClockTile.scss";

import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m } from "framer-motion";
import { Moon, Sunrise } from "lucide-react";
import { ReactNode } from "react";

import { Tooltip, TooltipBody } from "@/shared/components/Tooltip/Tooltip";
import { useTooltip } from "@/shared/hooks/useTooltip";

import { stats } from "../../lib/stats";
import { PlaceNames } from "../PlaceNames/PlaceNames";
import { Record } from "../Record/Record";
import { StatTile } from "../StatTile/StatTile";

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
    <StatTile area="clock" title={t("stats.clock.title")}>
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
    </StatTile>
  );
}
