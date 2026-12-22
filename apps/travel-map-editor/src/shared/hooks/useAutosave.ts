import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { useCallback, useEffect, useRef, useState } from "react";

import { hasDocument } from "@/data/store";

import { useToast } from "../components/Toast/Toast";
import { SaveState, useSaveStatus } from "../context/SaveStatus.context";
import { errorText } from "../lib/editorError";

/** The part of the save state a write actually decides. */
type WriteState = "idle" | "saving" | "saved" | "failed";

/**
 * What to keep saved, and how.
 * @property {boolean} isDirty - Whether the value differs from what is on disk
 * @property {() => void} [onSaved] - Called after a successful write
 * @property {string} path - The document being edited, so one deleted meanwhile is not written back
 * @property {() => Promise<void>} save - Writes the current draft
 * @property {unknown} value - The draft, watched so a burst of typing writes once
 */
interface AutosaveInput {
  isDirty: boolean;
  onSaved?: () => void;
  path: string;
  save: () => Promise<void>;
  value: unknown;
}

const AUTOSAVE_DELAY_MS = 800;

/**
 * Persists a value shortly after it stops changing, and immediately when the
 * tab is hidden or the screen closes, so neither loses the last edit.
 * A failed write deliberately leaves the value in place rather than reverting:
 * discarding what the author just typed is worse than showing them a retry.
 * The status is published to `SaveStatusContext` so the navigation reports it
 * for whichever screen is on show; once the screen is gone, a toast does.
 * @param {AutosaveInput} input - What to keep saved, and how
 * @returns {void}
 */
export function useAutosave(input: AutosaveInput): void {
  const { isDirty, value } = input;
  const { t } = useLanguage(["editor"]);
  const { showToast } = useToast();
  const { setStatus } = useSaveStatus();
  const [writeState, setWriteState] = useState<WriteState>("idle");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<unknown>(null);
  const latestRef = useRef({ ...input, showToast, t });
  const isMountedRef = useRef(true);
  const isWritingRef = useRef(false);
  const isQueuedRef = useRef(false);

  /* The latest values, which a timer callback cannot take as dependencies. */
  useEffect(() => {
    latestRef.current = { ...input, showToast, t };
  });

  /*
   * Kept stable on purpose: the debounce and visibility effects below depend
   * on it, and a new function each render would restart the debounce.
   */
  const persist = useCallback(async (): Promise<void> => {
    if (isWritingRef.current) {
      isQueuedRef.current = true;
      return;
    }
    if (!hasDocument(latestRef.current.path)) return;
    isWritingRef.current = true;
    setWriteState("saving");
    try {
      do {
        isQueuedRef.current = false;
        await latestRef.current.save();
      } while (isQueuedRef.current && hasDocument(latestRef.current.path));
      setError(null);
      setSavedAt(new Date());
      setWriteState("saved");
      latestRef.current.onSaved?.();
    } catch (writeError) {
      setError(writeError);
      setWriteState("failed");
      if (!isMountedRef.current)
        latestRef.current.showToast(
          errorText(writeError, latestRef.current.t, "app.saveFailed"),
          "error",
        );
    }
    isWritingRef.current = false;
  }, []);

  /*
   * Rescheduling on every change is the debounce: a keystroke clears the
   * pending timer and starts a new one, so a burst of typing writes once.
   */
  useEffect(() => {
    if (!isDirty) return;
    const timer = setTimeout(() => void persist(), AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isDirty, persist, value]);

  useEffect(() => {
    /**
     * Writes without waiting for the debounce when the tab stops being visible.
     * @returns {void}
     */
    function handleVisibilityChange(): void {
      if (document.visibilityState === "hidden" && isDirty) void persist();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isDirty, persist]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (latestRef.current.isDirty) void persist();
    };
  }, [persist]);

  /*
   * "Pending" is derived rather than stored: it is exactly "dirty and not
   * currently mid-write", so storing it would be a second copy of state the
   * component already has.
   */
  const state: SaveState =
    writeState === "saving" || writeState === "failed"
      ? writeState
      : isDirty
        ? "pending"
        : writeState;
  const retry = useCallback(() => void persist(), [persist]);

  useEffect(() => {
    setStatus({ error, retry, savedAt, state });
    return () => setStatus(null);
  }, [error, retry, savedAt, setStatus, state]);
}
