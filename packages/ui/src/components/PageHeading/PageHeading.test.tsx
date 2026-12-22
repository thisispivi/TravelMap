import { render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { expect, it } from "vitest";

import { PageHeading } from "./PageHeading";

it("names the tab and takes focus only once a screen replaces another", () => {
  document.title = "Travel Map";
  const { rerender, unmount } = render(<PageHeading key="a" name="Trips" />, {
    wrapper: StrictMode,
  });
  expect(document.title).toBe("Trips · Travel Map");
  expect(document.activeElement).toBe(document.body);

  rerender(<PageHeading key="b" name="Places" />);
  expect(document.title).toBe("Places · Travel Map");
  expect(document.activeElement).toBe(
    screen.getByRole("heading", { level: 1, name: "Places" }),
  );

  unmount();
  expect(document.title).toBe("Travel Map");
});

it("leaves focus on a control of its own screen", () => {
  render(
    <div className="panel-frame">
      <PageHeading name="New place" />
      {/* The ref runs before the heading's effect, as autofocus does. */}
      <input aria-label="Name" ref={(input) => input?.focus()} />
    </div>,
  );
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
});
