import { resolveMapSettings, SiteConfig } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Dispatch, ReactNode, SetStateAction } from "react";

import { NumberField } from "@/shared/components/Fields/Fields";

const MAP_ZOOM_FIELDS = [
  ["defaultZoom", "configScreen.defaultZoom"],
  ["hoveredCityZoom", "configScreen.hoveredCityZoom"],
] as const;

/**
 * Properties accepted by the MapDefaultsSection component.
 * @property {SiteConfig} value - The settings draft
 * @property {Dispatch<SetStateAction<SiteConfig>>} onChange - Updates the draft
 */
interface MapDefaultsSectionProps {
  value: SiteConfig;
  onChange: Dispatch<SetStateAction<SiteConfig>>;
}

/**
 * MapDefaultsSection component
 * Where the site's map opens and how close it flies to a city. The centre can
 * also be picked on the shared map.
 * @component
 * @param {MapDefaultsSectionProps} props - The section props
 * @param {SiteConfig} props.value - The settings draft
 * @param {Dispatch<SetStateAction<SiteConfig>>} props.onChange - Updates the draft
 * @returns {ReactNode} The section
 */
export function MapDefaultsSection({
  value,
  onChange,
}: MapDefaultsSectionProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const map = resolveMapSettings(value.map);

  return (
    <section className="editor-panel">
      <h2 className="editor-panel__legend">{t("configScreen.mapDefaults")}</h2>
      <p className="editor-panel__hint">{t("configScreen.pickCenterOnMap")}</p>
      <div className="editor-panel__row">
        <NumberField
          label={t("cityScreen.longitude")}
          onChange={(longitude) =>
            onChange({
              ...value,
              map: {
                ...map,
                defaultCenter: [longitude ?? 0, map.defaultCenter[1]],
              },
            })
          }
          step="any"
          value={map.defaultCenter[0]}
        />
        <NumberField
          label={t("cityScreen.latitude")}
          onChange={(latitude) =>
            onChange({
              ...value,
              map: {
                ...map,
                defaultCenter: [map.defaultCenter[0], latitude ?? 0],
              },
            })
          }
          step="any"
          value={map.defaultCenter[1]}
        />
      </div>
      <div className="editor-panel__row">
        {MAP_ZOOM_FIELDS.map(([key, labelKey]) => (
          <NumberField
            key={key}
            label={t(labelKey)}
            onChange={(next) =>
              onChange({ ...value, map: { ...map, [key]: next ?? 0 } })
            }
            step="any"
            value={map[key]}
          />
        ))}
      </div>
    </section>
  );
}
