import { Issue, TripJson, TripJsonSchema, validateTrip } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import {
  readStoredJson,
  removeStoredItem,
  writeStoredString,
} from "@travelmap/ui/lib/storage";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { z } from "zod";

import { photoCounts } from "@/data/dataset";
import { DataFile, saveDocument } from "@/data/store";
import { useToast } from "@/shared/components/Toast/Toast";
import { useAutosave } from "@/shared/hooks/useAutosave";
import { useDataset } from "@/shared/hooks/useDataset";
import { isSameJson, isUnsaved } from "@/shared/lib/jsonEquality";

import { commit, createHistory, redo, undo } from "../../lib/history";

/**
 * What the story and the map are pointed at: the trip itself, or one step,
 * optionally narrowed to a day trip and a leg inside it.
 */
export type Selection =
  | { kind: "trip" }
  | { kind: "step"; index: number; outing?: number; leg?: number };

/** A draft found in local storage that is newer than the file on disk. */
const RecoveredDraftSchema = z.strictObject({
  savedAt: z.iso.datetime(),
  value: TripJsonSchema,
});

/** A draft found in local storage that is newer than the file on disk. */
type RecoveredDraft = z.infer<typeof RecoveredDraftSchema>;

/**
 * Everything one trip workspace needs, as one contract.
 * @property {TripJson} trip - The working draft
 * @property {Issue[]} issues - Live validation for the draft
 * @property {Selection} selection - What every pane is pointed at
 * @property {(selection: Selection) => void} select - Moves the selection
 * @property {(next: TripJson, isMergeable?: boolean) => void} update - Commits an edit
 * @property {() => void} undoEdit - Steps one edit backwards
 * @property {() => void} redoEdit - Steps one edit forwards
 * @property {boolean} canUndo - Whether there is anything to undo
 * @property {boolean} canRedo - Whether there is anything to redo
 * @property {RecoveredDraft | null} recovered - An unsaved draft from a past session
 * @property {() => void} restoreRecovered - Adopts the recovered draft
 * @property {() => void} discardRecovered - Throws the recovered draft away
 */
export interface UseTripWorkspaceReturn {
  trip: TripJson;
  issues: Issue[];
  selection: Selection;
  select: (selection: Selection) => void;
  update: (next: TripJson, isMergeable?: boolean) => void;
  undoEdit: () => void;
  redoEdit: () => void;
  canUndo: boolean;
  canRedo: boolean;
  recovered: RecoveredDraft | null;
  restoreRecovered: () => void;
  discardRecovered: () => void;
}

const RECOVERY_PREFIX = "travelmap-editor:draft:";

/**
 * Reads a draft left behind by a session that ended before its last write.
 * @param {string} path - Dataset-relative path of the trip
 * @param {TripJson} onDisk - What the file currently holds
 * @returns {RecoveredDraft | null} The draft, when it differs from disk
 */
function readRecovered(path: string, onDisk: TripJson): RecoveredDraft | null {
  const stored = readStoredJson(`${RECOVERY_PREFIX}${path}`);
  if (stored === undefined) return null;

  const draft = RecoveredDraftSchema.safeParse(stored);
  /* A corrupt or outdated draft must never stop the editor from opening. */
  if (!draft.success) return null;
  if (isSameJson(draft.data.value, onDisk)) return null;
  return draft.data;
}

/**
 * Encodes a selection compactly enough to live in a query string, so a
 * validation issue can be linked to rather than only described.
 * @param {Selection} selection - The selection to encode
 * @returns {string} The query value
 */
function encodeSelection(selection: Selection): string {
  if (selection.kind === "trip") return "trip";
  return `step:${[selection.index, selection.outing ?? "", selection.leg ?? ""].join(":")}`;
}

/**
 * Reads a selection back out of a query string.
 * @param {string | null} value - The query value
 * @returns {Selection} The decoded selection, defaulting to the trip
 */
