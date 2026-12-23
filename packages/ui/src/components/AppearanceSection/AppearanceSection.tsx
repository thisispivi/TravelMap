import "./AppearanceSection.scss";

import { LucideIcon, Monitor, Moon, Sun } from "lucide-react";
import { ReactNode } from "react";

import { useLanguage } from "../../hooks/useLanguage";
import {
  MOTION_PREFERENCES,
  useMotionPreference,
} from "../../hooks/useMotionPreference";
import {
  THEME_PREFERENCES,
  ThemePreference,
  useThemeDetector,
} from "../../hooks/useThemeDetector";
import { SegmentedControl } from "../SegmentedControl/SegmentedControl";
import { SettingsSection } from "../SettingsSection/SettingsSection";

const THEME_ICONS: Record<ThemePreference, LucideIcon> = {
  dark: Moon,
  light: Sun,
  system: Monitor,
};

/**
 * AppearanceSection component
 * The theme and how much the app moves, the same card in both apps.
 * @component
 * @returns {ReactNode} The appearance card
 */
export function AppearanceSection(): ReactNode {
  const { t } = useLanguage([]);
  const { themePreference, setThemePreference } = useThemeDetector();
  const { motionPreference, setMotionPreference } = useMotionPreference();

  return (
    <SettingsSection title={t("common:settings.appearance.title")}>
      <div className="appearance-section__setting">
        <span className="appearance-section__label">
          {t("common:settings.appearance.theme")}
        </span>
        <SegmentedControl
          id="settings-theme"
          label={t("common:settings.appearance.theme")}
          onChange={setThemePreference}
          options={THEME_PREFERENCES.map((value) => ({
            icon: THEME_ICONS[value],
            label: t(`common:settings.appearance.themes.${value}`),
            value,
          }))}
          value={themePreference}
        />
      </div>
      <div className="appearance-section__setting">
        <span className="appearance-section__label">
          {t("common:settings.appearance.motion")}
        </span>
        <SegmentedControl
          id="settings-motion"
          label={t("common:settings.appearance.motion")}
          onChange={setMotionPreference}
          options={MOTION_PREFERENCES.map((value) => ({
            label: t(`common:settings.appearance.motions.${value}`),
            value,
          }))}
          value={motionPreference}
        />
      </div>
    </SettingsSection>
  );
}
