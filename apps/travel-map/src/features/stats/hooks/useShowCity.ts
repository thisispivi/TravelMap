import { City } from "@travelmap/core";
import { useNavigate } from "react-router";

import { mapSettings } from "@/data/world";
import { useMapInteraction } from "@/shared/context/MapInteraction.context";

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
        zoom: mapSettings.hoveredCityZoom,
      });
      setHoveredCity(city);
      void navigate("/", { state: { mapOnly: true } });
    },
  };
}
