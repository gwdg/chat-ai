import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import McpServerModal from "../McpServerModal";

const mocks = vi.hoisted(() => ({
  dispatch: vi.fn(),
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
  servers: [],
  scan: vi.fn(),
}));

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
  scanLocalMcpServers: mocks.scan,
}));
vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({
    notifyError: mocks.notifyError,
    notifySuccess: mocks.notifySuccess,
  }),
}));
vi.mock("../../../hooks/useMcpServerCatalog", () => ({
  useMcpServerCatalog: () => ({
    servers: [],
    loading: false,
    error: null,
    partial: false,
    reload: vi.fn(),
  }),
}));

beforeEach(() => {
  mocks.dispatch.mockReset();
  mocks.notifyError.mockReset();
  mocks.notifySuccess.mockReset();
  mocks.servers = [];
  mocks.scan.mockReset();
});

const openManual = () =>
  fireEvent.click(screen.getByRole("tab", { name: "Manual server" }));

describe("McpServerModal URL validation", () => {
  it("does not save a local server whose address is not a URL", () => {
    const onClose = vi.fn();
    render(<McpServerModal isOpen onClose={onClose} />);
    openManual();

    fireEvent.change(screen.getByPlaceholderText("http://localhost:3000/mcp"), {
      target: { value: "julian_kunkel" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.notifyError).toHaveBeenCalledWith(
      "Enter a valid MCP server URL first.",
    );
    expect(mocks.dispatch).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("offers only a server URL, with no gateway option", () => {
    render(<McpServerModal isOpen onClose={vi.fn()} />);
    openManual();

    expect(screen.getByPlaceholderText("http://localhost:3000/mcp")).toBeTruthy();
    expect(screen.queryByText("GWDG gateway")).toBeNull();
    expect(screen.queryByText("Gateway server id")).toBeNull();
    expect(document.querySelector("select")).toBeNull();
  });

  it("saves a server with a valid address", () => {
    const onClose = vi.fn();
    render(<McpServerModal isOpen onClose={onClose} />);
    openManual();

    fireEvent.change(screen.getByPlaceholderText("http://localhost:3000/mcp"), {
      target: { value: "localhost:9000/mcp" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.notifyError).not.toHaveBeenCalled();
    expect(mocks.dispatch).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalled();
  });

  it("saves additional headers together with the normalized Authorization header", () => {
    render(<McpServerModal isOpen onClose={vi.fn()} />);
    openManual();
    fireEvent.change(screen.getByPlaceholderText("http://localhost:3000/mcp"), {
      target: { value: "localhost:9000/mcp" },
    });
    fireEvent.change(
      screen.getByPlaceholderText("Authorization header (optional)"),
      { target: { value: "secret-token" } },
    );
    fireEvent.click(screen.getByRole("button", { name: /Add header/ }));
    fireEvent.change(screen.getByPlaceholderText("Header name"), {
      target: { value: "X-API-Key" },
    });
    fireEvent.change(screen.getByPlaceholderText("Header value"), {
      target: { value: "custom-secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.dispatch).toHaveBeenCalledTimes(1);
    expect(mocks.dispatch.mock.calls[0][0].payload.headers).toEqual({
      Authorization: "Bearer secret-token",
      "X-API-Key": "custom-secret",
    });
  });

  it("filters the tool list", () => {
    render(
      <McpServerModal
        isOpen
        onClose={vi.fn()}
        server={{
          id: "s1",
          url: "http://localhost:9000/mcp",
          toolPolicies: { write: "ask", read: "allow" },
        }}
      />,
    );
    expect(screen.getByText("write")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Filter tools…"), {
      target: { value: "read" },
    });
    expect(screen.queryByText("write")).toBeNull();
    expect(screen.getByText("read")).toBeInTheDocument();
  });

  it("disables trusted mode and per-tool allow on plain remote HTTP", () => {
    render(
      <McpServerModal
        isOpen
        onClose={vi.fn()}
        server={{
          id: "s1",
          url: "http://insecure.example.org/mcp",
          trusted: true,
          toolPolicies: { write: "allow" },
        }}
      />,
    );

    const trusted = document.querySelector('[data-guide="mcp-trusted"]');
    const permission = document.querySelector(
      '[data-guide="mcp-tool-permission"]',
    );
    expect(trusted).toBeDisabled();
    expect(trusted.checked).toBe(false);
    expect(permission.value).toBe("ask");
    expect(
      permission.querySelector('option[value="allow"]'),
    ).toBeDisabled();
  });

  it("adds Bearer to a bare Authorization token on save", () => {
    render(
      <McpServerModal
        isOpen
        onClose={vi.fn()}
        server={{ id: "s1", url: "http://localhost:9000/mcp" }}
      />,
    );

    fireEvent.change(
      screen.getByPlaceholderText("Authorization header (optional)"),
      { target: { value: "secret-token" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.dispatch).toHaveBeenCalledTimes(1);
    expect(mocks.dispatch.mock.calls[0][0].payload.patch.headers).toEqual({
      Authorization: "Bearer secret-token",
    });
  });

  it("saves a trusted server and per-tool confirmation overrides", () => {
    render(
      <McpServerModal
        isOpen
        onClose={vi.fn()}
        server={{
          id: "s1",
          url: "http://localhost:9000/mcp",
          toolPolicies: { echo: "allow" },
        }}
      />,
    );

    const trusted = document.querySelector('[data-guide="mcp-trusted"]');
    const permission = document.querySelector(
      '[data-guide="mcp-tool-permission"]',
    );
    expect(trusted).not.toBeNull();
    expect(permission).not.toBeNull();
    expect(permission.value).toBe("allow");

    fireEvent.click(trusted);
    fireEvent.change(permission, { target: { value: "ask" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(mocks.dispatch).toHaveBeenCalledTimes(1);
    expect(mocks.dispatch.mock.calls[0][0].payload).toMatchObject({
      id: "s1",
      patch: {
        trusted: true,
        toolPolicies: { echo: "ask" },
      },
    });
  });
});

describe("McpServerModal local scan", () => {
  it("offers the scan when a server is added, not when one is edited", () => {
    const { unmount } = render(<McpServerModal isOpen onClose={vi.fn()} />);
    openManual();
    expect(screen.getByText("Scan for local MCP servers")).toBeTruthy();
    unmount();

    render(
      <McpServerModal
        isOpen
        onClose={vi.fn()}
        server={{ id: "existing", url: "localhost:9000/mcp" }}
      />,
    );
    expect(screen.queryByText("Scan for local MCP servers")).toBeNull();
  });

  it("adds a found server that is not configured yet and skips configured ones", async () => {
    mocks.servers = [
      { id: "existing", url: "http://localhost:5002/mcp" },
    ];
    mocks.scan.mockImplementation(async ({ onFound }) => {
      onFound({ port: 5001, url: "http://localhost:5001/mcp" });
      onFound({ port: 5002, url: "http://localhost:5002/mcp" });
      return [
        { port: 5001, url: "http://localhost:5001/mcp" },
        { port: 5002, url: "http://localhost:5002/mcp" },
      ];
    });

    render(<McpServerModal isOpen onClose={vi.fn()} />);
    openManual();
    fireEvent.click(screen.getByRole("button", { name: "Scan" }));

    await waitFor(() => expect(mocks.scan).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mocks.dispatch).toHaveBeenCalledTimes(1));

    const payload = mocks.dispatch.mock.calls[0][0].payload;
    expect(payload).toMatchObject({
      url: "http://localhost:5001/mcp",
      name: "Local MCP server (port 5001)",
    });
    expect(mocks.notifySuccess).toHaveBeenCalledWith(
      "Added 1 local MCP server(s).",
    );
  });

  it("reports an empty scan without adding anything", async () => {
    mocks.scan.mockResolvedValue([]);

    render(<McpServerModal isOpen onClose={vi.fn()} />);
    openManual();
    fireEvent.click(screen.getByRole("button", { name: "Scan" }));

    await waitFor(() =>
      expect(mocks.notifyError).toHaveBeenCalledWith(
        "No local MCP server found on ports above 5000.",
        { autoClose: 4000 },
      ),
    );
    expect(mocks.dispatch).not.toHaveBeenCalled();
  });
});
