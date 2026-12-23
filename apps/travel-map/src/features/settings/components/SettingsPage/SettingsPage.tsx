import "./SettingsPage.scss";

import { AppearanceSection } from "@travelmap/ui/components/AppearanceSection/AppearanceSection";
import { LanguageSection } from "@travelmap/ui/components/LanguageSection/LanguageSection";
import { PanelFrame } from "@travelmap/ui/components/PanelFrame/PanelFrame";
import { PanelHeader } from "@travelmap/ui/components/PanelHeader/PanelHeader";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode } from "react";

import { siteConfig } from "@/data/world";

import { offeredLocales } from "../../lib/offeredLocales";
import { AboutSection } from "../AboutSection/AboutSection";
import { KioskSection } from "../KioskSection/KioskSection";

/**
 * SettingsPage component
 * The reader's preferences and where the site comes from, as cards on a page
 * over the map.
 * @component
 * @returns {ReactNode} The settings page
 */
export function SettingsPage(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);

  return (
    <PanelFrame
      header={<PanelHeader surface="page" title={t("common:settings.title")} />}
    >
      <div className="settings-page">
        <AppearanceSection />
        <LanguageSection
          locales={offeredLocales(siteConfig?.locales, currLanguage)}
        />
        {siteConfig?.kioskMode ? <KioskSection /> : null}
        <AboutSection />
      </div>
    </PanelFrame>
  );
}
