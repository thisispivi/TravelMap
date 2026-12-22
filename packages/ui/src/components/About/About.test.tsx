import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { About } from "./About";

const date = "2026-11-01T12:00:00.000Z";

it("links the version to its release and names the build", () => {
  const { container, rerender } = render(
    <About commit="abc1234" date={date} version="1.0.0" />,
  );
  expect(
    screen.getAllByRole("link").map((link) => link.getAttribute("href")),
  ).toContain("https://github.com/thisispivi/TravelMap/releases/tag/v1.0.0");
  expect(container.querySelector(".about__build")?.textContent).toBe(
    "v1.0.0 · abc1234 · Nov 1, 2026",
  );

  /* A Docker build has no git, so nobody knows the commit. */
  rerender(<About date={date} version="1.0.0" />);
  expect(container.querySelector(".about__build")?.textContent).toBe(
    "v1.0.0 · Nov 1, 2026",
  );
});
