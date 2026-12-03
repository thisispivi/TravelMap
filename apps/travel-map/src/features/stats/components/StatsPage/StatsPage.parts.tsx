import { City } from "@travelmap/core";
import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { formatMileage } from "@travelmap/ui/i18n/format";
import { classNames } from "@travelmap/ui/lib/classNames";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";
import { Link } from "react-router";

import EarthFlat from "@/assets/icons/EarthFlat.svg?react";
import MoonFlat from "@/assets/icons/MoonFlat.svg?react";
import { Tooltip, TooltipBody } from "@/shared/components/Tooltip/Tooltip";
import { useTooltip } from "@/shared/hooks/useTooltip";

/** Which tile of the bento a card is, which decides how many columns it spans. */
type TileArea =
  | "continents"
  | "countries"
  | "currencies"
  | "days"
  | "clock"
  | "distance"
  | "edges"
  | "flightTypes"
  | "hemispheres"
  | "lines"
  | "modes"
  | "records"
  | "operators"
  | "topPlaces"
  | "topTrips"
  | "trips"
  | "wonders"
  | "world";

/** A figure's place in the bento: a headline number or a habit. */
type FigureArea = "f1" | "f2" | "f3" | "f4" | "f5" | "f6" | "h1" | "h2" | "h3";

/**
 * Properties accepted by the StatNumber component.
 * @property {number} value - The number to display
 * @property {string} locale - The locale to group digits for
 * @property {number} [decimals] - Digits after the decimal separator
 */
interface StatNumberProps {
  value: number;
  locale: string;
  decimals?: number;
}

/**
 * StatNumber component
 * Prints the final value immediately, so reading a statistic never waits for
 * a counter animation or schedules per-frame text layout.
 * @component
 * @param {StatNumberProps} props - The number props
 * @param {number} props.value - The number to display
 * @param {string} props.locale - The locale to group digits for
 * @param {number} [props.decimals=0] - Digits after the decimal separator
 * @returns {ReactNode} The number
 */
export function StatNumber({
  value,
  locale,
  decimals = 0,
}: StatNumberProps): ReactNode {
  return (
    <span>
      {value.toLocaleString(locale, {
        maximumFractionDigits: decimals,
        minimumFractionDigits: decimals,
      })}
    </span>
  );
}

/**
 * Properties accepted by the Figure component.
 * @property {LucideIcon} icon - The figure's icon
 * @property {string} label - What the number counts
 * @property {number} value - The number
 * @property {string} [suffix] - Printed after it, such as `/ 195` or `days`
 * @property {FigureArea} area - Where in the bento the figure sits
 * @property {boolean} [isInline] - Whether the value sits beside the label, for a short tile
 */
interface FigureProps {
  area: FigureArea;
  isInline?: boolean;
  icon: LucideIcon;
  label: string;
  value: number;
  suffix?: string;
}

/**
 * Figure component
 * One number as a small tile of the bento: icon and label, with the value
 * counting up beneath them.
 * @component
 * @param {FigureProps} props - The figure props
 * @param {FigureArea} props.area - Where in the bento the figure sits
 * @param {boolean} [props.isInline=false] - Whether the value sits beside the label
 * @param {LucideIcon} props.icon - The figure's icon
 * @param {string} props.label - What the number counts
 * @param {number} props.value - The number
 * @param {string} [props.suffix] - Printed after it
 * @returns {ReactNode} The figure tile
 */
export function Figure({
  area,
  isInline = false,
  icon: Icon,
  label,
  value,
  suffix,
}: FigureProps): ReactNode {
  const { currLanguage } = useLanguage(["home"]);
  return (
    <m.section
      className={classNames(
        "stats-tile",
        "stats-tile--figure",
        `stats-tile--${area}`,
        isInline && "stats-tile--inline",
      )}
      initial={{ opacity: 0, y: 12 }}
      transition={easeOut}
      viewport={{ once: true }}
      whileInView={{ opacity: 1, y: 0 }}
    >
      <p className="stats-tile__label">
        <span className="stats-tile__icon">
          <Icon aria-hidden="true" />
        </span>
        {label}
      </p>
      <p className="stats-tile__value">
        <StatNumber locale={currLanguage} value={value} />
        {suffix ? <span className="stats-tile__suffix">{suffix}</span> : null}
      </p>
    </m.section>
  );
}

/**
 * Properties accepted by the Card component.
 * @property {TileArea} area - Which tile it is
 * @property {string} title - The card's heading
 * @property {ReactNode} children - Its content
 */
interface CardProps {
  area: TileArea;
  title: string;
  children: ReactNode;
}

/**
 * Card component
 * One chart or list as a tile of the bento, rising into place as it scrolls
 * into view.
 * @component
 * @param {CardProps} props - The card props
 * @param {TileArea} props.area - Which tile it is
 * @param {string} props.title - The card's heading
 * @param {ReactNode} props.children - Its content
 * @returns {ReactNode} The card tile
 */
export function Card({ area, title, children }: CardProps): ReactNode {
  return (
    <m.section
      className={classNames("stats-tile", `stats-tile--${area}`)}
      initial={{ opacity: 0, y: 16 }}
      transition={easeOut}
      viewport={{ margin: "-5% 0px", once: true }}
      whileInView={{ opacity: 1, y: 0 }}
    >
      <h2 className="stats-tile__title">{title}</h2>
      {children}
    </m.section>
  );
}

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

/**
 * Properties accepted by the Record component.
 * @property {ReactNode} icon - The record's icon
 * @property {string} label - What the record is
 * @property {string} value - The record itself
 * @property {ReactNode} [detail] - Who holds it
 * @property {string} [runnerUp] - The next best, as a line under it
 * @property {string} [to] - The trip page it links to
 * @property {() => void} [onPress] - Shows its place on the map
 */
