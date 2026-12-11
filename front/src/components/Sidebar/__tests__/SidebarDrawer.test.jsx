import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SidebarDrawer from "../SidebarDrawer";

vi.mock("react-redux", () => ({
  useDispatch: () => vi.fn(),
  useSelector: () => true,
}));

describe("SidebarDrawer", () => {
  it("starts below the mobile header and keeps the header row usable", () => {
    render(
      <SidebarDrawer>
        <div>sidebar content</div>
      </SidebarDrawer>,
    );

    const drawer = screen.getByText("sidebar content").parentElement;
    expect(drawer).toHaveAttribute("id", "sidebardrawer");
    expect(drawer).toHaveClass("top-14");
    expect(drawer).toHaveClass("h-[calc(100dvh-3.5rem)]");
    expect(drawer).not.toHaveClass("top-0");
  });
});
