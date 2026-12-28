/* @vitest-environment jsdom */
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Image } from "@travelmap/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DatasetSnapshot, DocumentWrite } from "@/data/store";

import type { UploadDestination } from "../../lib/uploadQueue";
import { UploadPanel } from "./UploadPanel";

const dataset: DatasetSnapshot = {
  cities: [
    {
      path: "cities/IT/Monza/Monza.json",
      value: {
        coordinates: [9.27, 45.58],
        countryId: "IT",
        id: "Monza",
        name: "Monza",
        timeZone: "Europe/Rome",
      },
    },
  ],
  config: { path: "site.config.json", value: {} },
  photos: [],
  trips: [],
};
let photos: DatasetSnapshot["photos"] = [];
const uploadFile =
  vi.fn<(file: File, destination: UploadDestination) => Promise<Image>>();

vi.mock("@/data/snapshots", () => ({
  snapshotBeforeChange: () => Promise.resolve(),
}));
vi.mock("@/data/store", () => ({
  applyWrites: ([{ path, value }]: DocumentWrite[]) => {
    photos = [{ path, value: value as Image[] }];
    return Promise.resolve();
  },
  getDataset: () => ({ ...dataset, photos }),
}));
vi.mock("../../lib/uploadQueue", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchMediaConfig: () =>
    Promise.resolve({ bunny: false, ffmpeg: false, mediaRoot: "/Travels" }),
  uploadFile: (file: File, destination: UploadDestination) =>
    uploadFile(file, destination),
}));

/**
 * Builds the gallery entry the server would answer with.
 * @param {File} file - The uploaded file
 * @returns {Image} Its entry
 */
function entry(file: File): Image {
  return { height: 1, original: file.name, thumbnail: file.name, width: 1 };
}

/**
 * Renders the panel and returns its file input.
 * @returns {HTMLInputElement} The input
 */
function openPanel(): HTMLInputElement {
  HTMLDialogElement.prototype.showModal = function showModal(): void {
    this.open = true;
  };
  render(
    <UploadPanel
      dataset={dataset}
      onClose={() => undefined}
      onLink={() => undefined}
      visit={{ cityId: "Monza", eDate: "2026-11-09", sDate: "2026-11-05" }}
    />,
  );
  return document.querySelector<HTMLInputElement>('input[type="file"]')!;
}

const first = new File(["a"], "a.jpg", { type: "image/jpeg" });
const second = new File(["b"], "b.jpg", { type: "image/jpeg" });

beforeEach(() => {
  photos = [];
  uploadFile.mockReset();
});
afterEach(cleanup);

describe("UploadPanel", () => {
  it("keeps both batches when the second starts before the first ends", async () => {
    const release: (() => void)[] = [];
    uploadFile.mockImplementation(
      (file) =>
        new Promise((resolve) => release.push(() => resolve(entry(file)))),
    );
    const input = openPanel();
    await userEvent.upload(input, first);
    await userEvent.upload(input, second);

    await waitFor(() => expect(release).toHaveLength(1));
    act(() => release[0]());
    await waitFor(() => expect(release).toHaveLength(2));
    act(() => release[1]());
    await waitFor(() =>
      expect(photos[0]?.value.map(({ original }) => original)).toEqual([
        "a.jpg",
        "b.jpg",
      ]),
    );
  });

  it("sends photos to the folder named after the country", async () => {
    uploadFile.mockImplementation((file) => Promise.resolve(entry(file)));
    await userEvent.upload(openPanel(), first);
    await waitFor(() => expect(uploadFile).toHaveBeenCalled());
    expect(uploadFile.mock.calls[0][1]).toEqual({
      city: "Monza",
      country: "Italy",
      naming: "hash",
      target: "local",
    });
  });

  it("requests stable names when replacement is selected", async () => {
    uploadFile.mockImplementation((file) => Promise.resolve(entry(file)));
    const input = openPanel();
    await userEvent.click(
      screen.getByRole("checkbox", { name: "upload.replace" }),
    );
    await userEvent.upload(input, first);
    await waitFor(() =>
      expect(uploadFile.mock.calls[0]?.[1].naming).toBe("replace"),
    );
  });

  it("adds a failed photo once its retry succeeds", async () => {
    uploadFile
      .mockRejectedValueOnce(new Error("offline"))
      .mockImplementation((file) => Promise.resolve(entry(file)));
    await userEvent.upload(openPanel(), first);
    await userEvent.click(
      await screen.findByRole("button", { hidden: true, name: "upload.retry" }),
    );
    await waitFor(() => expect(photos[0]?.value).toHaveLength(1));
  });
});
