/* @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { TripJson } from "@travelmap/core";
import { afterEach, expect, it, vi } from "vitest";

import { ImportDialog } from "./ImportDialog";

vi.mock("@/data/snapshots", () => ({
  snapshotBeforeChange: () => Promise.resolve(),
}));
vi.mock("@/data/store", () => {
  const dataset = {
    cities: [],
    config: { path: "site.config.json", value: {} },
    photos: [],
    trips: [],
  };
  return {
    getDataset: () => dataset,
    subscribeToDataset: () => () => undefined,
  };
});

afterEach(cleanup);

it("replaces the open trip's contents without taking the file's id", async () => {
  HTMLDialogElement.prototype.showModal = function showModal(): void {
    this.open = true;
  };
  const open: TripJson = {
    eDate: "2026-03-26",
    id: "open-trip",
    originCityId: "Milan",
    sDate: "2026-03-26",
    steps: [],
    title: "Open",
  };
  const onImported = vi.fn();
  render(
    <ImportDialog
      onClose={() => undefined}
      onImported={onImported}
      trip={open}
    />,
  );
  fireEvent.change(screen.getByRole("textbox"), {
    target: {
      value: JSON.stringify({ ...open, id: "another-trip", title: "Imported" }),
    },
  });
  fireEvent.click(screen.getByRole("button", { name: "import.read" }));
  fireEvent.click(await screen.findByRole("button", { name: "import.apply" }));
  await vi.waitFor(() => expect(onImported).toHaveBeenCalled());
  expect(onImported.mock.calls[0][0]).toMatchObject({
    id: "open-trip",
    title: "Imported",
  });
});
