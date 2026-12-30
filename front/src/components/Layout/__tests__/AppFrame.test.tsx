import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  isCompact: false,
  rightPanelOpen: false,
}));

vi.mock("../../../hooks/usePanelLayout", () => ({
  usePanelLayout: () => ({
    isCompact: mocks.isCompact,
    sheetFullWidth: mocks.isCompact,
  }),
}));
vi.mock("../../../hooks/useRightPanelOpen", () => ({
  useRightPanelOpen: () => mocks.rightPanelOpen,
}));
vi.mock("../../Header/Header", () => ({
  default: ({ showModelSelector, headerTitle }: any) => (
    <div
      data-testid="header-mock"
      data-model-selector={String(showModelSelector)}
    >
      {headerTitle}
    </div>
  ),
}));
vi.mock("../../Header/AnnouncementBar", () => ({ default: () => null }));
vi.mock("../../Sidebar/SidebarWrapper", () => ({ default: () => null }));
vi.mock("../../Footer/CollapsibleFooter", () => ({ default: () => null }));
vi.mock("../../SettingsPanel/TourManager", () => ({ default: () => null }));
vi.mock("../../../config/deployment", () => ({
  isFeatureEnabled: () => false,
}));

import AppFrame from "../AppFrame";

describe("AppFrame", () => {
  it("keeps the content and the panel side by side when not compact", () => {
    mocks.isCompact = false;
    mocks.rightPanelOpen = true;
    render(
      <AppFrame localState={{}} setLocalState={() => {}} rightPanel={<div>files</div>}>
        <div>chat</div>
      </AppFrame>,
    );

    expect(screen.getByText("chat")).toBeInTheDocument();
    expect(screen.getByText("files")).toBeInTheDocument();
  });

  it("gives a compact screen one panel at a time", () => {
    mocks.isCompact = true;
    mocks.rightPanelOpen = true;
    render(
      <AppFrame localState={{}} setLocalState={() => {}} rightPanel={<div>files</div>}>
        <div>chat</div>
      </AppFrame>,
    );

    expect(screen.queryByText("chat")).toBeNull();
    expect(screen.getByText("files")).toBeInTheDocument();
  });

  it("exposes header, main and a skip link", () => {
    mocks.isCompact = false;
    mocks.rightPanelOpen = false;
    render(
      <AppFrame localState={{}} setLocalState={() => {}}>
        <div>chat</div>
      </AppFrame>,
    );

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(
      screen.getByRole("link", { name: "Skip to main content" }),
    ).toHaveAttribute("href", "#main-content");
  });

  it("shows a page title in the compact bar when the model selector is hidden", () => {
    mocks.isCompact = true;
    mocks.rightPanelOpen = false;
    render(
      <AppFrame
        localState={{}}
        setLocalState={() => {}}
        showModelSelector={false}
        headerTitle="Mobile Agent"
      >
        <div>chat</div>
      </AppFrame>,
    );

    const header = screen.getByTestId("header-mock");
    expect(header).toHaveAttribute("data-model-selector", "false");
    expect(header).toHaveTextContent("Mobile Agent");
  });

  it("does not hide the content for a stale open state without a panel", () => {
    mocks.isCompact = true;
    mocks.rightPanelOpen = true;
    render(
      <AppFrame localState={{}} setLocalState={() => {}} rightPanel={null}>
        <div>chat</div>
      </AppFrame>,
    );

    expect(screen.getByText("chat")).toBeInTheDocument();
  });
});
