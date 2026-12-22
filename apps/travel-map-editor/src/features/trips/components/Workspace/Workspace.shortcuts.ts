import { TripJson } from "@travelmap/core";
import { useEffect, useRef } from "react";

/**
 * What the workspace's shortcuts act on.
 * @property {TripJson} trip - The current draft
 * @property {() => void} onAddPlace - Adds a place, on N
 * @property {() => void} onUndo - Takes back the last trip edit
 * @property {() => void} onRedo - Repeats the last edit taken back
 */
interface WorkspaceShortcuts {
  trip: TripJson;
  onAddPlace: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

/**
 * Wires the editing shortcuts that have no on-screen equivalent worth reaching
 * for mid-keystroke. Undo belongs to the trip, except in a field whose text is
 * not part of it, such as a search, where the browser takes back the typing.
 * They rest while a dialog is open over the trip.
 * @param {WorkspaceShortcuts} shortcuts - The draft and what each shortcut does
 * @returns {void}
 */
export function useWorkspaceShortcuts(shortcuts: WorkspaceShortcuts): void {
  const latestRef = useRef(shortcuts);
  const typedRef = useRef<{ target: EventTarget | null; trip: TripJson }>(null);

  useEffect(() => {
    latestRef.current = shortcuts;
  });

  useEffect(() => {
    /**
     * Remembers the trip as it was when text was last typed, and where.
     * @param {Event} event - The typing
     * @returns {void}
     */
    function handleInput(event: Event): void {
      typedRef.current = { target: event.target, trip: latestRef.current.trip };
    }

    /**
     * Runs a shortcut.
     * @param {KeyboardEvent} event - The key press
     * @returns {void}
     */
    function handleKeyDown(event: KeyboardEvent): void {
      const { onAddPlace, onRedo, onUndo, trip } = latestRef.current;
      const { target } = event;
      if (
        !(target instanceof HTMLElement) ||
        document.querySelector("dialog[open]")
      )
        return;
      const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
      const key = event.key.toLowerCase();
      if (!(event.ctrlKey || event.metaKey)) {
        if (key !== "n" || isTyping) return;
        event.preventDefault();
        onAddPlace();
        return;
      }
      if (key !== "z") return;
      const typed = typedRef.current;
      if (isTyping && typed?.target === target && typed.trip === trip) return;
      event.preventDefault();
      if (event.shiftKey) onRedo();
      else onUndo();
    }

    window.addEventListener("input", handleInput, true);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("input", handleInput, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);
}