interface RecordProps {
  icon: ReactNode;
  label: string;
  value: string;
  detail?: ReactNode;
  runnerUp?: string;
  to?: string;
  onPress?: () => void;
}

/**
 * Record component
 * One superlative, such as the longest flight, as a row of the records tile,
 * leading to the trip or the place that holds it.
 * @component
 * @param {RecordProps} props - The record props
 * @param {ReactNode} props.icon - The record's icon
 * @param {string} props.label - What the record is
 * @param {string} props.value - The record itself
 * @param {ReactNode} [props.detail] - Who holds it
 * @param {string} [props.runnerUp] - The next best
 * @param {string} [props.to] - The trip page it links to
 * @param {() => void} [props.onPress] - Shows its place on the map
 * @returns {ReactNode} The record row
 */
export function Record({
  icon,
  label,
  value,
  detail,
  runnerUp,
  to,
  onPress,
}: RecordProps): ReactNode {
  const content = (
    <>
      <span className="stats-tile__record-icon">{icon}</span>
      <span className="stats-tile__record-body">
        <span className="stats-tile__record-label">{label}</span>
        <span className="stats-tile__record-value">{value}</span>
        {detail ? (
          <span className="stats-tile__record-detail">{detail}</span>
        ) : null}
        {runnerUp ? (
          <span className="stats-tile__record-runner-up">{runnerUp}</span>
        ) : null}
      </span>
    </>
  );

  return (
    <li className="stats-tile__record">
      {to ? (
        <Link
          className="stats-tile__record-row stats-tile__record-row--link"
          to={to}
        >
          {content}
        </Link>
      ) : onPress ? (
        <button
          className="stats-tile__record-row stats-tile__record-row--link"
          onClick={onPress}
          type="button"
        >
          {content}
        </button>
      ) : (
        <span className="stats-tile__record-row">{content}</span>
      )}
    </li>
  );
}

/**
 * One column of a yearly chart.
 * @property {number} year - The year
 * @property {number} value - Its total
 */
interface YearValue {
  year: number;
  value: number;
}

/**
 * Properties accepted by the YearChart component.
 * @property {YearValue[]} years - Every year, oldest first
 * @property {(count: number) => string} unit - Writes a value with its unit, such as `12 days`
 */
interface YearChartProps {
  years: YearValue[];
  unit: (count: number) => string;
}

/**
 * YearChart component
 * A column per year, drawn with flexbox rather than a chart library, growing
 * from the baseline the first time it scrolls into view. A year with nothing
 * in it keeps its label but draws no bar. Hovering or tapping a year tells
 * its value in full and its share of every year together.
 * @component
 * @param {YearChartProps} props - The chart props
 * @param {YearValue[]} props.years - Every year, oldest first
 * @param {(count: number) => string} props.unit - Writes a value with its unit
 * @returns {ReactNode} The chart
 */
export function YearChart({ years, unit }: YearChartProps): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const { tip, triggerProps } = useTooltip();
  const max = Math.max(...years.map(({ value }) => value), 1);
  const total = years.reduce((sum, { value }) => sum + value, 0) || 1;

  /*
   * The list, not each bar, watches for the viewport: a bar that starts at
   * zero height has no area to intersect it.
   */
  return (
    <>
      <m.ol
        className="stats-tile__years"
        initial="hidden"
        viewport={{ once: true }}
        whileInView="visible"
      >
        {years.map(({ year, value }) => (
          <li
            className="stats-tile__year"
            key={year}
            {...triggerProps(
              String(year),
              <TooltipBody
                lines={[
                  unit(value),
                  t("stats.tooltip.share", {
                    share: Math.round((value / total) * 100).toLocaleString(
                      currLanguage,
                    ),
                  }),
                ]}
                title={year}
              />,
            )}
          >
            <span className="stats-tile__year-track">
              {/* The count above takes 1rem of the track; the bar scales in the rest. */}
              {value > 0 ? (
                <m.span
                  className="stats-tile__year-value"
                  transition={easeOut}
                  variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
                >
                  {value}
                </m.span>
              ) : null}
              {value > 0 ? (
                <m.span
                  className="stats-tile__year-bar"
                  style={{ height: `calc((100% - 1rem) * ${value / max})` }}
                  transition={easeOut}
                  variants={{ hidden: { scaleY: 0 }, visible: { scaleY: 1 } }}
                />
              ) : null}
            </span>
            <span className="stats-tile__year-label">
              ’{String(year).slice(2)}
            </span>
          </li>
        ))}
      </m.ol>
      <Tooltip tip={tip} />
    </>
  );
}

/**
 * Properties accepted by the Planet component.
 * @property {"earth" | "moon"} body - Which picture to draw
 */
interface PlanetProps {
  body: "earth" | "moon";
}

/**
 * Planet component
 * The Earth or the Moon, rolling into place as it scrolls into view.
 * @component
 * @param {PlanetProps} props - The planet props
 * @param {"earth" | "moon"} props.body - Which picture to draw
 * @returns {ReactNode} The planet
 */
export function Planet({ body }: PlanetProps): ReactNode {
  const Picture = body === "earth" ? EarthFlat : MoonFlat;
  return (
    <m.span
      className="stats-tile__planet"
      initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
      transition={easeOut}
      viewport={{ once: true }}
      whileInView={{ opacity: 1, rotate: 0, scale: 1 }}
    >
      <Picture aria-hidden="true" className="stats-tile__planet-image" />
    </m.span>
  );
}

/**
 * Prints a distance in kilometres.
 * @param {number} km - The distance
 * @param {string} locale - The active locale
 * @returns {string} Such as `9,853 km`
 */
export function kilometresIn(km: number, locale: string): string {
  return `${formatMileage(km, locale, 0)} km`;
}
