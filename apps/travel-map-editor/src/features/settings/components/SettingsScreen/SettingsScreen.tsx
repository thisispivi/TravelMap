import "./SettingsScreen.scss";

import { resolveMapSettings, SiteConfig } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode, useState } from "react";

import { DataFile, saveDocument } from "@/data/store";
import { DocumentScreen } from "@/shared/components/DocumentScreen/DocumentScreen";
import { useMapScene } from "@/shared/context/MapScene.context";
import { isUnsaved } from "@/shared/lib/jsonEquality";

import { AboutTab } from "../AboutTab/AboutTab";
import { BackupPanel } from "../BackupPanel/BackupPanel";
import { CityRolesSection } from "../CityRolesSection/CityRolesSection";
import { LocalesSection } from "../LocalesSection/LocalesSection";
import { MapDefaultsSection } from "../MapDefaultsSection/MapDefaultsSection";
import { MediaSection } from "../MediaSection/MediaSection";
import { SiteSection } from "../SiteSection/SiteSection";
import { UnescoSection } from "../UnescoSection/UnescoSection";

const TABS = ["general", "unesco", "backups", "about"] as const;

/**
 * SettingsScreen component
 * Edits everything a fork owns outside the travel data itself: identity,
 * locales, city roles, map defaults, backups, and UNESCO counts.
 * @component
 * @param {SettingsScreenProps} props
 * @param {DataFile<SiteConfig>} props.file - Site configuration source file
 * @returns {ReactNode} The site settings screen
 */
export function SettingsScreen({ file }: SettingsScreenProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  /*
   * A draft of the saved document: edits stay here until they are saved, and
   * the route keys this screen by file, so opening another file starts fresh.
   */
  const [value, setValue] = useState(() => file.value);
  const isDirty = isUnsaved(file.path, value, file.value);
  const map = resolveMapSettings(value.map);
  const [tab, setTab] = useState<(typeof TABS)[number]>("general");

  /* The site's default view on the shared map; a press moves its centre. */
  useMapScene(
    {
      frame: [map.defaultCenter],
      pins: [
        {
          coordinates: map.defaultCenter,
          id: "center",
          label: t("configScreen.mapDefaults"),
          tone: "place",
        },
      ],
      routes: [],
    },
    {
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
    },
  );

  return (
    <DocumentScreen
      isDirty={isDirty}
      kind={t("configScreen.kind")}
      onSave={() => saveDocument(file.path, value)}
      path={file.path}
      savedMessage={t("toast.settingsSaved")}
      title={t("configScreen.title")}
      value={value}
    >
      <div
        aria-label={t("configScreen.title")}
        className="settings-tabs"
        role="group"
      >
        {TABS.map((id) => (
          <button
            aria-pressed={tab === id}
            className="settings-tabs__tab"
            key={id}
            onClick={() => setTab(id)}
            type="button"
          >
            {t(`configScreen.tabs.${id}`)}
          </button>
        ))}
      </div>
      {tab === "general" ? (
        <>
          <SiteSection onChange={setValue} value={value} />
          <LocalesSection onChange={setValue} value={value} />
          <CityRolesSection onChange={setValue} value={value} />
          <MapDefaultsSection onChange={setValue} value={value} />
          <MediaSection onChange={setValue} value={value} />
        </>
      ) : null}
      {tab === "unesco" ? (
        <UnescoSection onChange={setValue} value={value} />
      ) : null}
      {tab === "backups" ? <BackupPanel /> : null}
      {tab === "about" ? <AboutTab /> : null}
    </DocumentScreen>
  );
}

/**
 * Props for SettingsScreen.
 * @property {DataFile<SiteConfig>} file - Site configuration source file
 */
interface SettingsScreenProps {
  file: DataFile<SiteConfig>;
}
