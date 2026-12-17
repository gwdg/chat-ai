import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import SidebarDrawer from "../SidebarDrawer";

vi.mock("react-redux", () => ({
  useDispatch: () => vi.fn(),
  useSelector: () => true,
}));

const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    writable: true,
    value: height,
  });
};

describe("SidebarDrawer", () => {
  afterEach(() => setViewport(1024, 768));

  it("covers the content area on a phone", () => {
    setViewport(390, 844);
    render(
      <SidebarDrawer>
        <div>sidebar content</div>
      </SidebarDrawer>,
    );

    const drawer = screen.getByText("sidebar content").parentElement;
    expect(drawer).toHaveAttribute("id", "sidebardrawer");
    expect(drawer).toHaveClass("absolute");
    expect(drawer).toHaveClass("inset-y-0");
    expect(drawer).toHaveClass("w-full");
    // The old drawer hard-coded the 56 px header; it now belongs to the content
    // grid, so it fits below whatever the header actually is.
    expect(drawer).not.toHaveClass("top-14");
    expect(drawer).not.toHaveClass("h-[calc(100dvh-3.5rem)]");
  });

  it("is a capped sheet beside the rail on a tablet or small laptop", () => {
    setViewport(1024, 768);
    render(
      <SidebarDrawer>
        <div>sidebar content</div>
      </SidebarDrawer>,
    );

    const drawer = screen.getByText("sidebar content").parentElement;
    expect(drawer).toHaveClass("w-[22rem]");
  });

  it("is full width on a short landscape viewport", () => {
    setViewport(844, 390);
    render(
      <SidebarDrawer>
        <div>sidebar content</div>
      </SidebarDrawer>,
    );

    const drawer = screen.getByText("sidebar content").parentElement;
    expect(drawer).toHaveClass("w-full");
  });
});
