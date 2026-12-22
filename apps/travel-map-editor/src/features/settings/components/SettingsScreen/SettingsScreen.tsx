import "./SettingsScreen.scss";

import { resolveMapSettings, SiteConfig } from "@travelmap/core";
import { About } from "@travelmap/ui/components/About/About";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import {
  Archive,
  ChevronRight,
  Globe,
  House,
  Info,
  Landmark,
  Languages,
  Map as MapIcon,
} from "lucide-react";
import { ReactNode, useState } from "react";
import { Link, useParams } from "react-router";

import { DataFile, saveDocument } from "@/data/store";
import { DocumentScreen } from "@/shared/components/DocumentScreen/DocumentScreen";
import { useMapScene } from "@/shared/context/MapScene.context";
import { isUnsaved } from "@/shared/lib/jsonEquality";

import { BackupPanel } from "../BackupPanel/BackupPanel";
import { CityRolesSection } from "../CityRolesSection/CityRolesSection";
import { LocalesSection } from "../LocalesSection/LocalesSection";
import { MapDefaultsSection } from "../MapDefaultsSection/MapDefaultsSection";
import { MediaSection } from "../MediaSection/MediaSection";
import { SiteSection } from "../SiteSection/SiteSection";
import { UnescoSection } from "../UnescoSection/UnescoSection";

/* The settings pages, in order. `isForm` marks those that edit the document. */
const SECTIONS = [
  { Icon: Globe, id: "site", isForm: true, title: "configScreen.site" },
  {
    Icon: Languages,
    id: "languages",
    isForm: true,
    title: "configScreen.locales",
  },
  { Icon: House, id: "cities", isForm: true, title: "configScreen.cityRoles" },
  { Icon: MapIcon, id: "map", isForm: true, title: "configScreen.map" },
  {
    Icon: Landmark,
    id: "unesco",
    isForm: true,
    title: "configScreen.unescoSites",
  },
  { Icon: Archive, id: "backups", isForm: false, title: "backup.title" },
  { Icon: Info, id: "about", isForm: false, title: "common:about.title" },
] as const;

/**
 * SettingsScreen component
 * Edits everything a fork owns outside the travel data itself: a list of
 * pages, and the one the URL names. The pages share one draft of the document.
 * @component
 * @param {SettingsScreenProps} props
 * @param {DataFile<SiteConfig>} props.file - Site configuration source file
 * @returns {ReactNode} The settings list or one of its pages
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
  const params = useParams();
  const section = SECTIONS.find(({ id }) => id === params.section);
  const isMapPage = section?.id === "map";

  /* On the map's page, the site's default view; a press moves its centre. */
  useMapScene(
    {
      frame: isMapPage ? [map.defaultCenter] : [],
      pins: isMapPage
        ? [
            {
              coordinates: map.defaultCenter,
              id: "center",
              label: t("configScreen.map"),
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
    <DocumentScreen
      backLabel={t("nav.settings")}
      backTo={section ? "/settings" : undefined}
      isDirty={isDirty}
      key={section?.id}
      kind={section?.isForm ? t("configScreen.title") : undefined}
      onSave={() => saveDocument(file.path, value)}
      path={file.path}
      savedMessage={t("toast.settingsSaved")}
      title={t(section?.title ?? "nav.settings")}
      value={value}
    >
      {section ? null : (
        <ul className="settings-list">
          {SECTIONS.map(({ Icon, id, title }) => (
            <li className="settings-list__item" key={id}>
              <Link className="settings-list__link" to={`/settings/${id}`}>
                <Icon aria-hidden="true" />
                <span className="settings-list__text">
                  <strong>{t(title)}</strong>
                  <small className="settings-list__hint">
                    {t(`configScreen.hints.${id}`)}
                  </small>
                </span>
                <ChevronRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {section?.id === "site" ? (
        <>
          <SiteSection onChange={setValue} value={value} />
          <MediaSection onChange={setValue} value={value} />
        </>
      ) : null}
      {section?.id === "languages" ? (
        <LocalesSection onChange={setValue} value={value} />
      ) : null}
      {section?.id === "cities" ? (
        <CityRolesSection onChange={setValue} value={value} />
      ) : null}
      {isMapPage ? (
        <MapDefaultsSection onChange={setValue} value={value} />
      ) : null}
      {section?.id === "unesco" ? (
        <UnescoSection onChange={setValue} value={value} />
      ) : null}
      {section?.id === "backups" ? <BackupPanel /> : null}
      {section?.id === "about" ? (
        <section className="editor-panel">
          <About
            commit={import.meta.env.VITE_BUILD_COMMIT}
            date={import.meta.env.VITE_BUILD_DATE}
            version={import.meta.env.VITE_BUILD_VERSION}
          />
        </section>
      ) : null}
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
