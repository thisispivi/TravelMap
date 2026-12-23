import "./MapShell.scss";

import { City, Trip } from "@travelmap/core";
import { useMotionPreference } from "@travelmap/ui/hooks/useMotionPreference";
import { useResponsive } from "@travelmap/ui/hooks/useResponsive";
import { useThemeDetector } from "@travelmap/ui/hooks/useThemeDetector";
import { MotionConfig } from "framer-motion";
import { ReactNode, useEffect, useReducer, useRef } from "react";
import { useLocation, useNavigate, useOutlet } from "react-router";

import { AppRouteContext } from "@/shared/context/AppRoute.context";
import {
  MapInteractionContext,
  MapInteractionContextValue,
} from "@/shared/context/MapInteraction.context";
import {
  PanelContext,
  PanelContextValue,
} from "@/shared/context/Panel.context";
import { readNavigationState } from "@/shared/lib/navigationState";

import { useAppLocation } from "../routing/useAppLocation";
import { MapShellLayout } from "./MapShell.layout";
import {
  initialMapShellState,
  mapShellReducer,
  MapShellState,
} from "./MapShell.state";

/**
 * MapShell component
 * Owns state shared by the persistent map and its route-driven panels. It
 * redirects the initial root route to `/trips` unless navigation explicitly
 * requested the map-only view.
 * @component
 * @returns {ReactNode} The map shell with its context and active route outlet
 */
export function MapShell(): ReactNode {
  const responsive = useResponsive();
  const appRoute = useAppLocation();
  const navigate = useNavigate();
  const location = useLocation();
  const outlet = useOutlet();
  const isInitialRouteRef = useRef(true);
  const [mapShellState, dispatchMapShellAction] = useReducer(
    mapShellReducer,
    initialMapShellState,
  );
  const { isDarkTheme } = useThemeDetector();
  const { reducedMotion } = useMotionPreference();

  useEffect(() => {
    const isInitialRoute = isInitialRouteRef.current;
    isInitialRouteRef.current = false;
    if (location.pathname !== "/") return;

    /* History state survives a reload, so a reloaded map-only view still opens the trips. */
    const { mapOnly } = readNavigationState(location.state);
    const navigation = performance.getEntriesByType("navigation")[0];
    const isRefresh =
      navigation instanceof PerformanceNavigationTiming &&
      navigation.type === "reload";
    if (isInitialRoute && (isRefresh || mapOnly !== true))
      void navigate("/trips", { replace: true });
  }, [location, navigate]);

  const mapInteractionContextValue: MapInteractionContextValue = {
    hoveredCity: mapShellState.hoveredCity,
    mapPosition: mapShellState.mapPosition,
    selectedTrip: mapShellState.selectedTrip,
    setHoveredCity: (value: City | null) =>
      dispatchMapShellAction({ type: "hoveredCity", value }),
    setMapPosition: (value: MapShellState["mapPosition"]) =>
      dispatchMapShellAction({ type: "mapPosition", value }),
    setSelectedTrip: (value: Trip | null) =>
      dispatchMapShellAction({ type: "selectedTrip", value }),
  };
  const panelContextValue: PanelContextValue = {
    isPanelOpen: mapShellState.isPanelOpen,
    setIsPanelOpen: (value: boolean) =>
      dispatchMapShellAction({ type: "isPanelOpen", value }),
  };

  return (
    <div className="map-shell">
      <AppRouteContext.Provider value={appRoute}>
        <MapInteractionContext.Provider value={mapInteractionContextValue}>
          <PanelContext.Provider value={panelContextValue}>
            <MotionConfig reducedMotion={reducedMotion}>
              <MapShellLayout
                isDarkTheme={isDarkTheme}
                outlet={outlet}
                pathname={location.pathname}
                responsive={responsive}
              />
            </MotionConfig>
          </PanelContext.Provider>
        </MapInteractionContext.Provider>
      </AppRouteContext.Provider>
    </div>
  );
}
