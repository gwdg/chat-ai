import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  params: { collection: "tester__papers" },
  key: "initial",
  collections: [
    {
      name: "Paper pile",
      collection: "tester/papers",
      owner: "tester",
      role: "owner",
      can_write: true,
      can_manage: true,
      shared: false,
    },
  ],
  loading: false,
  loaded: true,
  error: null,
  access: "available",
  navigate: vi.fn(),
  reload: vi.fn(),
  arcanasEnabled: [],
}));

vi.mock("react-router", () => ({
  useNavigate: () => mocks.navigate,
  useParams: () => mocks.params,
  useSearchParams: () => [mocks.searchParams],
  useLocation: () => ({
    pathname: `/arcana/${mocks.params.collection}`,
    key: mocks.key,
  }),
}));
vi.mock("react-redux", () => ({
  useSelector: (selector) =>
    selector({ user_settings: {}, interface_settings: {} }),
}));
vi.mock("../../hooks/useUpdateModelsData", () => ({
  useUpdateModelsData: () => ({}),
}));
vi.mock("../../hooks/useUpdateUserData", () => ({
  useUpdateUserData: () => ({}),
}));
vi.mock("../../hooks/useSaiaRagAccess", () => ({
  SAIA_RAG_CHECKING: "checking",
  SAIA_RAG_AVAILABLE: "available",
  SAIA_RAG_UNAVAILABLE: "unavailable",
  useSaiaRagAccessWithReload: () => ({
    access: mocks.access,
    reload: mocks.reload,
  }),
}));
vi.mock("../../utils/conversationUtils", () => ({
  getDefaultConversation: () => ({ id: "draft", settings: {}, messages: [] }),
}));
vi.mock("../../workspace/arcanas", () => ({
  // The page segment is `owner__name`; a tab opened from an older link still
  // carries `owner%2Fname`, so both spellings resolve.
  findArcanaCollection: (collections, segment) => {
    let decoded = segment;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      // Keep the raw segment.
    }
    const at = decoded.includes("/") ? -1 : decoded.indexOf("__");
    const reference =
      at < 0 ? decoded : `${decoded.slice(0, at)}/${decoded.slice(at + 2)}`;
    return collections.find((item) => item.collection === reference);
  },
  useArcanas: (enabled = true) => {
    mocks.arcanasEnabled.push(enabled);
    return {
      collections: mocks.collections,
      loading: mocks.loading,
      loaded: mocks.loaded,
      error: mocks.error,
    };
  },
}));
vi.mock("../../components/Sidebar/SidebarWrapper", () => ({
  default: () => <div data-testid="sidebar" />,
}));
vi.mock("../../components/Header/AnnouncementBar", () => ({
  default: () => null,
}));
vi.mock("../../components/Header/Header", () => ({ default: () => null }));
vi.mock("../../components/Footer/CollapsibleFooter", () => ({
  default: () => null,
}));
vi.mock("../../components/Arcana/ArcanaChatPanel", () => ({
  default: ({ collection, fileCount }) => (
    <div data-testid="arcana-chat" data-file-count={fileCount ?? ""}>
      {collection.name}
    </div>
  ),
}));
vi.mock("../../components/Arcana/ArcanaEditorPanel", () => ({
  default: ({ collection, initialTab, focus, expandSignal }) => (
    <div
      data-testid="arcana-editor"
      data-tab={initialTab}
      data-focus={focus ?? ""}
      data-expand-signal={expandSignal ?? 0}
    >
      {collection.name}
    </div>
  ),
}));

vi.mock("../../components/Layout/AppFrame", () => ({
  default: ({ children, rightPanel, overlay }) => (
    <div>
      <div data-testid="app-frame-main">{children}</div>
      <div data-testid="app-frame-right">{rightPanel}</div>
      <div data-testid="app-frame-overlay">{overlay}</div>
    </div>
  ),
}));

import ArcanaPage from "../ArcanaPage";

