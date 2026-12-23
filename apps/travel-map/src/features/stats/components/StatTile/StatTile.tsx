import { classNames } from "@travelmap/ui/lib/classNames";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m } from "framer-motion";
import { ReactNode } from "react";

/** Which tile of the bento a card is, which decides how many columns it spans. */
type TileArea =
  | "ancientWonders"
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
  | "modernWonders"
  | "modes"
  | "records"
  | "companies"
  | "topPlaces"
  | "topTrips"
  | "trips"
  | "world";

/**
 * Properties accepted by the StatTile component.
 * @property {TileArea} area - Which tile it is
 * @property {string} title - The card's heading
 * @property {ReactNode} children - Its content
 */
interface StatTileProps {
  area: TileArea;
  title: string;
  children: ReactNode;
}

/**
 * StatTile component
 * One chart or list as a tile of the bento, rising into place as it scrolls
 * into view.
 * @component
 * @param {StatTileProps} props - The card props
 * @param {TileArea} props.area - Which tile it is
 * @param {string} props.title - The card's heading
 * @param {ReactNode} props.children - Its content
 * @returns {ReactNode} The card tile
 */
export function StatTile({ area, title, children }: StatTileProps): ReactNode {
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
