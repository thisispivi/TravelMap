import { SiteConfig } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Dispatch, ReactNode, SetStateAction } from "react";

import { TextField } from "@/shared/components/Fields/Fields";

/**
 * Properties accepted by the MediaSection component.
 * @property {SiteConfig} value - The settings draft
 * @property {Dispatch<SetStateAction<SiteConfig>>} onChange - Updates the draft
 */
interface MediaSectionProps {
  value: SiteConfig;
  onChange: Dispatch<SetStateAction<SiteConfig>>;
}

/**
 * MediaSection component
 * The folder the site's photo and video paths start from.
 * @component
 * @param {MediaSectionProps} props - The section props
 * @param {SiteConfig} props.value - The settings draft
 * @param {Dispatch<SetStateAction<SiteConfig>>} props.onChange - Updates the draft
 * @returns {ReactNode} The section
 */
export function MediaSection({
  value,
  onChange,
}: MediaSectionProps): ReactNode {
  const { t } = useLanguage(["editor"]);

  return (
    <section className="editor-panel">
      <h2 className="editor-panel__legend">{t("configScreen.mediaPaths")}</h2>
      <TextField
        hint={t("configScreen.mediaRootHint")}
        label={t("configScreen.mediaRoot")}
        onChange={(root) =>
          onChange({ ...value, media: { root: root || "/Travels" } })
        }
        placeholder="/Travels"
        value={value.media?.root ?? "/Travels"}
      />
    </section>
  );
}
