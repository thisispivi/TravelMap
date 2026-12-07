import { findCountry, SiteConfig } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Dispatch, ReactNode, SetStateAction } from "react";

import { StringListField } from "@/shared/components/Fields/Fields";
import { useDataset } from "@/shared/hooks/useDataset";

/**
 * Properties accepted by the UnescoSection component.
 * @property {SiteConfig} value - The settings draft
 * @property {Dispatch<SetStateAction<SiteConfig>>} onChange - Updates the draft
 */
interface UnescoSectionProps {
  value: SiteConfig;
  onChange: Dispatch<SetStateAction<SiteConfig>>;
}

/**
 * UnescoSection component
 * The World Heritage sites seen, listed under each country the dataset has a
 * city in.
 * @component
 * @param {UnescoSectionProps} props - The section props
 * @param {SiteConfig} props.value - The settings draft
 * @param {Dispatch<SetStateAction<SiteConfig>>} props.onChange - Updates the draft
 * @returns {ReactNode} The section
 */
export function UnescoSection({
  value,
  onChange,
}: UnescoSectionProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const dataset = useDataset();
  const visitedCountryIds = [
    ...new Set(dataset.cities.map(({ value: city }) => city.countryId)),
  ].toSorted();

  return (
    <section className="editor-panel">
      <h2 className="editor-panel__legend">{t("configScreen.unescoSites")}</h2>
      <p className="editor-panel__hint">{t("configScreen.unescoSitesHint")}</p>
      {visitedCountryIds.map((countryId) => (
        <StringListField
          key={countryId}
          label={findCountry(countryId)?.name ?? countryId}
          onChange={(sites) =>
            onChange((current) => {
              const unescoSites = { ...(current.unescoSites ?? {}) };
              if (sites.length > 0) unescoSites[countryId] = sites;
              else delete unescoSites[countryId];
              return { ...current, unescoSites };
            })
          }
          value={value.unescoSites?.[countryId]}
        />
      ))}
    </section>
  );
}
