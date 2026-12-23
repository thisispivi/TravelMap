import "./Map.scss";
import "maplibre-gl/dist/maplibre-gl.css";

import { City, toMapLibreZoom } from "@travelmap/core";
import { Loading } from "@travelmap/ui/components/Loading/Loading";
import { ResponsiveType } from "@travelmap/ui/hooks/useResponsive";
import { remToPx } from "@travelmap/ui/lib/rem";
import { BaseMap } from "@travelmap/ui/map/components/BaseMap/BaseMap";
import { readMapTheme } from "@travelmap/ui/map/lib/mapTheme";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { type MapRef, Popup } from "react-map-gl/maplibre";

import { futureCities, livedCities, visitedCities } from "@/data/world";
import { useAppRoute } from "@/shared/context/AppRoute.context";
import { useMapInteraction } from "@/shared/context/MapInteraction.context";
import { usePanel } from "@/shared/context/Panel.context";

import {
  CAMERA_DURATION_MS,
  getCameraOffset,
  getCameraPadding,
  getTripBounds,
  MAPLIBRE_MAX_ZOOM,
  MAPLIBRE_MIN_ZOOM,
  SINGLE_DESTINATION_ZOOM,
  WORLD_CENTER,
} from "../../lib/mapCamera";
import { visitedCountryFill } from "../../lib/mapData";
import { getTripCityIds, getTripLayoverCities } from "../../lib/mapTripCities";
import { MapTooltip } from "../MapTooltip/MapTooltip";
import { RouteOverlay } from "../RouteOverlay/RouteOverlay";
import { MapLabels } from "./Map.labels";
import { MapMarkers } from "./Map.markers";

const HOVER_LEAVE_DELAY_MS = 300;
const MAP_TILE_SIZE_PX = 512;
const MIN_ZOOM_EPSILON = 0.01;
const TOOLTIP_OFFSET_REM = 0.875;
const ZOOM_CONTROL_DURATION_MS = 300;

/**
 * Properties accepted by the interactive map.
 * @property {boolean} isDarkTheme - Whether the dark theme is active
 * @property {ResponsiveType} responsive - The current responsive viewport state
 */
interface MapProps {
  isDarkTheme: boolean;
  responsive: ResponsiveType;
}

/**
 * Map component
 * Coordinates the interactive map camera, marker selection, route overlay,
 * themed geographic layers, and selected-city tooltip.
 * @component
 * @param {MapProps} props - The map props
 * @param {boolean} props.isDarkTheme - Whether the dark theme is active
 * @param {ResponsiveType} props.responsive - The current responsive viewport state
 * @returns {ReactNode} The interactive travel map
 */
