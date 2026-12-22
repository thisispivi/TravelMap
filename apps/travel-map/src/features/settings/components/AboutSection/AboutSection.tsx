import { About } from "@travelmap/ui/components/About/About";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode } from "react";

import { env } from "@/shared/lib/env";

import { formatBuildLine } from "../../lib/about";
import { SettingsSection } from "../SettingsSection/SettingsSection";

/*
 * What the site really ships: flags, the country borders behind the map's fills,
 * and the renderer. The map has no tile source, so nothing from OpenStreetMap.
 */
const CREDITS = [
  {
    href: "https://github.com/jdecked/twemoji",
    id: "creditTwemoji",
    name: "Twemoji",
  },
  {
    href: "https://www.naturalearthdata.com",
    id: "creditNaturalEarth",
    name: "Natural Earth",
  },
  {
    href: "https://maplibre.org",
    id: "creditMapLibre",
    name: "MapLibre GL JS",
  },
  { href: "https://lucide.dev/license", id: "creditLucide", name: "Lucide" },
  {
    href: "https://fonts.google.com/specimen/Google+Sans+Flex",
    id: "creditGoogleSans",
    name: "Google Sans Flex",
  },
] as const;

/**
 * AboutSection component
 * The settings card naming this build, its author and what it is made of.
 * @component
 * @returns {ReactNode} The about card
 */
export function AboutSection(): ReactNode {
  const { t, currLanguage } = useLanguage(["home"]);

  return (
    <SettingsSection title={t("settings.about.title")}>
      <About
        credits={CREDITS.map(({ href, id, name }) => ({
          href,
          name,
          use: t(`settings.about.${id}`),
        }))}
        creditsTitle={t("settings.about.credits")}
        detail={formatBuildLine(
          {
            commit: env.VITE_BUILD_COMMIT,
            date: env.VITE_BUILD_DATE,
            version: env.VITE_BUILD_VERSION,
          },
          currLanguage,
        )}
        linkLabels={{
          demo: t("settings.about.liveDemo"),
          author: t("settings.about.author"),
          profile: t("settings.about.githubProfile"),
          source: t("settings.about.source"),
        }}
        madeBy={t("settings.about.madeBy", { name: "Andrea Piras (Pivi)" })}
        newTabLabel={(name) => t("settings.about.opensInNewTab", { name })}
        version={env.VITE_BUILD_VERSION}
      />
    </SettingsSection>
  );
}
