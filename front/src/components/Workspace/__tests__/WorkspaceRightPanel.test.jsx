import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation } from "react-router";

import { FilePreviewProvider, useFilePreview } from "../../../context/FilePreviewContext";
import { RIGHT_PANEL_TOGGLE_EVENT } from "../../../utils/rightSidePanel";
import {
  notifyWorkspaceFilesChanged,
  workspaceFileChangeVersion,
} from "../../../workspace/filesChanged";
import WorkspaceRightPanel, { WorkspacePreviewPane } from "../WorkspaceRightPanel";

vi.mock("react-redux", () => ({
  useSelector: (selector) =>
    selector({ user_settings: {}, interface_settings: {} }),
}));

vi.mock("../../../utils/metaTools", () => ({
  getWhatsNew: vi.fn(async () => ""),
}));

vi.mock("../../../db", () => ({
  loadFile: vi.fn(async () => null),
  useFileMeta: () => ({ name: "chat.md", type: "text/markdown", size: 9 }),
  useFile: () => ({ data: null }),
  useFileBase64: () => "",
  useFileContent: () => "from the chat",
}));

const workspaceMocks = vi.hoisted(() => ({
  rows: [{ id: "ws-1", name: "One" }],
}));

vi.mock("../../../db/workspaceDb", () => ({
  useWorkspaceList: () => workspaceMocks.rows,
}));

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));

const previewMocks = vi.hoisted(() => ({ download: vi.fn() }));

// The tree is covered by its own test; here it only has to report a click.
vi.mock("../WorkspaceStorageTree", () => ({
  default: ({ onPreview }) => (
    <>
      <button
        type="button"
        onClick={() =>
          onPreview({
            entry: { name: "notes.txt", mime: "text/plain", size: 5 },
            text: "hello from the files tree",
          })
        }
      >
        notes.txt
      </button>
      <button
        type="button"
        onClick={() =>
          onPreview({
            entry: {
              name: "big.pdf",
              mime: "application/pdf",
              size: 30 * 1024 * 1024,
            },
            tooLarge: true,
            limitBytes: 25 * 1024 * 1024,
            download: previewMocks.download,
          })
        }
      >
        big.pdf
      </button>
    </>
  ),
}));

function OpenChatFile() {
  const { toggleFilePreview } = useFilePreview();
  return (
    <button
      type="button"
      onClick={() => toggleFilePreview({ fileId: "chat-1", name: "chat.md" })}
    >
      open chat file
    </button>
  );
}

const renderPanel = (workspaceIds = ["ws-1"], entries) =>
  render(
    <MemoryRouter {...(entries ? { initialEntries: entries } : {})}>
      <FilePreviewProvider>
        <OpenChatFile />
        <WorkspaceRightPanel
          workspaceIds={workspaceIds}
          userSettings={{}}
          scope={null}
          scopeKey="ws-1"
        />
      </FilePreviewProvider>
    </MemoryRouter>,
  );

