import { About } from "@travelmap/ui/components/About/About";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode } from "react";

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
  {
    href: "https://data.unesco.org/explore/dataset/whc001",
    id: "creditUnesco",
    name: "UNESCO DataHub",
  },
] as const;

/**
 * AboutTab component
 * The editor's About, naming the same release as the public site.
 * @component
 * @returns {ReactNode} The about panel
 */
export function AboutTab(): ReactNode {
  const { t } = useLanguage(["editor"]);

  return (
    <section className="editor-panel">
      <About
        credits={CREDITS.map(({ href, id, name }) => ({
          href,
          name,
          use: t(`about.${id}`),
        }))}
        creditsTitle={t("about.credits")}
        detail={import.meta.env.VITE_BUILD_COMMIT}
        linkLabels={{
          demo: t("about.liveDemo"),
          author: t("about.author"),
          profile: t("about.githubProfile"),
          source: t("about.source"),
        }}
        madeBy={t("about.madeBy", { name: "Andrea Piras (Pivi)" })}
        newTabLabel={(name) => t("about.opensInNewTab", { name })}
        version={import.meta.env.VITE_BUILD_VERSION}
      />
    </section>
  );
}
