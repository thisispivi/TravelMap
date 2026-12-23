import "./LanguageSection.scss";

import { ReactNode } from "react";

import { useLanguage } from "../../hooks/useLanguage";
import { LOCALE_FLAGS, nativeName, SupportedLocale } from "../../i18n/locale";
import { classNames } from "../../lib/classNames";
import { CountryFlag } from "../CountryFlag/CountryFlag";
import { SettingsSection } from "../SettingsSection/SettingsSection";

/**
 * Properties accepted by the LanguageSection component.
 * @property {readonly SupportedLocale[]} locales - The languages to offer
 */
interface LanguageSectionProps {
  locales: readonly SupportedLocale[];
}

/**
 * LanguageSection component
 * Every language on offer by its own name, as native radio buttons, so arrow keys
 * and screen readers need nothing extra.
 * @component
 * @param {LanguageSectionProps} props - The section props
 * @param {readonly SupportedLocale[]} props.locales - The languages to offer
 * @returns {ReactNode} The language card
 */
export function LanguageSection({ locales }: LanguageSectionProps): ReactNode {
  const { t, currLanguage, changeLanguage } = useLanguage([]);

  return (
    <SettingsSection title={t("common:settings.language.title")}>
      <div
        aria-label={t("common:settings.language.title")}
        className="language-section"
        role="radiogroup"
      >
        {locales.map((locale) => (
          <label
            className={classNames(
              "language-section__option",
              locale === currLanguage && "language-section__option--active",
            )}
            key={locale}
          >
            <input
              checked={locale === currLanguage}
              className="language-section__radio"
              name="settings-language"
              onChange={() => changeLanguage(locale)}
              type="radio"
            />
            <CountryFlag
              className="language-section__flag"
              countryId={LOCALE_FLAGS[locale]}
            />
            <span lang={locale}>{nativeName(locale)}</span>
          </label>
        ))}
      </div>
    </SettingsSection>
  );
}
