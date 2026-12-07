import "./LinesTile.scss";

import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { classNames } from "@travelmap/ui/lib/classNames";
import { ReactNode } from "react";

import { stats } from "../../lib/stats";
import { StatTile } from "../StatTile/StatTile";

/**
 * LinesTile component
 * One tile of the statistics bento: the lines every globe has, how many times
 * the routes crossed each, and on which trips.
 * @component
 * @returns {ReactNode} The tile
 */
export function LinesTile(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);

  return (
    <StatTile area="lines" title={t("stats.lines.title")}>
      <ul className="stats-tile__lines">
        {stats.crossings.map(({ id, count, trips }) => (
          <li
            className={classNames(
              "stats-tile__line",
              count === 0 && "stats-tile__line--empty",
            )}
            key={id}
          >
            <span className="stats-tile__line-body">
              <span className="stats-tile__line-name">
                {t(`stats.lines.${id}`)}
              </span>
              <span className="stats-tile__line-trips">
                {trips[0]
                  ? trips[0].getLocalizedTitle(currLanguage)
                  : t("stats.lines.notYet")}
                {trips.length > 1
                  ? ` ${t("stats.lines.more", { count: trips.length - 1 })}`
                  : null}
              </span>
            </span>
            {count > 0 ? (
              <span className="stats-tile__line-count">×{count}</span>
            ) : null}
          </li>
        ))}
      </ul>
    </StatTile>
  );
}
