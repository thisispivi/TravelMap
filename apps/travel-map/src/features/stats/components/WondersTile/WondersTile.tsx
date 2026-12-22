import "./WondersTile.scss";

import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { classNames } from "@travelmap/ui/lib/classNames";
import { Check } from "lucide-react";
import { ReactNode } from "react";

import { stats } from "../../lib/stats";
import { WonderVisit } from "../../lib/wonders";
import { StatTile } from "../StatTile/StatTile";

/**
 * Properties accepted by the WonderToken component.
 * @property {WonderVisit} wonder - The wonder and the trips that saw it
 */
interface WonderTokenProps {
  wonder: WonderVisit;
}

/**
 * WonderToken component
 * A wonder as its flag in a disc with its name below. A seen one is coloured
 * and ticked, with the trips that saw it in its tooltip; an unseen one is muted.
 * @component
 * @param {WonderTokenProps} props - The token props
 * @param {WonderVisit} props.wonder - The wonder and the trips that saw it
 * @returns {ReactNode} The token
 */
function WonderToken({ wonder }: WonderTokenProps): ReactNode {
  const { t, currLanguage } = useLanguage(["home", "common"]);
  const isSeen = wonder.trips.length > 0;

  return (
    <li
      className={classNames(
        "stats-tile__wonder",
        isSeen && "stats-tile__wonder--seen",
      )}
      title={
        wonder.trips
          .map((trip) => trip.getLocalizedTitle(currLanguage))
          .join(", ") || undefined
      }
    >
      <span className="stats-tile__wonder-disc">
        <CountryFlag countryId={wonder.countryId} />
        {isSeen ? (
          <Check
            aria-label={t("stats.wonders.seen")}
            className="stats-tile__wonder-check"
            role="img"
          />
        ) : null}
      </span>
      <span className="stats-tile__wonder-name">
        {t(`common:wonders.${wonder.id}`)}
      </span>
    </li>
  );
}

/**
 * WondersTile component
 * One tile of the statistics bento: a dot per New7Wonders, filled for each one
 * seen, the wonders as tokens, then the Great Pyramid of Giza on its own as the
 * surviving ancient wonder. A wonder counts only when a stay was tagged with it,
 * never for being in the same city, so every entry is listed whether or not any
 * trip saw it.
 * @component
 * @returns {ReactNode} The tile
 */
export function WondersTile(): ReactNode {
  const { t } = useLanguage(["home"]);
  const modern = stats.wonders.filter(({ isAncient }) => !isAncient);
  const ancient = stats.wonders.filter(({ isAncient }) => isAncient);
  const seen = modern.filter(({ trips }) => trips.length > 0).length;

  return (
    <StatTile area="wonders" title={t("stats.wonders.title")}>
      <div
        aria-label={t("stats.wonders.count", {
          count: seen,
          total: modern.length,
        })}
        className="stats-tile__wonders-dots"
        role="img"
      >
        {modern.map(({ id }, index) => (
          <span
            className={classNames(
              "stats-tile__wonders-dot",
              index < seen && "stats-tile__wonders-dot--filled",
            )}
            key={id}
          />
        ))}
      </div>
      <ul className="stats-tile__wonders">
        {modern.map((wonder) => (
          <WonderToken key={wonder.id} wonder={wonder} />
        ))}
      </ul>
      <h3 className="stats-tile__wonders-heading">
        {t("stats.wonders.ancient")}
      </h3>
      <ul className="stats-tile__wonders stats-tile__wonders--ancient">
        {ancient.map((wonder) => (
          <WonderToken key={wonder.id} wonder={wonder} />
        ))}
      </ul>
    </StatTile>
  );
}
