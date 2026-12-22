import "./PhotoImportDialog.scss";

import type { Image } from "@travelmap/core";
import { Button } from "@travelmap/ui/components/Button/Button";
import { Dialog } from "@travelmap/ui/components/Dialog/Dialog";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { classNames } from "@travelmap/ui/lib/classNames";
import { Check, FileUp, X } from "lucide-react";
import { ChangeEvent, ReactNode, useState } from "react";

import { snapshotBeforeChange } from "@/data/snapshots";
import type { DatasetSnapshot } from "@/data/store";
import { applyWrites } from "@/data/store";
import { errorText } from "@/shared/lib/editorError";

import type { ParsedPhotoManifest } from "../../lib/photoManifest";
import {
  manifestKeyFor,
  manifestPathForVisit,
  parseManifest,
  PhotoVisit,
} from "../../lib/photoManifest";
import { youtubeId } from "../../lib/youtubeId";

/** Which stage of the photo import the author is reviewing. */
type Stage = "input" | "review" | "done";

/**
 * PhotoImportDialog component
 * Validates uploader output, resolves its canonical dataset path, collects
 * missing YouTube identifiers, and writes the manifest as one backed-up edit.
 * @component
 * @param {PhotoImportDialogProps} props
 * @param {DatasetSnapshot} props.dataset - Current editor dataset
 * @param {() => void} props.onClose - Dismisses the dialog
 * @param {(photoPath: string) => void} props.onLink - Points the visit at the written manifest
 * @param {PhotoVisit} props.visit - Visit receiving the imported manifest
 * @returns {ReactNode} The photo import dialog
 */
