import "./DistanceTile.scss";

import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m } from "framer-motion";
import { ReactNode } from "react";

import { stats } from "../../lib/stats";
import { Planet } from "../Planet/Planet";
import { StatNumber } from "../StatNumber/StatNumber";
import { StatTile } from "../StatTile/StatTile";

/**
 * DistanceTile component
 * One tile of the statistics bento: the total distance, set against the Earth's circumference and the way to the Moon.
 * @component
 * @returns {ReactNode} The tile
 */
export function DistanceTile(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const moonShare = Math.min(stats.toMoon, 1);

  return (
    <StatTile area="distance" title={t("stats.distance")}>
      <p className="stats-tile__distance">
        <StatNumber locale={currLanguage} value={stats.km} />
        <span className="stats-tile__suffix">km</span>
      </p>
      <div className="stats-tile__journey">
        <Planet body="earth" />
        <span aria-hidden="true" className="stats-tile__journey-track">
          <m.span
            className="stats-tile__journey-fill"
            initial={{ scaleX: 0 }}
            style={{ width: `${moonShare * 100}%` }}
            transition={easeOut}
            viewport={{ once: true }}
            whileInView={{ scaleX: 1 }}
          />
        </span>
        <Planet body="moon" />
      </div>
      <div className="stats-tile__journey-captions">
        <p className="stats-tile__journey-caption">
          <span className="stats-tile__journey-value">
            <StatNumber
              decimals={1}
              locale={currLanguage}
              value={stats.aroundEarth}
            />
            ×
          </span>
          {t("stats.aroundEarth")}
        </p>
        <p className="stats-tile__journey-caption stats-tile__journey-caption--end">
          {stats.toMoon < 1 ? (
            <>
              <span className="stats-tile__journey-value">
                <StatNumber locale={currLanguage} value={stats.toMoon * 100} />%
              </span>
              {t("stats.wayToMoon")}
            </>
          ) : (
            <>
              <span className="stats-tile__journey-value">
                <StatNumber
                  decimals={2}
                  locale={currLanguage}
                  value={stats.toMoon}
                />
                ×
              </span>
              {t("stats.toMoon")}
            </>
          )}
        </p>
      </div>
    </StatTile>
  );
}
