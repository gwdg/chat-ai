import { fireEvent, render, screen } from "@testing-library/react";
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
  userSettings: {
    experience: {
      level: "advanced",
      manage: { arcanas: true, mcp_servers: true, agents: true },
    },
  },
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
    selector({
      user_settings: mocks.userSettings,
      interface_settings: {},
    }),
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
  default: ({ collection, actions, fileCount }) => (
    <div
      data-testid="arcana-chat"
      data-file-count={fileCount ?? ""}
      data-can-write={String(collection.can_write)}
    >
      {collection.name}
      {actions}
    </div>
  ),
}));
vi.mock("../../components/Arcana/ArcanaEditorPanel", () => ({
  default: ({ collection, initialTab, focus, onClose, readOnly }) => (
    <div
      data-testid="arcana-editor"
      data-tab={initialTab}
      data-focus={focus ?? ""}
      data-can-write={String(collection.can_write)}
      data-read-only={String(readOnly)}
    >
      {collection.name}
      <button type="button" onClick={onClose}>
        Collapse
      </button>
    </div>
  ),
}));

vi.mock("../../components/Layout/AppFrame", () => ({
  default: ({ children }) => <div>{children}</div>,
}));

import ArcanaPage from "../ArcanaPage";

const toggle = () => {
  const button = document.querySelector('[data-guide="arcana-editor-toggle"]');
  if (!button) throw new Error("editor toggle is not rendered");
  return button;
};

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
  mocks.userSettings = {
    experience: {
      level: "advanced",
      manage: { arcanas: true, mcp_servers: true, agents: true },
    },
  };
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

  it("puts the chat in the middle and the editor beside it", () => {
    window.localStorage.setItem("chatai.arcana.editor-open", "true");
    render(<ArcanaPage />);

    expect(screen.getByTestId("arcana-chat")).toBeInTheDocument();
    expect(screen.getByTestId("arcana-editor")).toBeInTheDocument();
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
  });

  it("makes the collection read-only when the experience level cannot edit it", () => {
    window.localStorage.setItem("chatai.arcana.editor-open", "true");
    mocks.userSettings = {
      experience: {
        level: "intermediate",
        manage: { arcanas: false, mcp_servers: false, agents: false },
      },
    };
    render(<ArcanaPage />);

    expect(screen.getByTestId("arcana-chat")).toHaveAttribute(
      "data-can-write",
      "false",
    );
    expect(screen.getByTestId("arcana-editor")).toHaveAttribute(
      "data-read-only",
      "true",
    );
    expect(screen.getByTestId("arcana-editor")).toHaveAttribute(
      "data-can-write",
      "false",
    );
  });

  it("wears one head panel, not a page bar above the chat", () => {
    window.localStorage.setItem("chatai.arcana.editor-open", "true");
    render(<ArcanaPage />);

    // The page-kind bar is gone; the Meta chat has no such row either.
    expect(screen.queryByTestId("arcana-page-header")).not.toBeInTheDocument();
    // Its controls live in the chat's head panel instead.
    expect(screen.getByTestId("arcana-chat")).toContainElement(toggle());
    // The count stays off until the editor has read the collection.
    expect(screen.getByTestId("arcana-chat")).toHaveAttribute(
      "data-file-count",
      "",
    );
  });

  it("collapses and reopens the editor from the header and the panel", () => {
    window.localStorage.setItem("chatai.arcana.editor-open", "true");
    render(<ArcanaPage />);

    fireEvent.click(toggle());
    expect(screen.queryByTestId("arcana-editor")).not.toBeInTheDocument();
    expect(screen.getByTestId("arcana-chat")).toBeInTheDocument();

    fireEvent.click(toggle());
    expect(screen.getByTestId("arcana-editor")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Collapse"));
    expect(screen.queryByTestId("arcana-editor")).not.toBeInTheDocument();
  });

  it("keeps the preference for the next visit", () => {
    window.localStorage.setItem("chatai.arcana.editor-open", "false");
    render(<ArcanaPage />);

    expect(screen.queryByTestId("arcana-editor")).not.toBeInTheDocument();
    fireEvent.click(toggle());
    expect(window.localStorage.getItem("chatai.arcana.editor-open")).toBe(
      "true",
    );
  });

  it("opens the panel for a deep link even when it was closed", () => {
    window.localStorage.setItem("chatai.arcana.editor-open", "false");
    mocks.searchParams = new URLSearchParams("tab=share&upload=1");
    render(<ArcanaPage />);

    const editor = screen.getByTestId("arcana-editor");
    expect(editor).toHaveAttribute("data-tab", "share");
    expect(editor).toHaveAttribute("data-focus", "upload");
  });

  it("reports a collection that is gone instead of an empty page", () => {
    mocks.collections = [];
    render(<ArcanaPage />);

    expect(
      screen.getByText("This Arcana is not available"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("arcana-chat")).not.toBeInTheDocument();
  });
});
