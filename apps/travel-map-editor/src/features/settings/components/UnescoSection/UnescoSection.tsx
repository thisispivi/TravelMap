import "./UnescoSection.scss";

import { findCountry, SiteConfig } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Dispatch, ReactNode, SetStateAction, useState } from "react";

import { TextField } from "@/shared/components/Fields/Fields";
import { useDataset } from "@/shared/hooks/useDataset";

import catalogue from "../../lib/unescoSites.json";
import { UnescoCountry } from "./UnescoSection.parts";

const SITES: Readonly<Record<string, readonly string[]>> = catalogue;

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
 * The World Heritage sites seen, ticked off under each country the dataset has
 * a city in or already lists a site for.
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
  const [query, setQuery] = useState("");
  const countryIds = [
    ...new Set([
      ...dataset.cities.map(({ value: city }) => city.countryId),
      ...Object.keys(value.unescoSites ?? {}),
    ]),
  ].toSorted();

  return (
    <section className="editor-panel">
      <h2 className="editor-panel__legend">{t("configScreen.unescoSites")}</h2>
      <p className="editor-panel__hint">{t("configScreen.unescoSitesHint")}</p>
      <TextField
        label={t("configScreen.unescoSearch")}
        onChange={setQuery}
        value={query}
      />
      {countryIds.map((countryId) => (
        <UnescoCountry
          catalogue={SITES[countryId] ?? []}
          key={countryId}
          name={findCountry(countryId)?.name ?? countryId}
          onChange={(sites) =>
            onChange((current) => {
              const unescoSites = { ...(current.unescoSites ?? {}) };
              if (sites.length > 0) unescoSites[countryId] = sites;
              else delete unescoSites[countryId];
              return { ...current, unescoSites };
            })
          }
          query={query}
          visited={value.unescoSites?.[countryId] ?? []}
        />
      ))}
    </section>
  );
}
