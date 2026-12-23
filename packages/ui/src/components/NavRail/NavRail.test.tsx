import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MapPin, Route } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { NavRail } from "./NavRail";

const ITEMS = [
  { href: "/trips", icon: Route, id: "trips", label: "Trips" },
  { href: "/places", icon: MapPin, id: "places", label: "Places" },
];

const SETTINGS = {
  href: "/settings",
  isActive: false,
  label: "Settings",
  onSelect: () => undefined,
};

describe("NavRail", () => {
  it("marks the tab of the page on screen as current", () => {
    render(
      <NavRail
        activeId="places"
        items={ITEMS}
        logoLabel="Home"
        onLogo={() => undefined}
        onSelect={() => undefined}
        settings={SETTINGS}
      />,
    );

    expect(screen.getByRole("link", { name: "Places" })).toHaveProperty(
      "ariaCurrent",
      "page",
    );
    expect(screen.getByRole("link", { name: "Trips" })).toHaveProperty(
      "ariaCurrent",
      null,
    );
  });

  it("opens the tab that is pressed", async () => {
    const onSelect = vi.fn();
    render(
      <NavRail
        activeId="trips"
        items={ITEMS}
        logoLabel="Home"
        onLogo={() => undefined}
        onSelect={onSelect}
        settings={SETTINGS}
      />,
    );

    await userEvent.click(screen.getByRole("link", { name: "Places" }));

    expect(onSelect).toHaveBeenCalledWith("places");
  });

  it("leaves a press with Ctrl held to the browser, which opens a new tab", () => {
    const onSelect = vi.fn();
    render(
      <NavRail
        activeId="trips"
        items={ITEMS}
        logoLabel="Home"
        onLogo={() => undefined}
        onSelect={onSelect}
        settings={SETTINGS}
      />,
    );

    fireEvent.click(screen.getByRole("link", { name: "Places" }), {
      ctrlKey: true,
    });

    expect(onSelect).not.toHaveBeenCalled();
  });

  it("leaves the logo out of the phone's tab bar", () => {
    render(
      <NavRail
        activeId="trips"
        isCompact
        items={ITEMS}
        logoLabel="Home"
        onLogo={() => undefined}
        onSelect={() => undefined}
        settings={SETTINGS}
      />,
    );

    expect(screen.queryByRole("button", { name: "Home" })).toBeNull();
  });

  it("marks the settings as current at the rail's foot", () => {
    render(
      <NavRail
        activeId={undefined}
        items={ITEMS}
        logoLabel="Home"
        onLogo={() => undefined}
        onSelect={() => undefined}
        settings={{ ...SETTINGS, isActive: true }}
      />,
    );

    expect(screen.getByRole("link", { name: "Settings" })).toHaveProperty(
      "ariaCurrent",
      "page",
    );
  });
});
