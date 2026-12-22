import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Dialog } from "./Dialog";

describe("Dialog", () => {
  it("opens as a modal named by its title", () => {
    render(
      <Dialog onClose={() => undefined} title="Add place">
        <p>Body</p>
      </Dialog>,
    );

    expect(screen.getByRole("dialog", { name: "Add place" })).toHaveProperty(
      "open",
      true,
    );
  });

  it("closes on Escape", () => {
    const onClose = vi.fn();
    render(
      <Dialog onClose={onClose} title="Add place">
        <p>Body</p>
      </Dialog>,
    );

    fireEvent(screen.getByRole("dialog"), new Event("cancel"));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("stays open on Escape while it cannot close", () => {
    const onClose = vi.fn();
    render(
      <Dialog canClose={false} onClose={onClose} title="Uploading">
        <p>Body</p>
      </Dialog>,
    );

    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(screen.getByRole("dialog"), cancel);

    expect(onClose).not.toHaveBeenCalled();
    expect(cancel.defaultPrevented).toBe(true);
  });

  it("opens again when a repeated Escape closes it while it cannot close", () => {
    const onClose = vi.fn();
    render(
      <Dialog canClose={false} onClose={onClose} title="Uploading">
        <p>Body</p>
      </Dialog>,
    );
    const dialog = screen.getByRole<HTMLDialogElement>("dialog");

    dialog.open = false;
    fireEvent(dialog, new Event("close"));

    expect(onClose).not.toHaveBeenCalled();
    expect(dialog.open).toBe(true);
  });

  it("gives focus back to the control that opened it", () => {
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const { unmount } = render(
      <Dialog onClose={() => undefined} title="Add place">
        <input aria-label="Name" />
      </Dialog>,
    );
    screen.getByRole("textbox").focus();
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it("falls back to the page's heading once that control is gone", () => {
    const { rerender } = render(
      <main>
        <h1 tabIndex={-1}>Trips</h1>
        <button type="button">Delete</button>
      </main>,
    );
    screen.getByRole("button").focus();
    rerender(
      <main>
        <h1 tabIndex={-1}>Trips</h1>
        <button type="button">Delete</button>
        <Dialog onClose={() => undefined} title="Sure?">
          <input aria-label="Name" />
        </Dialog>
      </main>,
    );
    screen.getByRole("textbox").focus();
    rerender(
      <main>
        <h1 tabIndex={-1}>Trips</h1>
      </main>,
    );
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Trips" }),
    );
  });

  it("shows its actions in a strip along its foot", () => {
    render(
      <Dialog
        actions={<button type="button">Save</button>}
        onClose={() => undefined}
        title="Edit"
      >
        <p>Body</p>
      </Dialog>,
    );

    expect(
      screen
        .getByRole("contentinfo")
        .contains(screen.getByRole("button", { name: "Save" })),
    ).toBe(true);
  });
});
