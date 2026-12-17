import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import McpServerModal from "../McpServerModal";

const mocks = vi.hoisted(() => {
  const state = {
    servers: [],
    loading: false,
    error: null,
    partial: false,
    reload: vi.fn(),
  };
  return {
    dispatch: vi.fn(),
    notifyError: vi.fn(),
    notifySuccess: vi.fn(),
    servers: [],
    catalog: state,
    oauthConnected: false,
    runOAuth: vi.fn(() => Promise.resolve()),
    inspectOAuth: vi.fn(),
    clearOAuth: vi.fn(),
  };
});

vi.mock("react-redux", () => ({
  useDispatch: () => mocks.dispatch,
  useSelector: () => mocks.servers,
}));
vi.mock("../../BaseModal", () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock("../../../db", () => ({
  newId: (() => {
    let counter = 0;
    return () => `server-${++counter}`;
  })(),
}));
vi.mock("../../../agent/mcpScan", () => ({
  LOCAL_MCP_SCAN_FIRST_PORT: 5001,
  LOCAL_MCP_SCAN_LAST_PORT: 5002,
  scanLocalMcpServers: vi.fn(),
}));
vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({
    notifyError: mocks.notifyError,
    notifySuccess: mocks.notifySuccess,
  }),
}));
vi.mock("../../../hooks/useMcpServerCatalog", () => ({
  useMcpServerCatalog: () => mocks.catalog,
}));
vi.mock("../../../agent/mcpOAuth", () => ({
  isMcpOAuthConnected: () => mocks.oauthConnected,
  mcpOAuthStatus: () => ({
    connected: mocks.oauthConnected,
    expired: false,
    expiresAt: null,
  }),
  runMcpOAuth: (...args) => mocks.runOAuth(...args),
  clearMcpOAuth: (...args) => mocks.clearOAuth(...args),
  inspectMcpOAuth: (...args) => mocks.inspectOAuth(...args),
}));
vi.mock("../../../config/deployment", () => ({
  isFeatureEnabled: () => true,
}));
vi.mock("../../../config/brandPolicy", () => ({
  isBrandExternalAllowed: () => true,
}));

const entry = (overrides) => ({
  id: "wolfram",
  name: "Wolfram",
  url: "https://agenttools.wolfram.com/mcp",
  description: { en: "Compute anything", de: "Alles berechnen" },
  categories: ["research"],
  auth: "none",
  file: "no-login.json",
  ...overrides,
});

beforeEach(() => {
  mocks.dispatch.mockReset();
  mocks.notifyError.mockReset();
  mocks.notifySuccess.mockReset();
  mocks.servers = [];
  mocks.oauthConnected = false;
  mocks.runOAuth.mockReset();
  mocks.clearOAuth.mockReset();
  mocks.inspectOAuth.mockReset();
  mocks.inspectOAuth.mockResolvedValue({
    issuer: "https://mcp.example.org",
    scopes: ["default"],
    registration: true,
  });
  mocks.catalog = {
    servers: [
      entry(),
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
        id: "notion",
        name: "Notion",
        url: "https://mcp.notion.com/mcp",
        auth: "oauth",
        file: "oauth.json",
      }),
    ],
    loading: false,
    error: null,
    partial: false,
    reload: vi.fn(),
  };
});

const row = (name) => screen.getByText(name).closest("li");

