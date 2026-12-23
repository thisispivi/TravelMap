import { NavRail } from "@travelmap/ui/components/NavRail/NavRail";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { useResponsive } from "@travelmap/ui/hooks/useResponsive";
import { Building2, Globe, MapPinned, Route, Settings } from "lucide-react";
import { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";

const NAV_TABS = [
  { icon: Route, id: "trips", to: "/" },
  { icon: MapPinned, id: "places", to: "/places" },
  { icon: Building2, id: "companies", to: "/companies" },
  { icon: Globe, id: "site", to: "/site" },
] as const;

const SETTINGS_TAB = {
  icon: Settings,
  id: "settings",
  to: "/settings",
} as const;

/**
 * Works out which tab a path belongs to: a trip belongs to Trips, a city to
 * Places.
 * @param {string} pathname - The current path
 * @returns {string} The id of the tab to highlight
 */
function activeTabId(pathname: string): string {
  return (
    [...NAV_TABS, SETTINGS_TAB].find(
      ({ to }) => to !== "/" && pathname.startsWith(to),
    )?.id ?? "trips"
  );
}

/**
 * EditorNav component
 * The editor's sections on the shared rail: one tab per kind of document,
 * with the logo leading back to the trips and the settings at the foot. A
 * phone's bar has no foot, so the settings are its last tab.
 * @component
 * @returns {ReactNode} The rail
 */
export function EditorNav(): ReactNode {
  const { t } = useLanguage(["editor"]);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isCompact } = useResponsive();
  const tabs = isCompact ? [...NAV_TABS, SETTINGS_TAB] : NAV_TABS;
  const activeId = activeTabId(pathname);

  return (
    <NavRail
      activeId={activeId}
      isCompact={isCompact}
      items={tabs.map(({ icon, id, to }) => ({
        href: to,
        icon,
        id,
        label: t(`nav.${id}`),
      }))}
      logoLabel={t("nav.brandHint")}
      onLogo={() => void navigate("/")}
      onSelect={(id) =>
        void navigate(tabs.find((tab) => tab.id === id)?.to ?? "/")
      }
      settings={{
        href: SETTINGS_TAB.to,
        isActive: activeId === SETTINGS_TAB.id,
        label: t("nav.settings"),
        onSelect: () => void navigate(SETTINGS_TAB.to),
      }}
    />
  );
}
