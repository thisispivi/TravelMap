/* @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";

import { ScreenBoundary } from "./ScreenBoundary";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("replaces a screen that throws with a message, and renders it again on request", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  let isBroken = true;

  /**
   * Screen component
   * Fails to render until it is repaired.
   * @component
   * @returns {ReactNode} The repaired screen
   */
  function Screen(): ReactNode {
    if (isBroken) throw new Error("secret detail");
    return <p>Repaired</p>;
  }

  render(
    <MemoryRouter>
      <ScreenBoundary>
        <Screen />
      </ScreenBoundary>
    </MemoryRouter>,
  );
  expect(screen.getByRole("alert").textContent).toContain("app.crashed");
  expect(screen.queryByText(/secret detail/)).toBeNull();

  isBroken = false;
  await userEvent.click(screen.getByRole("button", { name: "app.tryAgain" }));
  expect(screen.getByText("Repaired")).toBeDefined();
});
