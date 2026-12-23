import "./UnescoSection.scss";

import { findCountry, SiteConfig } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Dispatch, ReactNode, SetStateAction, useState } from "react";

import { SearchField } from "@/shared/components/SearchField/SearchField";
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
  const countries = [
    ...new Set([
      ...dataset.cities.map(({ value: city }) => city.countryId),
      ...Object.keys(value.unescoSites ?? {}),
    ]),
  ]
    .map((id) => ({ id, name: findCountry(id)?.name ?? id }))
    .toSorted((first, second) => first.name.localeCompare(second.name));

  return (
    <div className="unesco-section">
      <SearchField
        label={t("configScreen.unescoSearch")}
        onChange={setQuery}
        value={query}
      />
      {countries.map(({ id: countryId, name }) => (
        <UnescoCountry
          catalogue={SITES[countryId] ?? []}
          key={countryId}
          name={name}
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
    </div>
  );
}
