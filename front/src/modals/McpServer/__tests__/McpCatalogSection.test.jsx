import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import McpCatalogSection from "../McpCatalogSection";

const mocks = vi.hoisted(() => {
  const state = {
    servers: [],
    loading: false,
    error: null,
    partial: false,
    reload: vi.fn(),
  };
  return { state, oauthConnected: false };
});

vi.mock("../../../hooks/useMcpServerCatalog", () => ({
  useMcpServerCatalog: () => mocks.state,
}));
vi.mock("../../../agent/mcpOAuth", () => ({
  isMcpOAuthConnected: () => mocks.oauthConnected,
}));

const entry = (overrides) => ({
  id: "wolfram",
  name: "Wolfram",
  url: "https://agenttools.wolfram.com/mcp",
  description: { en: "Compute anything", de: "Alles berechnen" },
  categories: ["research", "teaching"],
  auth: "none",
  file: "no-login.json",
  ...overrides,
});

const SERVERS = [
  entry({ id: "wolfram", name: "Wolfram" }),
  entry({
    id: "dev-only",
    name: "Dev Only",
    url: "https://example.org/dev",
    categories: ["development"],
  }),
  entry({
    id: "alpha",
    name: "Alpha Vantage",
    url: "https://mcp.alphavantage.co/mcp",
    auth: "api-key",
    file: "api-key.json",
    authHint: { en: "Get a key", de: "Key erstellen" },
    authUrl: "https://www.alphavantage.co/support/#api-key",
    authValuePrefix: "Bearer ",
  }),
  entry({
    id: "github",
    name: "GitHub",
    url: "https://api.githubcopilot.com/mcp/",
    auth: "token",
    file: "token.json",
    authHint: { en: "Get a token", de: "Token erstellen" },
    authUrl: "https://github.com/settings/tokens",
    authValuePrefix: "Bearer ",
  }),
  entry({
    id: "notion",
    name: "Notion",
    url: "https://mcp.notion.com/mcp",
    categories: ["teaching"],
    auth: "oauth",
    file: "oauth.json",
  }),
];

beforeEach(() => {
  sessionStorage.clear();
  mocks.oauthConnected = false;
  mocks.state = {
    servers: SERVERS,
    loading: false,
    error: null,
    partial: false,
    reload: vi.fn(),
  };
});

const row = (name) => screen.getByText(name).closest("li");

