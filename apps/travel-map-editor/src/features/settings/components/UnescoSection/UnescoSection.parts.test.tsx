/* @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UnescoCountry } from "./UnescoSection.parts";

afterEach(cleanup);

describe("UnescoCountry", () => {
  it("keeps free-text entries when a catalogued site is ticked", async () => {
    const onChange = vi.fn();
    render(
      <UnescoCountry
        catalogue={["Historic Centre of Vienna"]}
        name="Austria"
        onChange={onChange}
        query=""
        visited={["A place of mine"]}
      />,
    );

    await userEvent.click(screen.getByText("Austria"));
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Historic Centre of Vienna" }),
    );

    expect(onChange).toHaveBeenCalledWith([
      "A place of mine",
      "Historic Centre of Vienna",
    ]);
  });
});
