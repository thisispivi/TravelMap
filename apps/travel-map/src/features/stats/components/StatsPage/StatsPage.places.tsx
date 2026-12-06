import { City, Continent } from "@travelmap/core";
import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { Popover } from "@travelmap/ui/components/Popover/Popover";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { formatMileage } from "@travelmap/ui/i18n/format";
import { classNames } from "@travelmap/ui/lib/classNames";
import { easeOut } from "@travelmap/ui/lib/motion";
import { m, useReducedMotionConfig } from "framer-motion";
import { Compass } from "lucide-react";
import { CSSProperties, ReactNode, useRef, useState } from "react";
import { useNavigate } from "react-router";

import ContinentsMap from "@/assets/icons/Continents.svg?react";
import { useMapInteraction } from "@/shared/context/MapInteraction.context";
import { CONTINENT_COLORS } from "@/shared/lib/continentColors";
import { parameters } from "@/shared/lib/parameters";

import { stats } from "../../lib/stats";
import { StatBars } from "../StatBars/StatBars";
import { Card, PlaceNames, Planet, StatNumber } from "./StatsPage.parts";

/**
 * ContinentsTile component
 * One tile of the statistics bento: the map of continents with a bar per continent visited, coloured to match.
 * @component
 * @returns {ReactNode} The tile
 */
export function ContinentsTile(): ReactNode {
  const { t } = useLanguage(["home"]);
  /*
   * Each continent group in the map reads its fill from one of these custom
   * properties, which `CSSProperties` has no keys for — hence the cast.
   */
  const visited = new Set(stats.continents.map(({ continent }) => continent));
  const continentFills = Object.fromEntries(
    Object.values(Continent).map((continent) => [
      `--fill-${continent.toLowerCase()}`,
      visited.has(continent)
        ? CONTINENT_COLORS[continent]
        : "var(--c-card-sunken)",
    ]),
  ) as CSSProperties;

  return (
    <Card area="continents" title={t("stats.byContinent")}>
      <div className="stats-tile__continents">
        <ContinentsMap
          aria-hidden="true"
          className="stats-tile__continents-map"
          style={continentFills}
        />
        <StatBars
          bars={stats.continents.map(({ continent, countries, cities }) => ({
            color: CONTINENT_COLORS[continent],
            display: `${t("stats.countryCount", { count: countries })} · ${t("stats.cityCount", { count: cities })}`,
            key: continent,
            label: t(`continents.${continent}`),
            value: countries,
          }))}
        />
      </div>
    </Card>
  );
}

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
    <Card area="distance" title={t("stats.distance")}>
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
    </Card>
  );
}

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
    <Card area="world" title={t("stats.world")}>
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
    </Card>
  );
}

/**
 * Gives a page a way to show a city on the map: the map flies there and opens
 * the city's card, with the bare map in front of it.
 * @returns {{ showCity: (city: City) => void }} The action
 */
export function useShowCity(): { showCity: (city: City) => void } {
  const navigate = useNavigate();
  const { setHoveredCity, setMapPosition } = useMapInteraction();

  return {
    showCity: (city) => {
      setMapPosition({
        center: city.coordinates,
        zoom: parameters.map.hoveredCityZoom,
      });
      setHoveredCity(city);
      void navigate("/", { state: { mapOnly: true } });
    },
  };
}

/**
 * Prints a latitude or longitude with its compass letter.
 * @param {number} degrees - The signed coordinate
 * @param {string} positive - The letter for a positive coordinate
 * @param {string} negative - The letter for a negative one
 * @param {string} locale - The active locale
 * @returns {string} Such as `59.33° N`
 */
function coordinateIn(
  degrees: number,
  positive: string,
  negative: string,
  locale: string,
): string {
  return `${formatMileage(Math.abs(degrees), locale)}° ${degrees < 0 ? negative : positive}`;
}

/**
 * Properties accepted by the EdgeCity component.
 * @property {"north" | "south" | "east" | "west"} edge - Which end of the map it is
 * @property {City} city - The city there
 */
interface EdgeCityProps {
  edge: "north" | "south" | "east" | "west";
  city: City;
}

/**
 * EdgeCity component
 * One point of the compass: the city at that end of the map, with its flag and
 * the coordinate that puts it there. Pressing it shows it on the map.
 * @component
 * @param {EdgeCityProps} props - The point's props
 * @param {"north" | "south" | "east" | "west"} props.edge - Which end of the map it is
 * @param {City} props.city - The city there
 * @returns {ReactNode} The compass point
 */
function EdgeCity({ edge, city }: EdgeCityProps): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const { showCity } = useShowCity();
  const name = city.getLocalizedName(currLanguage);
  const [longitude, latitude] = city.coordinates;

  return (
    <button
      aria-label={t("stats.edges.showOnMap", { city: name })}
      className={classNames("stats-tile__edge", `stats-tile__edge--${edge}`)}
      onClick={() => showCity(city)}
      type="button"
    >
      <span className="stats-tile__edge-label">{t(`stats.edges.${edge}`)}</span>
      <span className="stats-tile__edge-name">
        <CountryFlag countryId={city.country.id} />
        {name}
      </span>
      <span className="stats-tile__edge-coordinate">
        {edge === "north" || edge === "south"
          ? coordinateIn(
              latitude,
              t("stats.edges.letter.N"),
              t("stats.edges.letter.S"),
              currLanguage,
            )
          : coordinateIn(
              longitude,
              t("stats.edges.letter.E"),
              t("stats.edges.letter.W"),
              currLanguage,
            )}
      </span>
    </button>
  );
}

