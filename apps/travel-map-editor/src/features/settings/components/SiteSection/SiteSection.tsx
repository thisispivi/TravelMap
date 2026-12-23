import { SiteConfig } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Dispatch, ReactNode, SetStateAction } from "react";

import { CheckboxField, TextField } from "@/shared/components/Fields/Fields";

const SITE_FIELDS = {
  name: ["configScreen.siteName", "configScreen.siteNamePlaceholder"],
  domain: ["configScreen.domain", "configScreen.domainPlaceholder"],
  description: [
    "configScreen.description",
    "configScreen.descriptionPlaceholder",
  ],
  author: ["configScreen.author", "configScreen.authorPlaceholder"],
} as const;

/**
 * Properties accepted by the SiteSection component.
 * @property {SiteConfig} value - The settings draft
 * @property {Dispatch<SetStateAction<SiteConfig>>} onChange - Updates the draft
 */
interface SiteSectionProps {
  value: SiteConfig;
  onChange: Dispatch<SetStateAction<SiteConfig>>;
}

/**
 * SiteSection component
 * The site's identity: the page metadata a fork gives it, and kiosk mode.
 * @component
 * @param {SiteSectionProps} props - The section props
 * @param {SiteConfig} props.value - The settings draft
 * @param {Dispatch<SetStateAction<SiteConfig>>} props.onChange - Updates the draft
 * @returns {ReactNode} The section
 */
export function SiteSection({ value, onChange }: SiteSectionProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const site = value.site ?? {};

  /**
   * Draws the field of one text setting.
   * @param {keyof typeof SITE_FIELDS} key - The setting
   * @returns {ReactNode} The field
   */
  const renderField = (key: keyof typeof SITE_FIELDS): ReactNode => (
    <TextField
      label={t(SITE_FIELDS[key][0])}
      onChange={(next) =>
        onChange((current) => ({
          ...current,
          site: { ...(current.site ?? {}), [key]: next },
        }))
      }
      placeholder={t(SITE_FIELDS[key][1])}
      value={site[key] ?? ""}
    />
  );

  return (
    <section className="editor-panel">
      <div className="editor-panel__row">
        {renderField("name")}
        {renderField("domain")}
      </div>
      {renderField("description")}
      <div className="editor-panel__row">
        {renderField("author")}
        <TextField
          hint={t("configScreen.commaSeparated")}
          label={t("configScreen.keywords")}
          onChange={(keywords) =>
            onChange({
              ...value,
              site: {
                ...site,
                keywords: keywords
                  .split(",")
                  .map((keyword) => keyword.trim())
                  .filter(Boolean),
              },
            })
          }
          value={site.keywords?.join(", ") ?? ""}
        />
      </div>
      <CheckboxField
        label={t("configScreen.kioskMode")}
        onChange={(kioskMode) => onChange({ ...value, kioskMode })}
        value={value.kioskMode}
      />
    </section>
  );
}
