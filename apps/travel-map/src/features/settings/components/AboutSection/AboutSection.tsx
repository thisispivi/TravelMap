import { About } from "@travelmap/ui/components/About/About";
import { SettingsSection } from "@travelmap/ui/components/SettingsSection/SettingsSection";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode } from "react";

import { env } from "@/shared/lib/env";

/**
 * AboutSection component
 * The settings card naming this build, its author and what it is made of.
 * @component
 * @returns {ReactNode} The about card
 */
export function AboutSection(): ReactNode {
  const { t } = useLanguage(["home"]);

  return (
    <SettingsSection title={t("common:about.title")}>
      <About
        commit={env.VITE_BUILD_COMMIT}
        date={env.VITE_BUILD_DATE}
        version={env.VITE_BUILD_VERSION}
      />
    </SettingsSection>
  );
}
