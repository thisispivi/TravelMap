import "./WondersTile.scss";

import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { classNames } from "@travelmap/ui/lib/classNames";
import { Check } from "lucide-react";
import { ReactNode } from "react";

import { stats } from "../../lib/stats";
import { WonderVisit } from "../../lib/wonders";
import { StatNumber } from "../StatNumber/StatNumber";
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
 * A wonder as a drawing of its landmark with its name below and the flag of its
 * country in the corner. A seen one is
 * coloured and ticked, with the trips that saw it in its tooltip; an unseen one
 * is muted.
 * @component
 * @param {WonderTokenProps} props - The token props
 * @param {WonderVisit} props.wonder - The wonder and the trips that saw it
 * @returns {ReactNode} The token
 */
function WonderToken({ wonder }: WonderTokenProps): ReactNode {
  const { t, currLanguage } = useLanguage(["home", "common"]);
  const isSeen = wonder.trips.length > 0;
  const drawing =
    wonder.id === "christTheRedeemer" || wonder.id === "machuPicchu"
      ? `/wonder-emblems/${wonder.id}.webp`
      : `/stamp-emblems/${wonder.countryId}.webp`;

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
      <CountryFlag
        className="stats-tile__wonder-flag"
        countryId={wonder.countryId}
      />
      <span
        aria-hidden="true"
        className="stats-tile__wonder-drawing"
        style={{ maskImage: `url(${drawing})` }}
      />
      <span className="stats-tile__wonder-name">
        {t(`common:wonders.${wonder.id}`)}
      </span>
      {isSeen ? (
        <Check
          aria-label={t("stats.wonders.seen")}
          className="stats-tile__wonder-check"
          role="img"
        />
      ) : null}
    </li>
  );
}

/**
 * Properties accepted by the WondersTile component.
 * @property {boolean} isAncient - Whether it lists the ancient wonders, of which only the Great Pyramid of Giza still stands, or the New7Wonders
 */
interface WondersTileProps {
  isAncient: boolean;
}

/**
 * WondersTile component
 * One tile of the statistics bento: how many modern or ancient wonders were
 * seen, as a number and a bar of one step per wonder, then each wonder with its
 * drawing. A wonder counts only when a stay was tagged with it, never for being
 * in the same city, so every entry is listed whether or not any trip saw it.
 * @component
 * @param {WondersTileProps} props - The tile props
 * @param {boolean} props.isAncient - Whether it lists the ancient wonders
 * @returns {ReactNode} The tile
 */
export function WondersTile({ isAncient }: WondersTileProps): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const wonders = stats.wonders.filter(
    (wonder) => wonder.isAncient === isAncient,
  );
  const seen = wonders.filter(({ trips }) => trips.length > 0).length;

  return (
    <StatTile
      area={isAncient ? "ancientWonders" : "modernWonders"}
      title={t(isAncient ? "stats.wonders.ancient" : "stats.wonders.modern")}
    >
      <div
        aria-label={t("stats.wonders.count", {
          count: seen,
          total: wonders.length,
        })}
        className="stats-tile__wonders-progress"
        role="img"
      >
        <span className="stats-tile__value stats-tile__wonders-count">
          <StatNumber locale={currLanguage} value={seen} />
          <span className="stats-tile__suffix">/ {wonders.length}</span>
        </span>
        <span className="stats-tile__wonders-steps">
          {wonders.map(({ id }, index) => (
            <span
              className={classNames(
                "stats-tile__wonders-step",
                index < seen && "stats-tile__wonders-step--filled",
              )}
              key={id}
            />
          ))}
        </span>
      </div>
      <ul className="stats-tile__wonders">
        {wonders.map((wonder) => (
          <WonderToken key={wonder.id} wonder={wonder} />
        ))}
      </ul>
    </StatTile>
  );
}
