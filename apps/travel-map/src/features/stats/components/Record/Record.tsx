import "./Record.scss";

import { ReactNode } from "react";
import { Link } from "react-router";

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