export function PhotoImportDialog({
  dataset,
  onClose,
  onLink,
  visit,
}: PhotoImportDialogProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ParsedPhotoManifest | null>(null);
  const [images, setImages] = useState<Image[]>([]);
  const [stage, setStage] = useState<Stage>("input");
  const [message, setMessage] = useState("");

  const path = manifestPathForVisit(dataset, visit);
  const existing = dataset.photos.find((file) => file.path === path);
  const hasErrors =
    parsed?.problems.some(({ severity }) => severity === "error") ?? false;
  const missingVideoIndexes =
    parsed?.problems.flatMap((problem) =>
      problem.code === "missingOriginal" && problem.index !== undefined
        ? [problem.index]
        : [],
    ) ?? [];
  const visibleProblems =
    parsed?.problems.filter(
      (problem) =>
        problem.code !== "missingOriginal" ||
        problem.index === undefined ||
        !youtubeId(images[problem.index]?.original),
    ) ?? [];
  const hasMissingVideoId = missingVideoIndexes.some(
    (index) => !youtubeId(images[index]?.original),
  );

  /**
   * Reads selected uploader JSON into the paste area for review.
   * @param {ChangeEvent<HTMLInputElement>} event - Native file selection
   * @returns {Promise<void>} Completion once the browser reads the file
   */
  async function handleFile(
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const file = event.target.files?.[0];
    if (file) setText(await file.text());
  }

  /**
   * Validates the current input and opens the resolved-path review.
   * @returns {void}
   */
  function handleReview(): void {
    const result = parseManifest(
      text,
      dataset.config.value.media?.root ?? "/Travels",
    );
    setParsed(result);
    setImages(result.images);
    setMessage("");
    setStage("review");
  }

  /**
   * Adds the YouTube identifier required by an uploader video entry.
   * @param {number} index - Manifest entry position
   * @param {string} original - YouTube id or address, as typed
   * @returns {void}
   */
  function setYoutubeId(index: number, original: string): void {
    setImages((current) =>
      current.map((image, position) =>
        position === index ? { ...image, original, youtube: true } : image,
      ),
    );
  }

  /**
   * Narrows reviewed entries to the complete public manifest shape.
   * @returns {Image[]} The complete entries, fewer than reviewed while an id is missing
   */
  function completedImages(): Image[] {
    return images.flatMap((image) => {
      const original = image.youtube
        ? youtubeId(image.original)
        : image.original?.trim();
      return original ? [{ ...image, original }] : [];
    });
  }

  /**
   * Snapshots the dataset, writes the manifest, and links the stop to it.
   * @returns {Promise<void>} Completion once the manifest is on disk
   */
  async function handleApply(): Promise<void> {
    const complete = completedImages();
    if (hasErrors || complete.length !== images.length) return;
    try {
      await snapshotBeforeChange("before photo manifest import");
      await applyWrites([{ path, value: complete }]);
      onLink(manifestKeyFor(path));
      setStage("done");
    } catch (error) {
      setMessage(errorText(error, t, "photoImport.failed"));
    }
  }

  return (
    <Dialog
      actions={
        <Button onClick={onClose}>
          <X aria-hidden="true" />
          {stage === "done" ? t("common:action.close") : t("editorForm.cancel")}
        </Button>
      }
      className="photo-import-dialog"
      onClose={onClose}
      size="large"
      title={t("photoImport.title")}
    >
      {stage === "input" ? (
        <>
          <p className="editor-panel__hint">{t("photoImport.hint")}</p>
          <label className="editor-field">
            <span className="editor-field__label">
              {t("photoImport.paste")}
            </span>
            <textarea
              className="editor-field__control editor-field__control--area"
              onChange={(event) => setText(event.target.value)}
              rows={10}
              value={text}
            />
          </label>
          <div className="photo-import-dialog__actions">
            <label className="button button--neutral photo-import-dialog__file-button">
              <FileUp aria-hidden="true" />
              {t("photoImport.chooseFile")}
              <input
                accept=".json"
                className="photo-import-dialog__file"
                onChange={handleFile}
                type="file"
              />
            </label>
            <Button
              disabled={!text.trim()}
              onClick={handleReview}
              variant="primary"
            >
              <Check aria-hidden="true" />
              {t("photoImport.review")}
            </Button>
          </div>
        </>
      ) : null}
      {stage === "review" && parsed ? (
        <>
          <dl className="photo-import-dialog__summary">
            <div className="photo-import-dialog__summary-row">
              <dt>{t("photoImport.entries")}</dt>
              <dd>{images.length}</dd>
            </div>
            <div className="photo-import-dialog__summary-row">
              <dt>{t("photoImport.target")}</dt>
              <dd>
                <code>{path}</code>
              </dd>
            </div>
            {existing ? (
              <div className="photo-import-dialog__summary-row">
                <dt>{t("photoImport.existing")}</dt>
                <dd>
                  {t("photoImport.existingEntries", {
                    count: existing.value.length,
                  })}
                </dd>
              </div>
            ) : null}
          </dl>
          {visibleProblems.length > 0 ? (
            <ul
              className={classNames(
                "editor-notice",
                hasErrors ? "editor-notice--error" : "editor-notice--warning",
              )}
            >
              {visibleProblems.map((problem) => (
                <li
                  className="editor-notice__item"
                  key={`${problem.code}-${problem.index ?? "file"}-${problem.path ?? ""}`}
                >
                  {t(`photoImport.problem.${problem.code}`, {
                    path: problem.path,
                    position:
                      problem.index === undefined
                        ? undefined
                        : problem.index + 1,
                    root: dataset.config.value.media?.root ?? "/Travels",
                  })}
                </li>
              ))}
            </ul>
          ) : null}
          {missingVideoIndexes.length > 0 ? (
            <div className="photo-import-dialog__video-fields">
              {missingVideoIndexes.map((index) => (
                <label className="editor-field" key={images[index].thumbnail}>
                  <span className="editor-field__label">
                    {t("photoImport.youtubeId", { position: index + 1 })}
                  </span>
                  <input
                    className="editor-field__control"
                    onChange={(event) =>
                      setYoutubeId(index, event.target.value)
                    }
                    placeholder="dQw4w9WgXcQ"
                    value={images[index]?.original ?? ""}
                  />
                </label>
              ))}
            </div>
          ) : null}
          <div className="photo-import-dialog__actions">
            <Button
              disabled={hasErrors || hasMissingVideoId || images.length === 0}
              onClick={handleApply}
              variant="primary"
            >
              <Check aria-hidden="true" />
              {existing ? t("photoImport.replace") : t("photoImport.import")}
            </Button>
            <Button onClick={() => setStage("input")}>
              {t("common:action.back")}
            </Button>
          </div>
        </>
      ) : null}
      {stage === "done" ? (
        <p className="editor-notice editor-notice--success">
          <span className="editor-notice__item">{t("photoImport.done")}</span>
        </p>
      ) : null}
      <output className="editor-form__message">{message}</output>
    </Dialog>
  );
}

/**
 * Props for PhotoImportDialog.
 * @property {DatasetSnapshot} dataset - Current editor dataset
 * @property {() => void} onClose - Dismisses the dialog
 * @property {(photoPath: string) => void} onLink - Points the visit at the written manifest
 * @property {PhotoVisit} visit - Visit receiving the imported manifest
 */
interface PhotoImportDialogProps {
  dataset: DatasetSnapshot;
  onClose: () => void;
  onLink: (photoPath: string) => void;
  visit: PhotoVisit;
}
