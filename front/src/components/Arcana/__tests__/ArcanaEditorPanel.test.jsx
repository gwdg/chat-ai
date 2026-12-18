import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ArcanaEditorPanel, {
  ARCANA_EDITOR_COLLAPSED_KEY,
  ARCANA_EDITOR_WIDTH_KEY,
} from "../ArcanaEditorPanel";

vi.mock("../ArcanaManager", () => ({
  default: ({ collection, initialTab, focus }) => (
    <div
      data-testid="arcana-manager"
      data-tab={initialTab}
      data-focus={focus ?? ""}
    >
      {collection.name}
    </div>
  ),
}));

const collection = {
  name: "Paper pile",
  collection: "tester/papers",
  owner: "tester",
  role: "owner",
  can_write: true,
  can_manage: true,
  shared: false,
};

const setViewport = (width, height = 900) => {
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

beforeEach(() => {
  setViewport(1440);
  window.localStorage.clear();
});

describe("ArcanaEditorPanel", () => {
  it("renders the collection editor in the shared right side panel", () => {
    render(<ArcanaEditorPanel collection={collection} />);

    const panel = document.querySelector('[data-guide="arcana-editor"]');
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveAttribute("aria-label", "Files and settings");
    expect(panel).toHaveStyle({ width: "520px" });
    expect(screen.getByRole("tab", { name: "Files and settings" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("arcana-manager")).toHaveTextContent(
      "Paper pile",
    );
    expect(localStorage.getItem(ARCANA_EDITOR_WIDTH_KEY)).toBeNull();
  });

  it("remembers its own dragged width, not the Meta panel's", () => {
    const { container } = render(
      <ArcanaEditorPanel collection={collection} />,
    );
    const handle = screen.getByRole("button", {
      name: "Resize the Arcana panel",
    });

    fireEvent.pointerDown(handle, { clientX: 1200 });
    fireEvent.pointerMove(window, { clientX: 1100 });
    expect(container.querySelector("aside")).toHaveStyle({ width: "620px" });
    fireEvent.pointerUp(window, { clientX: 1100 });

    expect(localStorage.getItem(ARCANA_EDITOR_WIDTH_KEY)).toBe("620");
    expect(localStorage.getItem("chatai.meta.changes-width-v2")).toBeNull();
  });

  it("starts folded on a narrow desktop and expands from its rail", () => {
    setViewport(1024);
    render(<ArcanaEditorPanel collection={collection} />);

    expect(screen.queryByTestId("arcana-manager")).toBeNull();
    const expand = screen.getByRole("button", {
      name: "Show files and settings",
    });
    expect(expand).toHaveAttribute("data-guide", "expand-right-side-panel");

    fireEvent.click(expand);

    expect(screen.getByTestId("arcana-manager")).toBeInTheDocument();
    expect(localStorage.getItem(ARCANA_EDITOR_COLLAPSED_KEY)).toBe("false");
  });

  it("keeps the legacy open preference when moving to the shared key", () => {
    localStorage.setItem("chatai.arcana.editor-open", "false");
    render(<ArcanaEditorPanel collection={collection} />);

    expect(localStorage.getItem("chatai.arcana.editor-open")).toBeNull();
    expect(localStorage.getItem(ARCANA_EDITOR_COLLAPSED_KEY)).toBe("true");
    expect(screen.queryByTestId("arcana-manager")).toBeNull();
  });

  it("unfolds on a deep-link signal", () => {
    localStorage.setItem(ARCANA_EDITOR_COLLAPSED_KEY, "true");
    render(<ArcanaEditorPanel collection={collection} expandSignal={1} />);

    expect(screen.getByTestId("arcana-manager")).toBeInTheDocument();
  });

  it("uses the compact header toggle without storing a phone choice", () => {
    setViewport(375, 800);
    localStorage.setItem(ARCANA_EDITOR_COLLAPSED_KEY, "true");
    render(<ArcanaEditorPanel collection={collection} />);

    expect(screen.queryByTestId("arcana-manager")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Show files and settings" }),
    ).toBeNull();

    act(() => {
      window.dispatchEvent(new CustomEvent("chatai:toggle-right-side-panel"));
    });

    expect(screen.getByTestId("arcana-manager")).toBeInTheDocument();
    expect(localStorage.getItem(ARCANA_EDITOR_COLLAPSED_KEY)).toBe("true");
    expect(
      screen.getByRole("button", { name: "Back" }),
    ).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new CustomEvent("chatai:toggle-right-side-panel"));
    });

    expect(screen.queryByTestId("arcana-manager")).toBeNull();
    expect(localStorage.getItem(ARCANA_EDITOR_COLLAPSED_KEY)).toBe("true");
  });
});
