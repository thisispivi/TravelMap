/* @vitest-environment jsdom */
import { act, cleanup, render, screen } from "@testing-library/react";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "../components/Toast/Toast";
import {
  SaveStatusProvider,
  useSaveStatus,
} from "../context/SaveStatus.context";
import { useAutosave } from "./useAutosave";

let isDocumentThere = true;
vi.mock("@/data/store", () => ({ hasDocument: () => isDocumentThere }));

const save = vi.fn<() => Promise<void>>();

/**
 * Editor component
 * Keeps one value saved.
 * @component
 * @param {{ value: string }} props
 * @param {string} props.value - The draft, unsaved unless it is empty
 * @returns {ReactNode} Nothing
 */
function Editor({ value }: { value: string }): ReactNode {
  useAutosave({ isDirty: value !== "", path: "trips/a.json", save, value });
  return null;
}

/**
 * Status component
 * Shows the published save state and its retry.
 * @component
 * @returns {ReactNode} The state on a button that retries
 */
function Status(): ReactNode {
  const { status } = useSaveStatus();
  return (
    <button onClick={status?.retry} type="button">
      {status?.state ?? "none"}
    </button>
  );
}

/**
 * Builds the providers around an editor, or around none once it has closed.
 * @param {string | null} value - The draft, or null for a closed screen
 * @returns {ReactNode} The tree
 */
function tree(value: string | null): ReactNode {
  return (
    <ToastProvider>
      <SaveStatusProvider>
        {value === null ? null : <Editor value={value} />}
        <Status />
      </SaveStatusProvider>
    </ToastProvider>
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  isDocumentThere = true;
  save.mockReset().mockResolvedValue();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useAutosave", () => {
  it("writes a burst of typing once", async () => {
    const { rerender } = render(tree("a"));
    await act(() => vi.advanceTimersByTimeAsync(500));
    rerender(tree("ab"));
    await act(() => vi.advanceTimersByTimeAsync(500));
    expect(save).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("writes at once when the screen closes", async () => {
    const { rerender } = render(tree("a"));
    await act(async () => rerender(tree(null)));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("does not write back a document deleted meanwhile", async () => {
    const { rerender } = render(tree("a"));
    isDocumentThere = false;
    await act(async () => rerender(tree(null)));
    expect(save).not.toHaveBeenCalled();
  });

  it("reports a write that failed after its screen closed", async () => {
    save.mockRejectedValue(new Error("offline"));
    const { rerender } = render(tree("a"));
    await act(async () => rerender(tree(null)));
    expect(screen.getByRole("alert").textContent).toContain("app.saveFailed");
  });

  it("writes at once when the tab is hidden", async () => {
    render(tree("a"));
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("offers a retry that can succeed after a failure", async () => {
    save.mockRejectedValueOnce(new Error("offline"));
    render(tree("a"));
    await act(() => vi.advanceTimersByTimeAsync(800));
    expect(screen.getByText("failed")).toBeDefined();
    await act(async () => screen.getByText("failed").click());
    expect(save).toHaveBeenCalledTimes(2);
    expect(screen.queryByText("failed")).toBeNull();
  });
});
