import { SiteConfig } from "@travelmap/core";
import { Button } from "@travelmap/ui/components/Button/Button";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Dispatch, ReactNode, SetStateAction, useState } from "react";

import { unusedManifests } from "@/data/dataset";
import { snapshotBeforeChange } from "@/data/snapshots";
import { deleteDocument, getDataset } from "@/data/store";
import { Combobox } from "@/shared/components/Combobox/Combobox";
import { useConfirm } from "@/shared/components/ConfirmDialog/ConfirmDialog";
import { TextField } from "@/shared/components/Fields/Fields";
import { useToast } from "@/shared/components/Toast/Toast";
import { useDataset } from "@/shared/hooks/useDataset";
import { errorText } from "@/shared/lib/editorError";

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

  const { confirm, confirmDialog } = useConfirm();
  const { showToast } = useToast();
  const paths = unusedManifests(useDataset());
  const [selected, setSelected] = useState("");
  const path = paths.includes(selected) ? selected : "";

  async function removeManifest(): Promise<void> {
    try {
      await snapshotBeforeChange("before deleting photo manifest");
      if (!unusedManifests(getDataset()).includes(path)) {
        showToast(t("configScreen.manifestUnavailable"), "error");
        return;
      }
      await deleteDocument(path);
      setSelected("");
      showToast(t("configScreen.manifestDeleted"));
    } catch (error) {
      showToast(errorText(error, t, "editorForm.deleteError"), "error");
    }
  }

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
      <p className="editor-field__hint">{t("configScreen.manifestHint")}</p>
      {paths.length ? (
        <>
          <Combobox
            emptyLabel={t("configScreen.chooseManifest")}
            label={t("configScreen.unusedManifests")}
            onChange={setSelected}
            options={paths.map((value) => ({ label: value, value }))}
            value={path}
          />
          <Button
            disabled={!path}
            onClick={() =>
              confirm({
                confirmLabel: t("configScreen.deleteManifest"),
                isDanger: true,
                message: t("configScreen.confirmManifest", { path }),
                onConfirm: removeManifest,
                title: t("configScreen.deleteManifest"),
              })
            }
            variant="danger"
          >
            {t("configScreen.deleteManifest")}
          </Button>
        </>
      ) : (
        <p>{t("configScreen.noManifests")}</p>
      )}
      {confirmDialog}
    </section>
  );
}
