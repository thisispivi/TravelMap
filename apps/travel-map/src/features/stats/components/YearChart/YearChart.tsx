import "./YearChart.scss";

import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m } from "framer-motion";
import { ReactNode } from "react";

import { Tooltip, TooltipBody } from "@/shared/components/Tooltip/Tooltip";
import { useTooltip } from "@/shared/hooks/useTooltip";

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
