import { ReactNode } from "react";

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
