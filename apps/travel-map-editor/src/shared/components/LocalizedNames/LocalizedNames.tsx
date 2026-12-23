import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ChevronRight } from "lucide-react";
import { ReactNode } from "react";
import { Link } from "react-router";

import { locales } from "@/data/dataset";

import { localeName } from "../../lib/localeName";
import { TextField } from "../Fields/Fields";

/**
 * A canonical name with its optional per-locale overrides.
 * @property {string} name - Canonical name
 * @property {Record<string, string>} [nameByLocale] - Locale-specific names
 */
interface LocalizedValue {
  name: string;
  nameByLocale?: Record<string, string>;
}

/**
 * LocalizedNames component
 * Edits the main name plus one field per locale configured for the fork.
 * Only the fields: the panel around them is the caller's.
 * An override is dropped when cleared so the canonical name stays the single
 * source of truth.
 * @component
 * @param {LocalizedNamesProps} props
 * @param {string} props.canonicalHint - Explains what the canonical name is used for
 * @param {string} props.label - What is being named, such as `Title`
 * @param {(names: LocalizedValue) => void} props.onChange - Name update callback
 * @param {LocalizedValue} props.value - Current names
 * @returns {ReactNode} The name inputs
 */
export function LocalizedNames({
  canonicalHint,
  label,
  onChange,
  value,
}: LocalizedNamesProps): ReactNode {
  const { t, currLanguage } = useLanguage(["editor"]);
  const configuredLocales = locales();

  /**
   * Updates one locale override, removing it when the field is cleared.
   * @param {string} locale - Locale tag
   * @param {string} text - New text
   * @returns {void}
   */
  function handleLocaleChange(locale: string, text: string): void {
    const nameByLocale = { ...value.nameByLocale };
    if (text) nameByLocale[locale] = text;
    else delete nameByLocale[locale];
    onChange({
      ...value,
      nameByLocale:
        Object.keys(nameByLocale).length > 0 ? nameByLocale : undefined,
    });
  }
  return (
    <>
      <TextField
        hint={canonicalHint}
        label={label}
        onChange={(name) => onChange({ ...value, name })}
        value={value.name}
      />
      {configuredLocales.length > 0 ? (
        <div className="editor-panel__row">
          {configuredLocales.map((locale) => (
            <TextField
              key={locale}
              label={t("localizedNames.inLanguage", {
                label,
                language: localeName(locale, currLanguage),
              })}
              onChange={(text) => handleLocaleChange(locale, text)}
              value={value.nameByLocale?.[locale] ?? ""}
            />
          ))}
        </div>
      ) : (
        <p className="editor-panel__hint">
          {t("localizedNames.noLocalesBefore")}{" "}
          <Link className="editor-inline-link" to="/site/languages">
            {t("sections.languages")}
            <ChevronRight aria-hidden="true" />
          </Link>
        </p>
      )}
    </>
  );
}

/**
 * Props for LocalizedNames.
 * @property {string} canonicalHint - Explains what the canonical name is used for
 * @property {string} label - What is being named, such as `Title`
 * @property {(names: LocalizedValue) => void} onChange - Name update callback
 * @property {LocalizedValue} value - Current names
 */
interface LocalizedNamesProps {
  canonicalHint: string;
  label: string;
  onChange: (names: LocalizedValue) => void;
  value: LocalizedValue;
}
