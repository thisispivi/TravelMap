import "./SettingsPage.scss";

import { About } from "@travelmap/ui/components/About/About";
import { AppearanceSection } from "@travelmap/ui/components/AppearanceSection/AppearanceSection";
import { LanguageSection } from "@travelmap/ui/components/LanguageSection/LanguageSection";
import { PanelFrame } from "@travelmap/ui/components/PanelFrame/PanelFrame";
import { PanelHeader } from "@travelmap/ui/components/PanelHeader/PanelHeader";
import { SettingsSection } from "@travelmap/ui/components/SettingsSection/SettingsSection";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { SUPPORTED_LOCALES } from "@travelmap/ui/i18n/locale";
import { ReactNode } from "react";

import { BackupPanel } from "../BackupPanel/BackupPanel";

/**
 * SettingsPage component
 * The editor's own preferences, drawn with the same cards as the site's
 * settings, plus the backups of what it edits.
 * @component
 * @returns {ReactNode} The settings page
 */
export function SettingsPage(): ReactNode {
  const { t } = useLanguage(["editor"]);

  return (
    <PanelFrame header={<PanelHeader title={t("common:settings.title")} />}>
      <div className="editor-settings">
        <AppearanceSection />
        <LanguageSection locales={SUPPORTED_LOCALES} />
        <BackupPanel />
        <SettingsSection title={t("common:about.title")}>
          <About
            commit={import.meta.env.VITE_BUILD_COMMIT}
            date={import.meta.env.VITE_BUILD_DATE}
            version={import.meta.env.VITE_BUILD_VERSION}
          />
        </SettingsSection>
      </div>
    </PanelFrame>
  );
}