export function Map({ isDarkTheme, responsive }: MapProps): ReactNode {
  const { hoveredCity, setHoveredCity, mapPosition, selectedTrip } =
    useMapInteraction();
  const { isPanelOpen } = usePanel();
  const { isTripDetail, surface } = useAppRoute();
  const isSideOpen = surface === "side" && isPanelOpen;
  const mapRef = useRef<MapRef>(null);
  const hoverLeaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFramingWorld = useRef(false);
  const pinnedCityRef = useRef<City | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const theme = useMemo(() => readMapTheme(isDarkTheme), [isDarkTheme]);
  /* Rebuilding the fill reloads the country layer, so it follows the theme only. */
  const countryFill = useMemo(() => visitedCountryFill(theme), [theme]);
  const appliedPosition = useRef(mapPosition);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoaded || appliedPosition.current === mapPosition) return;

    appliedPosition.current = mapPosition;
    map.flyTo({
      center: mapPosition.center,
      zoom: toMapLibreZoom(mapPosition.zoom),
      offset: getCameraOffset(responsive, isSideOpen),
      duration: CAMERA_DURATION_MS,
      essential: true,
    });
  }, [isLoaded, isSideOpen, mapPosition, responsive]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isLoaded || !isTripDetail || !selectedTrip) return;

    const padding = getCameraPadding(responsive, isSideOpen);

    if (selectedTrip.mapFocus) {
      map.flyTo({
        center: selectedTrip.mapFocus.center,
        zoom: toMapLibreZoom(selectedTrip.mapFocus.zoom),
        duration: CAMERA_DURATION_MS,
        essential: true,
        offset: getCameraOffset(responsive, isSideOpen),
      });
      return;
    }

    const bounds = getTripBounds(selectedTrip);
    if (!bounds) return;

    map.fitBounds(bounds, {
      duration: CAMERA_DURATION_MS,
      essential: true,
      maxZoom: SINGLE_DESTINATION_ZOOM,
      padding,
    });
  }, [isLoaded, isSideOpen, isTripDetail, responsive, selectedTrip]);

  /**
   * Clears both the pinned and transient tooltip selection.
   * @returns {void}
   */
  const closeTooltip = (): void => {
    pinnedCityRef.current = null;
    setHoveredCity(null);
  };

  useEffect(() => {
    /**
     * Closes the pinned tooltip when the user presses Escape.
     * @param {KeyboardEvent} event - The window keyboard event
     * @returns {void}
     */
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      /* The card takes focus as it opens, so its pin gets it back. */
      const pinned = pinnedCityRef.current;
      if (pinned && document.activeElement?.closest(".map-tooltip"))
        document.getElementById(`${pinned.id}-marker`)?.focus();
      pinnedCityRef.current = null;
      setHoveredCity(null);
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [setHoveredCity]);

  /**
   * Updates transient marker highlighting without overriding a pinned marker.
   * @param {City | null} city - The city entering or leaving hover
   * @returns {void}
   */
  const handleHoverCity = (city: City | null): void => {
    if (hoverLeaveTimer.current) clearTimeout(hoverLeaveTimer.current);

    if (city) {
      if (pinnedCityRef.current?.id !== city.id) {
        pinnedCityRef.current = null;
      }
      setHoveredCity(city);
      return;
    }

    hoverLeaveTimer.current = setTimeout(() => {
      if (!pinnedCityRef.current) setHoveredCity(null);
    }, HOVER_LEAVE_DELAY_MS);
  };

  /**
   * Pins a selected city or closes it when the same marker is selected again.
   * @param {City} city - The selected city
   * @returns {void}
   */
  const handleSelectCity = (city: City): void => {
    if (hoverLeaveTimer.current) clearTimeout(hoverLeaveTimer.current);

    const shouldClose = pinnedCityRef.current?.id === city.id;
    pinnedCityRef.current = shouldClose ? null : city;
    setHoveredCity(shouldClose ? null : city);
  };

  /**
   * Moves the map when the pin the keyboard has reached is off screen or under
   * a panel.
   * @param {City} city - The city of the focused pin
   * @returns {void}
   */
  const handleFocusCity = (city: City): void => {
    const map = mapRef.current;
    if (!map) return;
    const { x, y } = map.project(city.coordinates);
    const { clientHeight, clientWidth } = map.getContainer();
    const {
      bottom = 0,
      left = 0,
      right = 0,
      top = 0,
    } = getCameraPadding(responsive, isSideOpen);
    if (
      x > left &&
      x < clientWidth - right &&
      y > top &&
      y < clientHeight - bottom
    )
      return;
    map.easeTo({
      center: city.coordinates,
      duration: ZOOM_CONTROL_DURATION_MS,
      offset: getCameraOffset(responsive, isSideOpen),
    });
  };

  /**
   * Centers the complete world in the map area not covered by the panel.
   * @param {MapRef} map - The active MapLibre map
   * @param {number} zoom - The viewport-constrained minimum zoom
   * @returns {void}
   */
  const frameWorld = (map: MapRef, zoom: number): void => {
    isFramingWorld.current = true;
    map.easeTo({
      center: WORLD_CENTER,
      duration: ZOOM_CONTROL_DURATION_MS,
      essential: true,
      offset: getCameraOffset(responsive, isSideOpen),
      zoom,
    });
  };

  /**
   * Zooms out one level or frames the complete world when the next zoom step
   * would reach MapLibre's viewport-constrained minimum zoom.
   * @returns {void}
   */
  const handleZoomOut = (): void => {
    const map = mapRef.current;
    if (!map) return;

    const viewportMinZoom = Math.max(
      MAPLIBRE_MIN_ZOOM,
      Math.log2(map.getCanvas().clientHeight / MAP_TILE_SIZE_PX),
    );

    if (map.getZoom() - 1 > viewportMinZoom) {
      map.zoomOut({ duration: ZOOM_CONTROL_DURATION_MS });
      return;
    }

    frameWorld(map, viewportMinZoom);
  };

  /**
   * Applies the same complete-world framing after trackpad or mouse-wheel zoom.
   * @returns {void}
   */
  const handleZoomEnd = (): void => {
    if (isFramingWorld.current) {
      isFramingWorld.current = false;
      return;
    }

    const map = mapRef.current;
    if (!map) return;

    const viewportMinZoom = Math.max(
      MAPLIBRE_MIN_ZOOM,
      Math.log2(map.getCanvas().clientHeight / MAP_TILE_SIZE_PX),
    );

    if (map.getZoom() > viewportMinZoom + MIN_ZOOM_EPSILON) return;

    frameWorld(map, viewportMinZoom);
  };

  const layoverCities =
    isTripDetail && selectedTrip
      ? getTripLayoverCities(selectedTrip, [
          ...visitedCities,
          ...futureCities,
          ...livedCities,
        ])
      : [];
  const tripCityIds =
    isTripDetail && selectedTrip ? getTripCityIds(selectedTrip) : null;

  return (
    <div className="map-container">
      {!isLoaded ? (
        <div className="map-container__loading">
          <Loading />
        </div>
      ) : null}

      <BaseMap
        countryFill={countryFill}
        hasZoomControls={!responsive.isCompact}
        initialViewState={{
          longitude: mapPosition.center[0],
          latitude: mapPosition.center[1],
          zoom: toMapLibreZoom(mapPosition.zoom),
        }}
        mapRef={mapRef}
        maxZoom={MAPLIBRE_MAX_ZOOM}
        minZoom={MAPLIBRE_MIN_ZOOM}
        onClick={closeTooltip}
        onLoad={() => setIsLoaded(true)}
        onZoomEnd={handleZoomEnd}
        onZoomOut={handleZoomOut}
        renderWorldCopies={false}
        theme={theme}
      >
        <MapLabels theme={theme} />
        <RouteOverlay />

        {isLoaded ? (
          <MapMarkers
            hoveredCity={hoveredCity}
            layoverCities={layoverCities}
            onFocusCity={handleFocusCity}
            onHoverCity={handleHoverCity}
            onSelectCity={handleSelectCity}
            tripCityIds={tripCityIds}
          />
        ) : null}

        {hoveredCity ? (
          <Popup
            className="map-tooltip"
            closeButton={false}
            closeOnClick={false}
            latitude={hoveredCity.coordinates[1]}
            longitude={hoveredCity.coordinates[0]}
            maxWidth="none"
            offset={remToPx(TOOLTIP_OFFSET_REM)}
            onClose={closeTooltip}
            padding={getCameraPadding(responsive, isSideOpen)}
          >
            <MapTooltip
              city={hoveredCity}
              onClose={closeTooltip}
              onHoverCity={handleHoverCity}
            />
          </Popup>
        ) : null}
      </BaseMap>
    </div>
  );
}
