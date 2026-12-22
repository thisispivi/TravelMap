/* @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { TripJson } from "@travelmap/core";
import { ReactNode, useState } from "react";
import { expect, it, vi } from "vitest";

import { useWorkspaceShortcuts } from "./Workspace.shortcuts";

/**
 * Fields component
 * A trip title, which is part of the trip, beside a search, which is not.
 * @param {object} props - The spies
 * @param {() => void} props.onUndo - Spies on undo
 * @returns {ReactNode} The fields
 */
function Fields({ onUndo }: { onUndo: () => void }): ReactNode {
  const [title, setTitle] = useState("");
  const [trip, setTrip] = useState({} as TripJson);
  useWorkspaceShortcuts({ onAddPlace: vi.fn(), onRedo: vi.fn(), onUndo, trip });
  return (
    <>
      <input
        aria-label="Title"
        onChange={(event) => {
          setTitle(event.target.value);
          setTrip({ title: event.target.value } as TripJson);
        }}
        value={title}
      />
      <input aria-label="Search" />
    </>
  );
}

it("undoes the trip's edits, and leaves other typing to the browser", () => {
  const onUndo = vi.fn();
  render(<Fields onUndo={onUndo} />);
  const undo = { ctrlKey: true, key: "z" };

  const title = screen.getByLabelText("Title");
  fireEvent.change(title, { target: { value: "Japan" } });
  fireEvent.keyDown(title, undo);
  expect(onUndo).toHaveBeenCalledTimes(1);

  const search = screen.getByLabelText("Search");
  fireEvent.input(search, { target: { value: "Kyo" } });
  fireEvent.keyDown(search, undo);
  expect(onUndo).toHaveBeenCalledTimes(1);

  fireEvent.keyDown(document.body, undo);
  expect(onUndo).toHaveBeenCalledTimes(2);
});
