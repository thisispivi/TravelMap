/* @vitest-environment jsdom */
import { act, cleanup, renderHook, screen } from "@testing-library/react";
import { TripJson } from "@travelmap/core";
import { PropsWithChildren, ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/shared/components/Toast/Toast";
import { SaveStatusProvider } from "@/shared/context/SaveStatus.context";

import { useTripWorkspace } from "./Workspace.state";

vi.mock("@/data/store", () => {
  const dataset = {
    cities: [],
    config: { path: "site.config.json", value: {} },
    photos: [],
    trips: [],
  };
  return {
    getDataset: () => dataset,
    hasDocument: () => true,
    saveDocument: () => Promise.resolve(),
    subscribeToDataset: () => () => undefined,
  };
});

const trip: TripJson = {
  eDate: "2026-03-26",
  id: "romania",
  originCityId: "cagliari",
  sDate: "2026-03-26",
  steps: [],
  title: "Romania",
};

/**
 * Providers component
 * Supplies the router, save status, and toasts the workspace hook reads.
 * @component
 * @param {PropsWithChildren} props - The hook's host
 * @param {ReactNode} props.children - The rendered host
 * @returns {ReactNode} The providers around the host
 */
function Providers({ children }: PropsWithChildren): ReactNode {
  return (
    <MemoryRouter>
      <SaveStatusProvider>
        <ToastProvider>{children}</ToastProvider>
      </SaveStatusProvider>
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useTripWorkspace", () => {
  it("keeps a recovered draft across remounts until it is discarded", () => {
    const path = "trips/romania.json";
    const key = `travelmap-editor:draft:${path}`;
    const draft = {
      savedAt: "2026-03-26T14:00:00.000Z",
      value: { ...trip, title: "Recovered" },
    };
    localStorage.setItem(key, JSON.stringify(draft));
    const first = renderHook(() => useTripWorkspace({ path, value: trip }), {
      wrapper: Providers,
    });
    expect(first.result.current.recovered).toEqual(draft);
    first.unmount();
    const { result } = renderHook(
      () => useTripWorkspace({ path, value: trip }),
      {
        wrapper: Providers,
      },
    );
    expect(result.current.recovered).toEqual(draft);
    act(() => result.current.discardRecovered());
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("keeps editing and warns once when the browser refuses the draft backup", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      removeItem: () => undefined,
      setItem: () => {
        throw new DOMException(
          "The quota has been exceeded.",
          "QuotaExceededError",
        );
      },
    });
    const { result } = renderHook(
      () => useTripWorkspace({ path: "trips/romania.json", value: trip }),
      { wrapper: Providers },
    );

    act(() => result.current.update({ ...trip, title: "Romania 2026" }));
    act(() => result.current.update({ ...trip, title: "Romania 2027" }));

    expect(result.current.trip.title).toBe("Romania 2027");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole("alert").textContent).toContain(
      "workspace.draftBackupFailed",
    );
  });
});
