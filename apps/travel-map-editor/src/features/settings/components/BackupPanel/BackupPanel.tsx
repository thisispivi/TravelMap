import "./BackupPanel.scss";

import { Button } from "@travelmap/ui/components/Button/Button";
import { SettingsSection } from "@travelmap/ui/components/SettingsSection/SettingsSection";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { Download, RotateCcw, ShieldPlus } from "lucide-react";
import { ReactNode, useEffect, useState } from "react";

import {
  listSnapshots,
  readSnapshot,
  restoreSnapshot,
  takeSnapshot,
} from "@/data/snapshots";
import { useConfirm } from "@/shared/components/ConfirmDialog/ConfirmDialog";
import { useToast } from "@/shared/components/Toast/Toast";
import { errorText } from "@/shared/lib/editorError";

/**
 * Turns a snapshot file name back into something readable.
 * @param {string} name - The stored snapshot name
 * @param {string} locale - Locale the date is written in
 * @returns {string} The local date and time, and the reason it was taken
 */
function describeSnapshot(name: string, locale: string): string {
  const match =
    /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-\d+Z-(.*)\.json$/.exec(name);
  if (!match) return name;
  const [, date, hours, minutes, seconds, reason] = match;
  const takenAt = new Date(`${date}T${hours}:${minutes}:${seconds}Z`);
  const when = takenAt.toLocaleString(locale, {
    dateStyle: "medium",
    hourCycle: "h23",
    timeStyle: "short",
  });
  return `${when}, ${reason?.replace(/-/g, " ")}`;
}

/**
 * BackupPanel component
 * Backup and restore for the authored dataset. This is not a convenience:
 * `data/` is gitignored, so without it nothing anywhere holds a second copy of
 * the author's content, and an accidental delete is permanent.
 * @component
 * @returns {ReactNode} The backup panel
 */
export function BackupPanel(): ReactNode {
  const { t, currLanguage } = useLanguage(["editor"]);
  const { showToast } = useToast();
  const [names, setNames] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const { confirm, confirmDialog } = useConfirm();

  useEffect(() => {
    let isActive = true;
    void listSnapshots()
      .then((stored) => {
        if (isActive) setNames(stored);
      })
      .catch(() => {
        if (isActive) setMessage(t("backup.failed"));
      });
    return () => {
      isActive = false;
    };
  }, [t]);

  /**
   * Writes a snapshot the author asked for and refreshes the list.
   * @returns {Promise<void>} Completion after the write
   */
  async function handleSnapshot(): Promise<void> {
    try {
      await takeSnapshot("manual");
      setNames(await listSnapshots());
      setMessage(t("backup.snapshotTaken"));
      showToast(t("backup.snapshotTaken"));
    } catch (error) {
      const errorMessage = errorText(error, t, "backup.failed");
      setMessage(errorMessage);
      showToast(errorMessage, "error");
    }
  }

  /**
   * Restores a snapshot once the author has confirmed it in the modal.
   * @param {string} name - The snapshot file name
   * @returns {Promise<void>} Completion after every write
   */
  async function handleRestore(name: string): Promise<void> {
    try {
      await restoreSnapshot(await readSnapshot(name));
      setNames(await listSnapshots());
      setMessage(t("backup.restored"));
      showToast(t("backup.restored"));
    } catch (error) {
      const errorMessage = errorText(error, t, "backup.failed");
      setMessage(errorMessage);
      showToast(errorMessage, "error");
    }
  }
  return (
    <SettingsSection title={t("backup.title")}>
      {confirmDialog}
      <p className="editor-panel__hint">{t("backup.hint")}</p>
      <div className="backup-panel__actions">
        <Button onClick={handleSnapshot} variant="primary">
          <ShieldPlus aria-hidden="true" />
          {t("backup.takeSnapshot")}
        </Button>
        {/* The dev server zips data/ itself, so logos travel with the JSON. */}
        <a className="button button--neutral" download href="/__export">
          <Download aria-hidden="true" />
          {t("backup.download")}
        </a>
        <output className="editor-form__message">{message}</output>
      </div>
      {names.length === 0 ? (
        <p className="editor-panel__hint">{t("backup.none")}</p>
      ) : (
        <ul className="backup-panel__list">
          {names.map((name) => (
            <li className="backup-panel__entry" key={name}>
              <span className="backup-panel__name">
                {describeSnapshot(name, currLanguage)}
              </span>
              <Button
                onClick={() =>
                  confirm({
                    confirmLabel: t("backup.confirmRestore"),
                    isDanger: true,
                    message: t("confirm.restore.message"),
                    onConfirm: () => handleRestore(name),
                    title: t("confirm.restore.title", {
                      name: describeSnapshot(name, currLanguage),
                    }),
                  })
                }
              >
                <RotateCcw aria-hidden="true" />
                {t("backup.restore")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
