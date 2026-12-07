import "./WorldTile.scss";

import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m, useReducedMotionConfig } from "framer-motion";
import { ReactNode } from "react";

import { stats } from "../../lib/stats";
import { StatNumber } from "../StatNumber/StatNumber";
import { StatTile } from "../StatTile/StatTile";

/**
 * WorldTile component
 * One tile of the statistics bento: the share of the world's countries visited, as a ring that fills to it.
 * @component
 * @returns {ReactNode} The tile
 */
export function WorldTile(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const isReduced = useReducedMotionConfig() ?? false;

  return (
    <StatTile area="world" title={t("stats.world")}>
      <div className="stats-tile__world">
        <svg
          aria-hidden="true"
          className="stats-tile__ring"
          viewBox="0 0 120 120"
        >
          <circle className="stats-tile__ring-track" cx="60" cy="60" r="52" />
          <m.circle
            className="stats-tile__ring-fill"
            cx="60"
            cy="60"
            initial={{ pathLength: 0 }}
            r="52"
            transition={isReduced ? { duration: 0 } : easeOut}
            viewport={{ once: true }}
            whileInView={{ pathLength: stats.countryShare }}
          />
        </svg>
        <p className="stats-tile__world-share">
          <span className="stats-tile__world-value">
            <StatNumber
              decimals={1}
              locale={currLanguage}
              value={stats.countryShare * 100}
            />
            %
          </span>
          <span className="stats-tile__world-label">
            {t("stats.ofCountries", {
              count: stats.countries,
              total: stats.totalCountries,
            })}
          </span>
        </p>
      </div>
    </StatTile>
  );
}
