/* @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DatePicker } from "./DatePicker";

/* jsdom lays nothing out, so the panel's resize watch has nothing to report. */
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe(): void {}
    disconnect(): void {}
  },
);

afterEach(cleanup);

describe("DatePicker", () => {
  it("reaches an old date through the year and month grids", async () => {
    const onChange = vi.fn();
    render(<DatePicker label="Start" onChange={onChange} value="2026-10-15" />);

    await userEvent.click(screen.getByRole("button", { name: /^Start/ }));
    await userEvent.click(
      screen.getByRole("button", { name: "datePicker.chooseYear" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "datePicker.previous.years" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "2014" }));
    await userEvent.click(
      screen.getByRole("button", { name: "datePicker.chooseMonth" }),
    );
    const march = new Intl.DateTimeFormat("en-US", { month: "short" }).format(
      new Date(2024, 2, 1),
    );
    await userEvent.click(screen.getByRole("button", { name: march }));
    await userEvent.click(screen.getByRole("button", { name: "Mar 12, 2014" }));

    expect(onChange).toHaveBeenCalledWith("2014-03-12");
  });

  it("is used with the keyboard alone, and gives focus back", async () => {
    const onChange = vi.fn();
    render(<DatePicker label="Start" onChange={onChange} value="2026-10-31" />);
    const trigger = screen.getByRole("button", { name: /^Start/ });

    trigger.focus();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement?.textContent).toBe("31");
    await userEvent.keyboard("{Escape}");
    expect(document.activeElement).toBe(trigger);

    await userEvent.keyboard("{Enter}{ArrowRight}{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("2026-11-08");
    expect(document.activeElement).toBe(trigger);
  });
});
