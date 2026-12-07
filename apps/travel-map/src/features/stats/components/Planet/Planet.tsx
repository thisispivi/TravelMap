import "./Planet.scss";

import { easeOut } from "@travelmap/ui/lib/motion";
import { m } from "framer-motion";
import { ReactNode } from "react";

import EarthFlat from "@/assets/icons/EarthFlat.svg?react";
import MoonFlat from "@/assets/icons/MoonFlat.svg?react";

/**
 * Properties accepted by the Planet component.
 * @property {"earth" | "moon"} body - Which picture to draw
 */
interface PlanetProps {
  body: "earth" | "moon";
}

/**
 * Planet component
 * The Earth or the Moon, rolling into place as it scrolls into view.
 * @component
 * @param {PlanetProps} props - The planet props
 * @param {"earth" | "moon"} props.body - Which picture to draw
 * @returns {ReactNode} The planet
 */
export function Planet({ body }: PlanetProps): ReactNode {
  const Picture = body === "earth" ? EarthFlat : MoonFlat;
  return (
    <m.span
      className="stats-tile__planet"
      initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
      transition={easeOut}
      viewport={{ once: true }}
      whileInView={{ opacity: 1, rotate: 0, scale: 1 }}
    >
      <Picture aria-hidden="true" className="stats-tile__planet-image" />
    </m.span>
  );
}