function decodeSelection(value: string | null): Selection {
  const match = /^step:(\d+)(?::(\d*))?(?::(\d*))?$/.exec(value ?? "");
  if (!match) return { kind: "trip" };
  const [, index, outing, leg] = match;
  return {
    index: Number(index),
    kind: "step",
    ...(outing ? { outing: Number(outing) } : {}),
    ...(leg ? { leg: Number(leg) } : {}),
  };
}

/**
 * Owns one trip's draft, its history, its autosave, and its selection.
 * The draft is the single writer: the rail, the map, and the inspector all
 * render from it and all edit through `update`, which is what keeps the three
 * panes from drifting apart the way separate component state would.
 * @param {DataFile<TripJson>} file - The trip document being edited
 * @param {() => void} [onSaved] - Called after a successful disk write
 * @returns {UseTripWorkspaceReturn} The workspace contract
 */
export function useTripWorkspace(
  file: DataFile<TripJson>,
  onSaved?: () => void,
): UseTripWorkspaceReturn {
  const dataset = useDataset();
  const { t } = useLanguage(["editor"]);
  const { showToast } = useToast();
  const hasWarnedBackup = useRef(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [history, setHistory] = useState(() => createHistory(file.value));
  const [recovered, setRecovered] = useState(() =>
    readRecovered(file.path, file.value),
  );

  const trip = history.present;
  const isDirty = isUnsaved(file.path, trip, file.value);
  const selection = decodeSelection(searchParams.get("sel"));

  useAutosave({
    isDirty,
    onSaved,
    path: file.path,
    save: () => saveDocument(file.path, trip),
    value: trip,
  });

  const cities = new Map(dataset.cities.map(({ value }) => [value.id, value]));
  const issues = validateTrip(
    trip,
    { cities, photoCounts: photoCounts(dataset) },
    file.path,
  );

  useEffect(() => {
    if (recovered) return;
    if (!isDirty) {
      removeStoredItem(`${RECOVERY_PREFIX}${file.path}`);
      return;
    }
    const isBackedUp = writeStoredString(
      `${RECOVERY_PREFIX}${file.path}`,
      JSON.stringify({ savedAt: new Date().toISOString(), value: trip }),
    );
    /* Autosave still runs; only the copy that survives a crashed tab is lost. */
    if (!isBackedUp && !hasWarnedBackup.current) {
      hasWarnedBackup.current = true;
      showToast(t("workspace.draftBackupFailed"), "error");
    }
  }, [file.path, isDirty, recovered, showToast, t, trip]);

  /**
   * Records an edit and, unless it merges, gives it its own undo step.
   * @param {TripJson} next - The edited trip
   * @param {boolean} [isMergeable] - Whether to fold it into the last step
   * @returns {void}
   */
  function update(next: TripJson, isMergeable = false): void {
    setHistory((current) => commit(current, next, isMergeable));
  }

  /**
   * Points every pane at something else, keeping it in the URL so the state
   * survives a refresh and can be shared.
   * @param {Selection} next - The new selection
   * @returns {void}
   */
  function select(next: Selection): void {
    setSearchParams(
      (params) => {
        const updated = new URLSearchParams(params);
        updated.set("sel", encodeSelection(next));
        return updated;
      },
      { replace: true },
    );
  }

  /**
   * Adopts the draft recovered from a previous session.
   * @returns {void}
   */
  function restoreRecovered(): void {
    if (!recovered) return;
    setHistory((current) => commit(current, recovered.value));
    setRecovered(null);
  }

  /**
   * Discards the recovered draft and keeps what is on disk.
   * @returns {void}
   */
  function discardRecovered(): void {
    removeStoredItem(`${RECOVERY_PREFIX}${file.path}`);
    setRecovered(null);
  }

  return {
    canRedo: history.future.length > 0,
    canUndo: history.past.length > 0,
    discardRecovered,
    issues,
    recovered,
    redoEdit: () => setHistory(redo),
    restoreRecovered,
    select,
    selection,
    trip,
    undoEdit: () => setHistory(undo),
    update,
  };
}
