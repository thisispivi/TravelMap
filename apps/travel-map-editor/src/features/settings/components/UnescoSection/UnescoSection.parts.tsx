import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode, useState } from "react";

import { Disclosure } from "@/shared/components/Disclosure/Disclosure";
import { CheckboxField, TextField } from "@/shared/components/Fields/Fields";

import { siteKey } from "../../lib/unescoMatch";

/**
 * Properties accepted by the UnescoCountry component.
 * @property {string[]} catalogue - The country's inscribed sites
 * @property {string} name - Country name
 * @property {(sites: string[]) => void} onChange - Stores the visited sites
 * @property {string} query - Text the site names are filtered by
 * @property {string[]} visited - The stored site names, catalogued or custom
 */
interface UnescoCountryProps {
  catalogue: readonly string[];
  name: string;
  onChange: (sites: string[]) => void;
  query: string;
  visited: readonly string[];
}

/**
 * UnescoCountry component
 * One country's checklist. A stored name that matches no catalogued site is
 * listed as a custom entry, so free text written earlier is never dropped.
 * @component
 * @param {UnescoCountryProps} props - The country, its sites and the draft
 * @returns {ReactNode} The checklist, or nothing when the filter empties it
 */
export function UnescoCountry({
  catalogue,
  name,
  onChange,
  query,
  visited,
}: UnescoCountryProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const [custom, setCustom] = useState("");
  const [choice, setChoice] = useState({ isOpen: false, needle: "" });
  const visitedKeys = new Set(visited.map(siteKey));
  const catalogueKeys = new Set(catalogue.map(siteKey));
  const extras = visited.filter((site) => !catalogueKeys.has(siteKey(site)));
  const needle = siteKey(query);
  const shown = [...catalogue, ...extras].filter((site) =>
    siteKey(site).includes(needle),
  );
  /* A search opens the countries it finds; a press then decides for that search. */
  const isOpen = choice.needle === needle ? choice.isOpen : needle !== "";
  if (needle && shown.length === 0) return null;

  const toggle = (site: string, isVisited: boolean): void => {
    const others = visited.filter((entry) => siteKey(entry) !== siteKey(site));
    onChange(isVisited ? [...others, site] : others);
  };
  const addCustom = (): void => {
    if (custom.trim()) toggle(custom.trim(), true);
    setCustom("");
  };

  return (
    <div className="unesco-country">
      <Disclosure
        isOpen={isOpen}
        onToggle={() => setChoice({ isOpen: !isOpen, needle })}
        summary={
          <span className="unesco-country__name">
            {name}
            <span className="unesco-country__count">
              {t("configScreen.unescoCount", {
                seen: visited.length - extras.length,
                total: catalogue.length,
              })}
              {extras.length > 0
                ? ` ${t("configScreen.unescoCustomCount", { extra: extras.length })}`
                : null}
            </span>
          </span>
        }
      >
        {shown.map((site) => (
          <CheckboxField
            key={site}
            label={site}
            onChange={(isVisited) => toggle(site, isVisited ?? false)}
            value={visitedKeys.has(siteKey(site))}
          />
        ))}
        <div className="unesco-country__custom">
          <TextField
            label={t("configScreen.unescoCustom")}
            onChange={setCustom}
            value={custom}
          />
          <button
            className="button button--neutral"
            onClick={addCustom}
            type="button"
          >
            {t("configScreen.unescoAdd")}
          </button>
        </div>
      </Disclosure>
    </div>
  );
}
