import { SiteConfig } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Dispatch, ReactNode, SetStateAction } from "react";

import { Combobox, MultiCombobox } from "@/shared/components/Combobox/Combobox";
import { useDataset } from "@/shared/hooks/useDataset";
import { cityOptions, countryOptions } from "@/shared/lib/placeOptions";

/**
 * Properties accepted by the CityRolesSection component.
 * @property {SiteConfig} value - The settings draft
 * @property {Dispatch<SetStateAction<SiteConfig>>} onChange - Updates the draft
 */
interface CityRolesSectionProps {
  value: SiteConfig;
  onChange: Dispatch<SetStateAction<SiteConfig>>;
}

/**
 * CityRolesSection component
 * Which cities are home, former homes and future destinations, and the
 * country whose passport the site's passport page is made in.
 * @component
 * @param {CityRolesSectionProps} props - The section props
 * @param {SiteConfig} props.value - The settings draft
 * @param {Dispatch<SetStateAction<SiteConfig>>} props.onChange - Updates the draft
 * @returns {ReactNode} The section
 */
export function CityRolesSection({
  value,
  onChange,
}: CityRolesSectionProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const cities = cityOptions(useDataset());

  return (
    <section className="editor-panel">
      <h2 className="editor-panel__legend">{t("configScreen.cityRoles")}</h2>
      <Combobox
        emptyLabel={t("configScreen.none")}
        label={t("configScreen.homeCity")}
        onChange={(homeCityId) =>
          onChange({ ...value, homeCityId: homeCityId || null })
        }
        options={cities}
        value={value.homeCityId ?? ""}
      />
      <Combobox
        emptyLabel={t("configScreen.none")}
        hint={t("configScreen.nationalityHint")}
        label={t("configScreen.nationality")}
        onChange={(nationality) =>
          onChange({ ...value, nationality: nationality || undefined })
        }
        options={countryOptions()}
        value={value.nationality ?? ""}
      />
      <div className="editor-panel__row">
        <MultiCombobox
          label={t("configScreen.formerHomes")}
          onChange={(livedCityIds) => onChange({ ...value, livedCityIds })}
          options={cities}
          value={value.livedCityIds ?? []}
        />
        <MultiCombobox
          label={t("configScreen.futureCities")}
          onChange={(futureCityIds) => onChange({ ...value, futureCityIds })}
          options={cities}
          value={value.futureCityIds ?? []}
        />
      </div>
    </section>
  );
}