beforeEach(() => {
  window.localStorage.clear();
  mocks.searchParams = new URLSearchParams();
  mocks.params = { collection: "tester__papers" };
  mocks.key = String(Math.random());
  mocks.collections = [
    {
      name: "Paper pile",
      collection: "tester/papers",
      owner: "tester",
      role: "owner",
      can_write: true,
      can_manage: true,
      shared: false,
    },
  ];
  mocks.loading = false;
  mocks.loaded = true;
  mocks.error = null;
  mocks.access = "available";
  mocks.navigate.mockReset();
  mocks.reload.mockReset();
  mocks.arcanasEnabled = [];
});

describe("ArcanaPage", () => {
  it("waits for the service probe instead of rendering an empty column", () => {
    mocks.access = "checking";
    render(<ArcanaPage />);

    expect(screen.getByText("Loading Arcanas…")).toBeInTheDocument();
    expect(screen.queryByTestId("arcana-chat")).not.toBeInTheDocument();
    expect(screen.queryByTestId("arcana-editor")).not.toBeInTheDocument();
    expect(mocks.arcanasEnabled).not.toContain(true);
  });

  it("says the service is not connected and offers a reload", () => {
    mocks.access = "unavailable";
    render(<ArcanaPage />);

    expect(
      screen.getByText("Not connected to the Arcana service."),
    ).toBeInTheDocument();
    // The collection list is not read from a service that did not answer.
    expect(mocks.arcanasEnabled).not.toContain(true);
    expect(screen.queryByTestId("arcana-chat")).not.toBeInTheDocument();
    expect(screen.queryByTestId("arcana-editor")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect(mocks.reload).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Back to chat" }));
    expect(mocks.navigate).toHaveBeenCalledWith("/chat");
  });

  it("resolves the collection from the older encoded-slash link", () => {
    // Bookmarks from before the segment changed carry `tester%2Fpapers`; the
    // app still has to open them where a web server lets the request through.
    mocks.params = { collection: "tester%2Fpapers" };
    render(<ArcanaPage />);

    expect(screen.getByTestId("arcana-chat")).toHaveTextContent("Paper pile");
  });

  it("puts the chat in the middle and the editor in the shared right panel", () => {
    render(<ArcanaPage />);

    const main = screen.getByTestId("app-frame-main");
    const right = screen.getByTestId("app-frame-right");
    expect(within(main).getByTestId("arcana-chat")).toBeInTheDocument();
    expect(within(main).queryByTestId("arcana-editor")).toBeNull();
    expect(within(right).getByTestId("arcana-editor")).toHaveTextContent(
      "Paper pile",
    );
    // The old in-chat button is gone; the side panel owns its expand control.
    expect(
      document.querySelector('[data-guide="arcana-editor-toggle"]'),
    ).toBeNull();
  });

  it("wears one head panel, not a page bar above the chat", () => {
    render(<ArcanaPage />);

    // The page-kind bar is gone; the Meta chat has no such row either.
    expect(screen.queryByTestId("arcana-page-header")).not.toBeInTheDocument();
    // The count stays off until the editor has read the collection.
    expect(screen.getByTestId("arcana-chat")).toHaveAttribute(
      "data-file-count",
      "",
    );
  });

  it("asks the right panel to unfold for a deep link", () => {
    mocks.searchParams = new URLSearchParams("tab=share&upload=1");
    render(<ArcanaPage />);

    const editor = screen.getByTestId("arcana-editor");
    expect(editor).toHaveAttribute("data-tab", "share");
    expect(editor).toHaveAttribute("data-focus", "upload");
    expect(Number(editor.getAttribute("data-expand-signal"))).toBeGreaterThan(
      0,
    );
  });

  it("does not ask the panel to unfold for a plain collection visit", () => {
    render(<ArcanaPage />);

    expect(screen.getByTestId("arcana-editor")).toHaveAttribute(
      "data-expand-signal",
      "0",
    );
  });

  it("reports a collection that is gone instead of an empty page", () => {
    mocks.collections = [];
    render(<ArcanaPage />);

    expect(
      screen.getByText("This Arcana is not available"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("arcana-chat")).not.toBeInTheDocument();
    expect(screen.queryByTestId("arcana-editor")).not.toBeInTheDocument();
  });
});