/**
 * EdgesTile component
 * One tile of the statistics bento: the furthest cities slept in each way, laid
 * out as a compass around home, with how far apart they lie.
 * @component
 * @returns {ReactNode} The tile, or nothing before the first night away
 */
export function EdgesTile(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const { edges } = stats;
  const home = parameters.homeCity;
  if (!edges) return null;

  return (
    <Card area="edges" title={t("stats.edges.title")}>
      <div className="stats-tile__compass">
        <EdgeCity city={edges.north} edge="north" />
        <EdgeCity city={edges.west} edge="west" />
        <div className="stats-tile__compass-center">
          {home ? (
            <>
              <span className="stats-tile__edge-label">
                {t("stats.edges.home")}
              </span>
              <span className="stats-tile__edge-name">
                <CountryFlag countryId={home.country.id} />
                {home.getLocalizedName(currLanguage)}
              </span>
            </>
          ) : (
            <Compass aria-hidden="true" className="stats-tile__compass-mark" />
          )}
        </div>
        <EdgeCity city={edges.east} edge="east" />
        <EdgeCity city={edges.south} edge="south" />
      </div>
      <p className="stats-tile__note">
        {t("stats.edges.latitudeSpan", {
          degrees: formatMileage(edges.latitudeSpan, currLanguage, 0),
        })}
        <br />
        {t("stats.edges.longitudeSpan", {
          degrees: formatMileage(edges.longitudeSpan, currLanguage, 0),
        })}
      </p>
    </Card>
  );
}

/**
 * Properties accepted by the QuadrantCities component.
 * @property {string} label - The quarter's name
 * @property {City[]} cities - Every city slept in there, at least one
 */
interface QuadrantCitiesProps {
  label: string;
  cities: City[];
}

/**
 * QuadrantCities component
 * A quarter's first two cities, and for the rest a "+N more" that opens a
 * frosted list of every city slept in that quarter.
 * @component
 * @param {QuadrantCitiesProps} props - The cities props
 * @param {string} props.label - The quarter's name
 * @param {City[]} props.cities - Every city slept in there
 * @returns {ReactNode} The cities
 */
function QuadrantCities({ label, cities }: QuadrantCitiesProps): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <span className="stats-tile__quadrant-cities">
      <PlaceNames cities={cities.slice(0, 2)} />
      {cities.length > 2 ? (
        <>
          {" "}
          <button
            aria-expanded={anchor !== null}
            aria-haspopup="dialog"
            className="stats-tile__more"
            onClick={(event) =>
              setAnchor(
                anchor ? null : event.currentTarget.getBoundingClientRect(),
              )
            }
            ref={triggerRef}
            type="button"
          >
            {t("stats.hemispheres.more", { count: cities.length - 2 })}
          </button>
          <Popover
            anchor={anchor}
            label={t("stats.hemispheres.citiesIn", { quarter: label })}
            onClose={() => setAnchor(null)}
            placement="below"
            triggerRef={triggerRef}
          >
            <ul className="stats-tile__city-list">
              {cities.map((city) => (
                <li className="stats-tile__city-item" key={city.id}>
                  <CountryFlag countryId={city.country.id} />
                  {city.getLocalizedName(currLanguage)}
                </li>
              ))}
            </ul>
          </Popover>
        </>
      ) : null}
    </span>
  );
}

/**
 * HemispheresTile component
 * One tile of the statistics bento: the four quarters of the globe, each with a
 * couple of the cities slept in there and the rest a press away, or muted until
 * one is.
 * @component
 * @returns {ReactNode} The tile
 */
export function HemispheresTile(): ReactNode {
  const { t } = useLanguage(["home"]);
  const { halves, quadrants } = stats.hemispheres;

  return (
    <Card area="hemispheres" title={t("stats.hemispheres.title")}>
      <ul className="stats-tile__quadrants">
        {quadrants.map(({ id, cities }) => (
          <li
            className={classNames(
              "stats-tile__quadrant",
              cities.length === 0 && "stats-tile__quadrant--empty",
            )}
            key={id}
          >
            <span className="stats-tile__edge-label">
              {t(`stats.hemispheres.${id}`)}
            </span>
            {cities.length > 0 ? (
              <QuadrantCities
                cities={cities}
                label={t(`stats.hemispheres.${id}`)}
              />
            ) : (
              <span className="stats-tile__quadrant-cities">
                {t("stats.hemispheres.notYet")}
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="stats-tile__note">
        {t("stats.hemispheres.halves", halves)}
      </p>
    </Card>
  );
}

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
    <Card area="lines" title={t("stats.lines.title")}>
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
    </Card>
  );
}