describe("McpServerModal catalog", () => {
  it("adds a no-account server without touching the form", () => {
    render(<McpServerModal isOpen onClose={vi.fn()} />);

    fireEvent.click(within(row("Wolfram")).getByRole("button", { name: "Add" }));

    expect(mocks.dispatch).toHaveBeenCalledTimes(1);
    expect(mocks.dispatch.mock.calls[0][0]).toMatchObject({
      payload: {
        name: "Wolfram",
        url: "https://agenttools.wolfram.com/mcp",
      },
    });
    expect(mocks.notifySuccess).toHaveBeenCalledWith(
      "Wolfram added to the MCP servers.",
    );
  });

  it("fills name, URL and the Authorization prefix for a key server", () => {
    render(<McpServerModal isOpen onClose={vi.fn()} />);

    fireEvent.click(
      within(row("Alpha Vantage")).getByRole("button", { name: "Use" }),
    );

    expect(screen.getByDisplayValue("Alpha Vantage")).toBeTruthy();
    expect(screen.getByDisplayValue("https://mcp.alphavantage.co/mcp")).toBeTruthy();
    const auth = screen.getByPlaceholderText("Authorization header (optional)");
    expect(auth.value).toBe("Bearer ");
    expect(screen.getAllByText(/Get a key/).length).toBeGreaterThan(0);
    expect(mocks.dispatch).not.toHaveBeenCalled();
  });

  it("saves a prefilled key server with the pasted credential", () => {
    const onClose = vi.fn();
    render(<McpServerModal isOpen onClose={onClose} />);

    fireEvent.click(
      within(row("Alpha Vantage")).getByRole("button", { name: "Use" }),
    );
    fireEvent.change(
      screen.getByPlaceholderText("Authorization header (optional)"),
      { target: { value: "Bearer demo-key" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.dispatch.mock.calls[0][0]).toMatchObject({
      payload: {
        name: "Alpha Vantage",
        url: "https://mcp.alphavantage.co/mcp",
        headers: { Authorization: "Bearer demo-key" },
      },
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("adds an OAuth server only after the sign-in succeeded", async () => {
    render(<McpServerModal isOpen onClose={vi.fn()} />);

    fireEvent.click(
      within(row("Notion")).getByRole("button", { name: "Add & sign in" }),
    );

    expect(mocks.runOAuth).toHaveBeenCalledWith(
      expect.objectContaining({ url: "https://mcp.notion.com/mcp" }),
      expect.any(Object),
    );
    await waitFor(() => expect(mocks.dispatch).toHaveBeenCalled());
    expect(mocks.dispatch.mock.calls[0][0]).toMatchObject({
      payload: {
        name: "Notion",
        url: "https://mcp.notion.com/mcp",
        authMode: "oauth",
      },
    });
  });

  it("does not add an OAuth server when the sign-in is cancelled", async () => {
    mocks.runOAuth.mockRejectedValueOnce(new Error("cancelled"));
    render(<McpServerModal isOpen onClose={vi.fn()} />);

    fireEvent.click(
      within(row("Notion")).getByRole("button", { name: "Add & sign in" }),
    );

    await waitFor(() => expect(mocks.runOAuth).toHaveBeenCalled());
    expect(mocks.dispatch).not.toHaveBeenCalled();
  });

  it("saves a manual server with OAuth only after the sign-in", async () => {
    const onClose = vi.fn();
    render(<McpServerModal isOpen onClose={onClose} />);
    fireEvent.click(screen.getByRole("tab", { name: "Manual server" }));

    fireEvent.change(screen.getByPlaceholderText("My file server"), {
      target: { value: "Example" },
    });
    fireEvent.change(screen.getByPlaceholderText("http://localhost:3000/mcp"), {
      target: { value: "https://mcp.example.org/mcp" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.runOAuth).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "https://mcp.example.org/mcp",
        authMode: "oauth",
      }),
      expect.any(Object),
    );
    await waitFor(() => expect(mocks.dispatch).toHaveBeenCalled());
    expect(mocks.dispatch.mock.calls[0][0].payload).toMatchObject({
      url: "https://mcp.example.org/mcp",
      authMode: "oauth",
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("keeps a manual OAuth server out of the list when the sign-in is cancelled", async () => {
    mocks.runOAuth.mockRejectedValueOnce(new Error("cancelled"));
    const onClose = vi.fn();
    render(<McpServerModal isOpen onClose={onClose} />);
    fireEvent.click(screen.getByRole("tab", { name: "Manual server" }));

    fireEvent.change(screen.getByPlaceholderText("My file server"), {
      target: { value: "Example" },
    });
    fireEvent.change(screen.getByPlaceholderText("http://localhost:3000/mcp"), {
      target: { value: "https://mcp.example.org/mcp" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(mocks.runOAuth).toHaveBeenCalled());
    expect(mocks.dispatch).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows the discovered OAuth provider in the manual form", async () => {
    render(<McpServerModal isOpen onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("tab", { name: "Manual server" }));
    fireEvent.change(screen.getByPlaceholderText("http://localhost:3000/mcp"), {
      target: { value: "https://mcp.example.org/mcp" },
    });
    fireEvent.click(screen.getByRole("checkbox"));

    await waitFor(() => expect(mocks.inspectOAuth).toHaveBeenCalled());
    expect(
      await screen.findByText("OAuth provider: mcp.example.org"),
    ).toBeTruthy();
    expect(screen.getByText("Scopes: default")).toBeTruthy();
  });

  it("lists public servers by default and switches to the manual tab", () => {
    render(<McpServerModal isOpen onClose={vi.fn()} />);

    expect(
      screen.getByRole("tab", { name: "Public servers", selected: true }),
    ).toBeTruthy();
    expect(screen.getByText("Wolfram")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Manual server" }));
    expect(
      screen.getByRole("tab", { name: "Manual server", selected: true }),
    ).toBeTruthy();
    expect(screen.queryByText("Wolfram")).toBeNull();
    expect(screen.getByPlaceholderText("My file server")).toBeTruthy();
  });

  it("removes an added server from the catalog", () => {
    mocks.servers = [
      {
        id: "wolfram-global",
        name: "Wolfram",
        url: "https://agenttools.wolfram.com/mcp",
      },
    ];
    render(<McpServerModal isOpen onClose={vi.fn()} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Wolfram: Remove" }),
    );

    expect(mocks.clearOAuth).toHaveBeenCalledWith(
      "https://agenttools.wolfram.com/mcp",
    );
    expect(mocks.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ payload: "wolfram-global" }),
    );
    expect(mocks.notifySuccess).toHaveBeenCalledWith(
      "Wolfram removed from the MCP servers.",
    );
  });

  it("does not show the catalog while editing an existing server", () => {
    render(
      <McpServerModal
        isOpen
        onClose={vi.fn()}
        server={{ id: "x", name: "Existing", url: "https://example.org/mcp" }}
      />,
    );

    expect(screen.queryByText("Public MCP servers")).toBeNull();
  });
});
