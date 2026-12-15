import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import MetaChangesPanel from "../MetaChangesPanel";
import { getWhatsNew } from "../../../utils/metaTools";

vi.mock("../../../utils/metaTools", () => ({
  getWhatsNew: vi.fn(async () => "Scoped session result"),
}));

vi.mock("../../../hooks/useMetaChatSend", () => ({
  META_LAST_CHECK_KEY: "chatai.meta.last-check",
  META_LAST_CHECK_RESULT_KEY: "chatai.meta.last-check-result",
}));

const setViewportWidth = (width) => {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: width,
  });
  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    writable: true,
    value: 900,
  });
};

beforeEach(() => {
  setViewportWidth(1440);
  localStorage.clear();
  const at = Date.now();
  localStorage.setItem("chatai.meta.last-check", String(at));
  localStorage.setItem(
    "chatai.meta.last-check-result",
    JSON.stringify({
      at,
      text: [
        "- [Chat title](/chat/chat-1)",
        "- [Session title](/agent/agent-1?session=session-1)",
        "- [report.md](/agent/agent-1?file=report.md)",
      ].join("\n"),
    }),
  );
});

describe("MetaChangesPanel", () => {
  beforeEach(() => {
    vi.mocked(getWhatsNew).mockClear();
  });

  it("renders what's new links as plain blue links instead of cards", () => {
    render(
      <MemoryRouter>
        <MetaChangesPanel userSettings={{}} />
      </MemoryRouter>,
    );

    for (const name of ["Chat title", "Session title", "report.md"]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveClass("text-info");
      expect(link).not.toHaveClass("btn-accent");
      expect(link.querySelector("svg")).toBeNull();
    }
  });

  it("shows the last check as an absolute, readable timestamp", () => {
    const at = new Date("2026-06-15T12:34:00Z").getTime();
    localStorage.setItem("chatai.meta.last-check", String(at));
    localStorage.setItem(
      "chatai.meta.last-check-result",
      JSON.stringify({ at, text: "Report" }),
    );

    render(
      <MemoryRouter>
        <MetaChangesPanel userSettings={{}} />
      </MemoryRouter>,
    );

    const lastCheck = document.querySelector('[data-guide="meta-last-check"]');
    expect(lastCheck).not.toBeNull();
    expect(lastCheck.tagName).toBe("TIME");
    expect(lastCheck).toHaveAttribute("dateTime", new Date(at).toISOString());
    expect(lastCheck).toHaveTextContent("Last checked:");
    expect(lastCheck).toHaveTextContent("2026");
    expect(lastCheck.textContent).not.toMatch(/ago|minutes?|hours?/i);
    expect(lastCheck.getAttribute("title")).toContain("2026");
  });

  it("explains the What's New feature in a tooltip", () => {
    render(
      <MemoryRouter>
        <MetaChangesPanel userSettings={{}} />
      </MemoryRouter>,
    );

    expect(
      document.querySelector('[data-guide="meta-changes-info"]'),
    ).not.toBeNull();
    fireEvent.mouseEnter(screen.getByText("What's New"));

    expect(screen.getByRole("tooltip")).toHaveTextContent(
      "Shows chats, topics, memories, agents, sessions and files changed since the last check.",
    );
  });

  it("keeps a workspace-scoped result separate from the global Meta result", () => {
    localStorage.setItem(
      "chatai.meta.last-check-result:ws-1",
      JSON.stringify({ at: Date.now(), text: "Scoped workspace report" }),
    );

    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          scope={{ agentIds: ["agent-1"] }}
          scopeKey="ws-1"
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Scoped workspace report")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Chat title" })).toBeNull();
  });

  it("checks only the scoped data and stores it under the scope key", async () => {
    const scope = {
      agentIds: ["agent-1"],
      sessionIds: { "agent-1": ["session-1"] },
      conversationIds: ["chat-1"],
    };
    render(
      <MemoryRouter>
        <MetaChangesPanel userSettings={{}} scope={scope} scopeKey="ws-1" />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Check now" }));

    await waitFor(() =>
      expect(getWhatsNew).toHaveBeenCalledWith(
        expect.objectContaining({ scope }),
      ),
    );
    expect(await screen.findByText("Scoped session result")).toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem("chatai.meta.last-check-result:ws-1"))
        .text,
    ).toBe("Scoped session result");
    expect(
      JSON.parse(localStorage.getItem("chatai.meta.last-check-result")).text,
    ).not.toContain("Scoped session result");
  });

  it("renders no tab strip without tabs", () => {
    render(
      <MemoryRouter>
        <MetaChangesPanel userSettings={{}} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.getAllByText("What's New")).toHaveLength(1);
  });

  it("switches between the changes and files tabs", () => {
    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          tabs={[
            {
              id: "files",
              label: "Files",
              content: <div>Workspace files content</div>,
            },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("tablist")).toHaveAttribute(
      "data-guide",
      "meta-tab-strip",
    );
    // Four tabs do not fit one row in the default panel, so the strip wraps
    // instead of hiding the last one behind a scroll.
    expect(screen.getByRole("tablist")).toHaveClass("flex-wrap");
    expect(screen.getByRole("tablist")).not.toHaveClass("overflow-x-auto");
    expect(screen.getByRole("tab", { name: "What's New" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.queryByText("Workspace files content")).toBeNull();
    expect(
      screen.getByRole("link", { name: "Chat title" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Files" }));

    expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Workspace files content")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Chat title" })).toBeNull();
  });

  it("keeps Check now in the header, only on the What's New tab", () => {
    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          tabs={[
            {
              id: "workspace",
              label: "Workspace",
              content: <div>Workspace view</div>,
            },
            {
              id: "sessions",
              label: "Sessions",
              content: <div>Sessions view</div>,
            },
          ]}
        />
      </MemoryRouter>,
    );

    const checkNow = () => screen.queryByRole("button", { name: "Check now" });

    const button = checkNow();
    expect(button).not.toBeNull();
    expect(button).toHaveClass("btn", "btn-ghost", "btn-xs", "gap-1");

    // Next to "What's New" in the header row, not on a row of its own below it.
    const header = screen.getByRole("tablist").parentElement;
    expect(header.contains(button)).toBe(true);
    expect(document.querySelector('[data-guide="meta-check-now-row"]')).toBeNull();
    expect(
      header.nextElementSibling.querySelector('[data-guide="meta-check-now"]'),
    ).toBeNull();
    // The collapse arrow sits before the first tab, not after Check now.
    expect(screen.getByRole("button", { name: "Close Sidebar" })).toHaveAttribute(
      "data-guide",
      "close-right-panel",
    );
    expect(header.lastElementChild).toBe(button);

    fireEvent.click(screen.getByRole("tab", { name: "Workspace" }));
    expect(checkNow()).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Sessions" }));
    expect(checkNow()).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "What's New" }));
    expect(header.contains(checkNow())).toBe(true);
  });

  it("shows Check now in the header of the no-tabs panel", () => {
    const { container } = render(
      <MemoryRouter>
        <MetaChangesPanel userSettings={{}} />
      </MemoryRouter>,
    );

    const button = screen.getByRole("button", { name: "Check now" });
    const header = button.parentElement;
    expect(header).toHaveClass("border-b");
    expect(
      header.querySelector('[data-guide="meta-check-now"]'),
    ).toBe(button);
    expect(document.querySelector('[data-guide="meta-check-now-row"]')).toBeNull();
    expect(button).toHaveClass("btn", "btn-ghost", "btn-xs", "gap-1");
    expect(screen.getByText("What's New").closest("[data-guide]")).toBeNull();
    expect(container.querySelector("aside")).toHaveStyle({ width: "240px" });
  });

  it("defaults to the sidebar width of 240px", () => {
    const { container } = render(
      <MemoryRouter>
        <MetaChangesPanel userSettings={{}} />
      </MemoryRouter>,
    );

    expect(container.querySelector("aside")).toHaveStyle({ width: "240px" });
    expect(localStorage.getItem("chatai.meta.changes-width-v2")).toBeNull();
  });

  it("keeps a width the user drags to", () => {
    const { container } = render(
      <MemoryRouter>
        <MetaChangesPanel userSettings={{}} />
      </MemoryRouter>,
    );
    const handle = screen.getByRole("button", { name: "Resize right side panel" });

    fireEvent.pointerDown(handle, { clientX: 1200 });
    fireEvent.pointerMove(window, { clientX: 1100 });
    expect(container.querySelector("aside")).toHaveStyle({ width: "340px" });
    fireEvent.pointerUp(window, { clientX: 1100 });
    expect(localStorage.getItem("chatai.meta.changes-width-v2")).toBe("340");

    fireEvent.pointerDown(handle, { clientX: 1100 });
    fireEvent.pointerMove(window, { clientX: 1050 });
    expect(container.querySelector("aside")).toHaveStyle({ width: "390px" });
    fireEvent.pointerUp(window, { clientX: 1050 });
    expect(localStorage.getItem("chatai.meta.changes-width-v2")).toBe("390");
  });

  it("starts collapsed on tablet when the user has never chosen", () => {
    setViewportWidth(1024);

    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          tabs={[
            { id: "files", label: "Files", content: <div>Files content</div> },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("tablist")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "Expand right side panel" }),
    );

    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(localStorage.getItem("chatai.meta.changes-collapsed")).toBe("false");
  });

  it("takes no room on a phone while it is closed", () => {
    setViewportWidth(375);
    localStorage.setItem("chatai.meta.changes-collapsed", "true");

    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          tabs={[
            { id: "files", label: "Files", content: <div>Files content</div> },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("tablist")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Expand right side panel" }),
    ).toBeNull();
  });

  it("toggles from the header's right-panel button without storing a phone choice", () => {
    setViewportWidth(375);
    localStorage.setItem("chatai.meta.changes-collapsed", "true");

    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          tabs={[
            { id: "files", label: "Files", content: <div>Files content</div> },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("tablist")).toBeNull();
    act(() => {
      window.dispatchEvent(new CustomEvent("chatai:toggle-right-side-panel"));
    });

    expect(screen.getByRole("tablist")).toBeInTheDocument();
    // A phone choice is per visit; it must not override the desktop preference.
    expect(localStorage.getItem("chatai.meta.changes-collapsed")).toBe("true");

    act(() => {
      window.dispatchEvent(new CustomEvent("chatai:toggle-right-side-panel"));
    });

    expect(screen.queryByRole("tablist")).toBeNull();
    expect(localStorage.getItem("chatai.meta.changes-collapsed")).toBe("true");
  });

  it("renders the blue collapse arrow before the first tab and toggles the panel", () => {
    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          tabs={[
            { id: "files", label: "Files", content: <div>Files content</div> },
          ]}
        />
      </MemoryRouter>,
    );

    const firstTab = screen.getByRole("tab", { name: "What's New" });
    const collapse = screen.getByRole("button", { name: "Close Sidebar" });
    expect(collapse).toHaveAttribute("data-guide", "close-right-panel");
    expect(collapse.className).toContain("text-accent");
    expect(collapse.className).toContain("rounded-2xl");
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
    expect(localStorage.getItem("chatai.meta.changes-collapsed")).toBe("false");

    fireEvent.click(screen.getByRole("tab", { name: "Files" }));
    expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Files content")).toBeInTheDocument();
  });

  it("starts expanded on desktop when the user has never chosen", () => {
    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          tabs={[
            { id: "files", label: "Files", content: <div>Files content</div> },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("tablist")).toBeInTheDocument();
  });

  it("keeps a stored collapse choice on desktop", () => {
    localStorage.setItem("chatai.meta.changes-collapsed", "true");

    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          tabs={[
            { id: "files", label: "Files", content: <div>Files content</div> },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("tablist")).toBeNull();
    expect(document.querySelector("aside")).toHaveClass("w-16");
  });

  it("renders three tabs and only the active tab's content", () => {
    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          tabs={[
            { id: "files", label: "Files", content: <div>Files content</div> },
            {
              id: "settings",
              label: "Settings",
              content: <div>Settings content</div>,
            },
            { id: "logs", label: "Logs", content: <div>Logs content</div> },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole("tab")).toHaveLength(4);
    expect(screen.getByRole("tab", { name: "Files" })).toHaveAttribute(
      "data-guide",
      "meta-tab-files",
    );
    expect(screen.getByRole("tab", { name: "Settings" })).toHaveAttribute(
      "data-guide",
      "meta-tab-settings",
    );
    expect(screen.getByRole("tab", { name: "Logs" })).toHaveAttribute(
      "data-guide",
      "meta-tab-logs",
    );

    expect(screen.queryByText("Files content")).toBeNull();
    expect(screen.queryByText("Settings content")).toBeNull();
    expect(screen.queryByText("Logs content")).toBeNull();
    expect(
      screen.getByRole("link", { name: "Chat title" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Files" }));
    expect(screen.getByText("Files content")).toBeInTheDocument();
    expect(screen.queryByText("Settings content")).toBeNull();
    expect(screen.queryByText("Logs content")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Settings" }));
    expect(screen.queryByText("Files content")).toBeNull();
    expect(screen.getByText("Settings content")).toBeInTheDocument();
    expect(screen.queryByText("Logs content")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Logs" }));
    expect(screen.queryByText("Files content")).toBeNull();
    expect(screen.queryByText("Settings content")).toBeNull();
    expect(screen.getByText("Logs content")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Chat title" })).toBeNull();
  });

  it("can leave out the What's new tab for a normal chat's Files rail", () => {
    render(
      <MemoryRouter>
        <MetaChangesPanel
          userSettings={{}}
          showChanges={false}
          tabs={[
            {
              id: "files",
              label: "Files",
              content: <div>Chat files content</div>,
            },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("tab", { name: "What's New" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Files" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Check now" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Chat files content")).toBeInTheDocument();
  });
});