describe("McpCatalogSection", () => {
  it("shows the groups, the count and the external-data warning", () => {
    render(<McpCatalogSection onAdd={vi.fn()} onPrefill={vi.fn()} />);

    expect(screen.getAllByText("5").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/These servers are operated by third parties/),
    ).toBeTruthy();
    expect(screen.getByText("No account")).toBeTruthy();
    expect(screen.getByText("API key")).toBeTruthy();
    expect(screen.getByText("Personal token")).toBeTruthy();
    expect(screen.getByText("OAuth")).toBeTruthy();
    expect(screen.getByText("Sign in with: Notion")).toBeTruthy();
  });

  it("adds a server without an account in one click", () => {
    const onAdd = vi.fn();
    const onPrefill = vi.fn();
    render(<McpCatalogSection onAdd={onAdd} onPrefill={onPrefill} />);

    fireEvent.click(within(row("Wolfram")).getByRole("button", { name: "Add" }));

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ id: "wolfram" }),
    );
    expect(onPrefill).not.toHaveBeenCalled();
  });

  it("fills the form instead of adding a server that needs a key", () => {
    const onAdd = vi.fn();
    const onPrefill = vi.fn();
    render(<McpCatalogSection onAdd={onAdd} onPrefill={onPrefill} />);

    fireEvent.click(
      within(row("Alpha Vantage")).getByRole("button", { name: "Use" }),
    );

    expect(onPrefill).toHaveBeenCalledWith(
      expect.objectContaining({ id: "alpha" }),
    );
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("marks an already configured server and offers no second add", () => {
    render(
      <McpCatalogSection
        configured={[{ url: "https://agenttools.wolfram.com/mcp" }]}
        onAdd={vi.fn()}
        onPrefill={vi.fn()}
      />,
    );

    const wolfram = row("Wolfram");
    expect(within(wolfram).getByText("Added")).toBeTruthy();
    expect(within(wolfram).queryByRole("button", { name: "Add" })).toBeNull();
  });

  it("removes an added server from the catalog", () => {
    const onRemove = vi.fn();
    render(
      <McpCatalogSection
        configured={[{ url: "https://agenttools.wolfram.com/mcp" }]}
        onAdd={vi.fn()}
        onPrefill={vi.fn()}
        onRemove={onRemove}
      />,
    );

    fireEvent.click(
      within(row("Wolfram")).getByRole("button", { name: "Wolfram: Remove" }),
    );
    expect(onRemove).toHaveBeenCalledWith(
      expect.objectContaining({ id: "wolfram" }),
    );
  });

  it("adds an OAuth server and offers the sign-in afterwards", () => {
    const onAdd = vi.fn();
    const onSignIn = vi.fn();
    const { rerender } = render(
      <McpCatalogSection
        onAdd={onAdd}
        onPrefill={vi.fn()}
        onSignIn={onSignIn}
      />,
    );

    fireEvent.click(
      within(row("Notion")).getByRole("button", { name: "Add & sign in" }),
    );
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ id: "notion", auth: "oauth" }),
    );

    rerender(
      <McpCatalogSection
        configured={[{ url: "https://mcp.notion.com/mcp" }]}
        onAdd={onAdd}
        onPrefill={vi.fn()}
        onSignIn={onSignIn}
      />,
    );
    expect(within(row("Notion")).getByText("Sign in")).toBeTruthy();
    fireEvent.click(within(row("Notion")).getByRole("button", { name: "Sign in" }));
    expect(onSignIn).toHaveBeenCalledWith(
      expect.objectContaining({ id: "notion" }),
    );

    mocks.oauthConnected = true;
    rerender(
      <McpCatalogSection
        configured={[{ url: "https://mcp.notion.com/mcp" }]}
        onAdd={onAdd}
        onPrefill={vi.fn()}
        onSignIn={onSignIn}
      />,
    );
    expect(within(row("Notion")).getByText("Signed in")).toBeTruthy();
    expect(
      within(row("Notion")).queryByRole("button", { name: /Sign in|Add/ }),
    ).toBeNull();
    expect(
      within(row("Notion")).getByRole("button", { name: "Notion: Remove" }),
    ).toBeTruthy();
  });

  it("filters by category and by text", () => {
    render(<McpCatalogSection onAdd={vi.fn()} onPrefill={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Research" }));
    expect(screen.queryByText("Dev Only")).toBeNull();
    expect(screen.getByText("Wolfram")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Development" }));
    expect(screen.getByText("Dev Only")).toBeTruthy();
    expect(screen.queryByText("Wolfram")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "All" }));
    fireEvent.change(screen.getByPlaceholderText("Search servers"), {
      target: { value: "alpha" },
    });
    expect(screen.getByText("Alpha Vantage")).toBeTruthy();
    expect(screen.queryByText("Wolfram")).toBeNull();
  });

  it("filters by sign-in type", () => {
    render(<McpCatalogSection onAdd={vi.fn()} onPrefill={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /^OAuth sign-in/ }));
    expect(screen.queryByText("Wolfram")).toBeNull();
    expect(screen.getByText("Notion")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /^Ready to use/ }));
    expect(screen.getByText("Wolfram")).toBeTruthy();
    expect(screen.getByText("Dev Only")).toBeTruthy();
    expect(screen.queryByText("Notion")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^All sign-in types/ }));
    expect(screen.getByText("Notion")).toBeTruthy();
    expect(screen.getByText("Wolfram")).toBeTruthy();
  });

  it("remembers the sign-in filter for the tab", () => {
    const first = render(
      <McpCatalogSection onAdd={vi.fn()} onPrefill={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^OAuth sign-in/ }));
    first.unmount();

    render(<McpCatalogSection onAdd={vi.fn()} onPrefill={vi.fn()} />);
    expect(screen.queryByText("Wolfram")).toBeNull();
    expect(screen.getByText("Notion")).toBeTruthy();
  });

  it("reports a partial load", () => {
    mocks.state = { ...mocks.state, partial: true };
    render(<McpCatalogSection onAdd={vi.fn()} onPrefill={vi.fn()} />);
    expect(screen.getByText(/Part of the catalog could not be loaded/)).toBeTruthy();
  });

  it("offers a retry when the catalog cannot be loaded", () => {
    const reload = vi.fn();
    mocks.state = {
      servers: [],
      loading: false,
      error: new Error("offline"),
      partial: false,
      reload,
    };
    render(<McpCatalogSection onAdd={vi.fn()} onPrefill={vi.fn()} />);

    expect(
      screen.getByText("The public catalog could not be loaded."),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reload).toHaveBeenCalled();
  });

  it("shows a loading state and an empty state with a retry", () => {
    mocks.state = { ...mocks.state, servers: [], loading: true };
    const { unmount } = render(
      <McpCatalogSection onAdd={vi.fn()} onPrefill={vi.fn()} />,
    );
    expect(screen.getByText("Loading the public catalog…")).toBeTruthy();
    unmount();

    const reload = vi.fn();
    mocks.state = { ...mocks.state, servers: [], loading: false, reload };
    render(<McpCatalogSection onAdd={vi.fn()} onPrefill={vi.fn()} />);
    expect(screen.getByText(/unavailable or empty/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reload).toHaveBeenCalled();
  });
});
