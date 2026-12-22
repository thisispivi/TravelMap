/* @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DatasetSnapshot } from "@/data/store";

import { CityBackgroundPicker } from "./CityBackgroundPicker";

afterEach(cleanup);

const dataset = {
  photos: [
    {
      path: "photos/a.json",
      value: Array.from({ length: 30 }, (_unused, index) => ({
        original: `/p/${index}.jpg`,
        thumbnail: `/p/${index}t.webp`,
      })),
    },
  ],
  trips: [
    {
      value: {
        steps: [{ cityId: "rome", photoPath: "a", type: "stay" }],
      },
    },
  ],
} as unknown as DatasetSnapshot;

describe("CityBackgroundPicker", () => {
  it("mounts a batch at a time and keeps an outside selection visible", async () => {
    render(
      <CityBackgroundPicker
        cityId="rome"
        dataset={dataset}
        onChange={vi.fn()}
        value={["/elsewhere.jpg"]}
      />,
    );
    const options = () =>
      screen.getAllByRole("button", { name: "cityScreen.usePhoto" });

    expect(options()).toHaveLength(24);
    expect(options()[0].getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(
      screen.getByRole("button", { name: "cityScreen.morePhotos" }),
    );
    expect(options()).toHaveLength(31);
  });
});