describe("WorkspaceRightPanel preview tab", () => {
  beforeEach(() => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1440,
    });
    localStorage.clear();
    localStorage.setItem("chatai.meta.changes-collapsed", "false");
    workspaceMocks.rows = [{ id: "ws-1", name: "One" }];
    previewMocks.download.mockClear();
  });

  it("draws one Files section per workspace only when there are several", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("tab", { name: "Files" }));

    expect(screen.queryAllByTestId("files-workspace-heading")).toHaveLength(0);
  });

  it("shows no Agents tab", () => {
    renderPanel();

    expect(screen.queryByRole("tab", { name: "Agents" })).toBeNull();
  });

  it("places the blue collapse arrow before the first tab and folds the panel", () => {
    renderPanel();

    const collapse = screen.getByRole("button", { name: "Close Sidebar" });
    const firstTab = screen.getByRole("tab", { name: "What's New" });
    expect(collapse).toHaveAttribute("data-guide", "close-right-panel");
    expect(collapse.className).toContain("text-accent");
    expect(collapse.querySelector("svg")?.getAttribute("class")).toContain(
      "lucide-chevron-right",
    );
    expect(
      collapse.compareDocumentPosition(firstTab) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.getByRole("tablist").parentElement.firstElementChild,
    ).toContainElement(collapse);

    fireEvent.click(collapse);

    expect(screen.queryByRole("tablist")).toBeNull();
    expect(localStorage.getItem("chatai.meta.changes-collapsed")).toBe("true");

    fireEvent.click(
      screen.getByRole("button", { name: "Expand right side panel" }),
    );

    expect(screen.getByRole("tablist")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Files" }));
    expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("heads each workspace's files and rules a line between them", () => {
    workspaceMocks.rows = [
      { id: "ws-1", name: "One" },
      { id: "ws-2", name: "Two" },
    ];
    const view = renderPanel(["ws-1", "ws-2"]);
    fireEvent.click(screen.getByRole("tab", { name: "Files" }));

    const headings = screen.getAllByTestId("files-workspace-heading");
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "One",
      "Two",
    ]);
    // Grey, all-capital section labels: the shared heading style of this panel.
    expect(headings[0].className).toContain("uppercase");
    expect(headings[0].className).toContain("text-base-content/45");
    // The first section has no rule above it; each later one does.
    expect(view.container.querySelectorAll("div.h-px.bg-base-300")).toHaveLength(
      1,
    );
  });

  it("shows the Preview tab only once a file is opened, and Back leaves it open", async () => {
    renderPanel();

    expect(
      screen.queryByRole("tab", { name: "Preview" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Files" }));
    fireEvent.click(screen.getByRole("button", { name: "notes.txt" }));

    expect(
      screen.getByRole("tab", { name: "Preview" }),
    ).toHaveAttribute("aria-selected", "true");
    await waitFor(() => {
      expect(screen.getByText("hello from the files tree")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    // Back is navigation, not closing: the tab stays in the strip, just not selected.
    expect(screen.getByRole("tab", { name: "Preview" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    // It can be reopened from the strip, and the file is still there.
    fireEvent.click(screen.getByRole("tab", { name: "Preview" }));
    await waitFor(() => {
      expect(screen.getByText("hello from the files tree")).toBeInTheDocument();
    });
  });

  it("removes the Preview tab only when it is closed with the X", async () => {
    renderPanel();

    fireEvent.click(screen.getByRole("tab", { name: "Files" }));
    fireEvent.click(screen.getByRole("button", { name: "notes.txt" }));
    await waitFor(() => {
      expect(screen.getByText("hello from the files tree")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(
      screen.queryByRole("tab", { name: "Preview" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("explains a too large file and reads it only when Download is clicked", async () => {
    renderPanel();

    fireEvent.click(screen.getByRole("tab", { name: "Files" }));
    fireEvent.click(screen.getByRole("button", { name: "big.pdf" }));

    expect(
      await screen.findByText("This file is too large to preview."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Preview is limited to 25 MB. Download the file to open it."),
    ).toBeInTheDocument();
    // Opening the preview never fetches the file on its own.
    expect(previewMocks.download).not.toHaveBeenCalled();

    fireEvent.click(document.querySelector('[data-guide="preview-download"]'));

    await waitFor(() =>
      expect(previewMocks.download).toHaveBeenCalledTimes(1),
    );
  });

  it("opens a file clicked in the chat in the same tab", async () => {
    renderPanel();

    fireEvent.click(screen.getByRole("button", { name: "open chat file" }));

    expect(
      screen.getByRole("tab", { name: "Preview" }),
    ).toHaveAttribute("aria-selected", "true");
    await waitFor(() => {
      expect(screen.getByText("from the chat")).toBeInTheDocument();
    });
  });

  it("re-reads an open workspace file when a change event arrives", async () => {
    const workspaceId = "ws-live-refresh";
    const refresh = vi.fn(async () => ({
      entry: { name: "notes.txt", mime: "text/plain", size: 12 },
      text: "updated text",
    }));
    const request = {
      entry: { name: "notes.txt", mime: "text/plain", size: 8 },
      text: "old text",
      key: "ws-live-refresh|root|/notes.txt#1",
      live: {
        storageId: workspaceId,
        path: "/notes.txt",
        refresh,
        version: workspaceFileChangeVersion(workspaceId, "/notes.txt"),
      },
    };

    render(<WorkspacePreviewPane request={request} onClose={vi.fn()} />);
    expect(screen.getByText("old text")).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();

    act(() => {
      notifyWorkspaceFilesChanged(workspaceId, {
        path: "/notes.txt",
        kind: "modify",
      });
    });

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByText("updated text")).toBeInTheDocument(),
    );
    expect(screen.queryByText("old text")).not.toBeInTheDocument();
  });

  it("catches up an open preview that mounts after its file changed", async () => {
    const workspaceId = "ws-live-remount";
    const version = workspaceFileChangeVersion(workspaceId, "/late.md");
    notifyWorkspaceFilesChanged(workspaceId, {
      path: "/late.md",
      kind: "modify",
    });
    const refresh = vi.fn(async () => ({
      entry: { name: "late.md", mime: "text/markdown", size: 5 },
      text: "late!",
    }));
    const request = {
      entry: { name: "late.md", mime: "text/markdown", size: 8 },
      text: "initial",
      key: "ws-live-remount|root|/late.md#1",
      live: {
        storageId: workspaceId,
        path: "/late.md",
        refresh,
        version,
      },
    };

    render(<WorkspacePreviewPane request={request} onClose={vi.fn()} />);
    expect(screen.getByText("initial")).toBeInTheDocument();

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByText("late!")).toBeInTheDocument(),
    );
  });
});

describe("WorkspaceRightPanel opening tab", () => {
  const narrowWindow = () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1024,
    });
    localStorage.removeItem("chatai.meta.changes-collapsed");
  };

  beforeEach(() => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1440,
    });
    localStorage.clear();
    localStorage.setItem("chatai.meta.changes-collapsed", "false");
    workspaceMocks.rows = [{ id: "ws-1", name: "One" }];
  });

  it("lands on the Files tab instead of What's New", () => {
    renderPanel();

    expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "What's New" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByRole("button", { name: "notes.txt" })).toBeInTheDocument();
  });

  it("unfolds the rail when the arrival asked for the panel", () => {
    narrowWindow();
    renderPanel(
      ["ws-1"],
      [{ pathname: "/workspace/ws-1", state: { openWorkspacePanel: true } }],
    );

    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // Unfolding is part of the arrival, not a change of the stored preference.
    expect(localStorage.getItem("chatai.meta.changes-collapsed")).toBeNull();
  });

  it("keeps the user's rail on a plain arrival", () => {
    narrowWindow();
    renderPanel(["ws-1"], [{ pathname: "/workspace/ws-1" }]);

    expect(screen.queryByRole("tablist")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Expand right side panel" }),
    ).toBeInTheDocument();
  });

  it("spends the intent on its own arrival, so a reload keeps the rail", async () => {
    const StateProbe = () => (
      <span data-testid="router-state">
        {JSON.stringify(useLocation().state?.openWorkspacePanel)}
      </span>
    );
    narrowWindow();
    render(
      <MemoryRouter
        initialEntries={[
          { pathname: "/workspace/ws-1", state: { openWorkspacePanel: true } },
        ]}
      >
        <FilePreviewProvider>
          <WorkspaceRightPanel
            workspaceIds={["ws-1"]}
            userSettings={{}}
            scope={null}
            scopeKey="ws-1"
          />
          <StateProbe />
        </FilePreviewProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("tablist")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId("router-state")).toHaveTextContent("false"),
    );
    expect(screen.getByRole("tablist")).toBeInTheDocument();
  });
});

describe("WorkspaceRightPanel on a compact screen", () => {
  const compact = () => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 390,
    });
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      writable: true,
      value: 844,
    });
  };

  beforeEach(() => {
    compact();
    localStorage.clear();
    workspaceMocks.rows = [{ id: "ws-1", name: "One" }];
  });

  afterEach(() => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1024,
    });
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      writable: true,
      value: 768,
    });
  });

  it("does not unfold on a sidebar arrival, so the chat comes first", () => {
    renderPanel(
      ["ws-1"],
      [{ pathname: "/workspace/ws-1", state: { openWorkspacePanel: true } }],
    );

    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("ignores an expanded preference stored on another device class", () => {
    localStorage.setItem("chatai.meta.changes-collapsed", "false");

    renderPanel();

    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("opens full width with the close arrow before the tabs", async () => {
    renderPanel();

    act(() => {
      window.dispatchEvent(new CustomEvent(RIGHT_PANEL_TOGGLE_EVENT));
    });

    expect(await screen.findByRole("tablist")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Close Sidebar" }),
    ).toBeInTheDocument();
    // The full-width layer is not resizable.
    expect(
      screen.queryByRole("button", { name: "Resize right side panel" }),
    ).toBeNull();
  });
});
