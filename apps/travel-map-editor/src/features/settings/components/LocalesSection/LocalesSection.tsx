import "./LocalesSection.scss";

import { SiteConfig } from "@travelmap/core";
import { Button } from "@travelmap/ui/components/Button/Button";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Plus, Trash2 } from "lucide-react";
import { Dispatch, ReactNode, SetStateAction, useState } from "react";

import { useConfirm } from "@/shared/components/ConfirmDialog/ConfirmDialog";
import { TextField } from "@/shared/components/Fields/Fields";
import { localeName } from "@/shared/lib/localeName";

/**
 * Properties accepted by the LocalesSection component.
 * @property {SiteConfig} value - The settings draft
 * @property {Dispatch<SetStateAction<SiteConfig>>} onChange - Updates the draft
 */
interface LocalesSectionProps {
  value: SiteConfig;
  onChange: Dispatch<SetStateAction<SiteConfig>>;
}

/**
 * LocalesSection component
 * The locale tags the dataset's translated names are written in, added by
 * typing one and removed after a confirmation.
 * @component
 * @param {LocalesSectionProps} props - The section props
 * @param {SiteConfig} props.value - The settings draft
 * @param {Dispatch<SetStateAction<SiteConfig>>} props.onChange - Updates the draft
 * @returns {ReactNode} The section
 */
export function LocalesSection({
  value,
  onChange,
}: LocalesSectionProps): ReactNode {
  const { t, currLanguage } = useLanguage(["editor"]);
  const { confirm, confirmDialog } = useConfirm();
  const [newLocale, setNewLocale] = useState("");
  const locales = value.locales ?? [];

  /**
   * Adds a locale tag used for translated names across the dataset.
   * @returns {void}
   */
  function addLocale(): void {
    const locale = newLocale.trim();
    if (!locale || locales.includes(locale)) return;
    onChange((current) => ({
      ...current,
      locales: [...(current.locales ?? []), locale],
    }));
    setNewLocale("");
  }

  return (
    <section className="editor-panel">
      {confirmDialog}
      <p className="editor-panel__hint">{t("configScreen.localesHint")}</p>
      {locales.length > 0 ? (
        <ul className="locales-section__tags">
          {locales.map((locale) => (
            <li className="locales-section__tag" key={locale}>
              <span>{localeName(locale, currLanguage)}</span>
              <button
                aria-label={t("configScreen.removeLocale", {
                  locale: localeName(locale, currLanguage),
                })}
                className="locales-section__tag-remove"
                onClick={() =>
                  confirm({
                    confirmLabel: t("confirm.removeLocale.action"),
                    isDanger: true,
                    message: t("confirm.removeLocale.message"),
                    onConfirm: () =>
                      onChange({
                        ...value,
                        locales: locales.filter((entry) => entry !== locale),
                      }),
                    title: t("confirm.removeLocale.title", {
                      locale: localeName(locale, currLanguage),
                    }),
                  })
                }
                type="button"
              >
                <Trash2 aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="locales-section__add">
        <TextField
          label={t("configScreen.addLocale")}
          onChange={setNewLocale}
          placeholder="it-IT"
          value={newLocale}
        />
        <Button onClick={addLocale}>
          <Plus aria-hidden="true" />
          {t("configScreen.add")}
        </Button>
      </div>
    </section>
  );
}
