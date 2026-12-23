import "./ConfigScreen.scss";

import { resolveMapSettings, SiteConfig } from "@travelmap/core";
import { PanelFrame } from "@travelmap/ui/components/PanelFrame/PanelFrame";
import { PanelHeader } from "@travelmap/ui/components/PanelHeader/PanelHeader";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode, useState } from "react";

import { DataFile, saveDocument } from "@/data/store";
import { SectionSwitch } from "@/shared/components/SectionSwitch/SectionSwitch";
import {
  SectionedTab,
  SectionId,
} from "@/shared/components/SectionSwitch/SectionSwitch.sections";
import { useToast } from "@/shared/components/Toast/Toast";
import { useMapScene } from "@/shared/context/MapScene.context";
import { useAutosave } from "@/shared/hooks/useAutosave";
import { isUnsaved } from "@/shared/lib/jsonEquality";

import { CityRolesSection } from "../CityRolesSection/CityRolesSection";
import { LocalesSection } from "../LocalesSection/LocalesSection";
import { MapDefaultsSection } from "../MapDefaultsSection/MapDefaultsSection";
import { MediaSection } from "../MediaSection/MediaSection";
import { SiteSection } from "../SiteSection/SiteSection";
import { UnescoSection } from "../UnescoSection/UnescoSection";

/**
 * Props for ConfigScreen.
 * @property {DataFile<SiteConfig>} file - Site configuration source file
 * @property {Exclude<SectionId, "cities">} section - The page on screen
 * @property {SectionedTab} tab - The rail's tab the page belongs to
 */
interface ConfigScreenProps {
  file: DataFile<SiteConfig>;
  section: Exclude<SectionId, "cities">;
  tab: SectionedTab;
}

/**
 * ConfigScreen component
 * Edits the site configuration, one page at a time: what concerns places sits
 * in the Places tab, the rest in the Site tab. Every page works on the same
 * draft, so moving between them never saves an older copy over a newer one.
 * @component
 * @param {ConfigScreenProps} props
 * @param {DataFile<SiteConfig>} props.file - Site configuration source file
 * @param {Exclude<SectionId, "cities">} props.section - The page on screen
 * @param {SectionedTab} props.tab - The rail's tab the page belongs to
 * @returns {ReactNode} The page
 */
export function ConfigScreen({
  file,
  section,
  tab,
}: ConfigScreenProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const { showToast } = useToast();
  const [value, setValue] = useState(() => file.value);
  const map = resolveMapSettings(value.map);
  const isMapPage = section === "map";

  useAutosave({
    isDirty: isUnsaved(file.path, value, file.value),
    onSaved: () => showToast(t("toast.documentSaved")),
    path: file.path,
    save: () => saveDocument(file.path, value),
    value,
  });

  /* On the map's page, the site's default view; a press moves its centre. */
  useMapScene(
    {
      frame: isMapPage ? [map.defaultCenter] : [],
      pins: isMapPage
        ? [
            {
              coordinates: map.defaultCenter,
              id: "center",
              label: t("sections.map"),
              tone: "place",
            },
          ]
        : [],
      routes: [],
    },
    isMapPage
      ? {
          onPick: (coordinates) =>
            setValue((current) => ({
              ...current,
              map: {
                ...resolveMapSettings(current.map),
                defaultCenter: [
                  Number(coordinates[0].toFixed(4)),
                  Number(coordinates[1].toFixed(4)),
                ],
              },
            })),
        }
      : {},
  );

  return (
    <PanelFrame
      header={
        <PanelHeader
          subtitle={t(`sections.hints.${section}`)}
          title={t(`nav.${tab}`)}
        >
          <SectionSwitch current={section} tab={tab} />
        </PanelHeader>
      }
    >
      <div className="config-screen">
        {section === "details" ? (
          <>
            <SiteSection onChange={setValue} value={value} />
            <MediaSection onChange={setValue} value={value} />
          </>
        ) : null}
        {section === "languages" ? (
          <LocalesSection onChange={setValue} value={value} />
        ) : null}
        {section === "map" ? (
          <MapDefaultsSection onChange={setValue} value={value} />
        ) : null}
        {section === "roles" ? (
          <CityRolesSection onChange={setValue} value={value} />
        ) : null}
        {section === "unesco" ? (
          <UnescoSection onChange={setValue} value={value} />
        ) : null}
      </div>
    </PanelFrame>
  );
}
