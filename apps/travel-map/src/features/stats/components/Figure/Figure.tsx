import "./Figure.scss";

import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { classNames } from "@travelmap/ui/lib/classNames";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";

import { StatNumber } from "../StatNumber/StatNumber";

/** A figure's place in the bento: a headline number or a habit. */
type FigureArea = "f1" | "f2" | "f3" | "f4" | "f5" | "f6" | "h1" | "h2" | "h3";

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
