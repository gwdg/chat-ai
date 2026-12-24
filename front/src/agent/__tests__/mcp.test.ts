import { describe, expect, it, vi } from "vitest";
import {
  activeMcpServers,
  callMcpServerTool,
  callMcpServerToolResult,
  connectMcpServers,
  describeMcpServer,
  enabledBrowserExtensionServers,
  getMcpServerStatus,
  hasLocalMcpServerValue,
  getMcpTransportSecurity,
  hasMcpServerValue,
  mcpToolNeedsConfirmation,
  normalizeMcpAuthorization,
  normalizeMcpHeaders,
  normalizeMcpUrl,
  resolveMcpServers,
  testMcpServer,
} from "../mcp";

const sdk = vi.hoisted(() => ({
  names: new Map<string, string>(),
  failing: new Set<string>(),
  fetchFailures: new Set<string>(),
  callResult: undefined as unknown,
  resourceContents: undefined as unknown,
  resources: [] as any[],
  prompts: [] as any[],
  resourceText: "resource text",
  promptText: "prompt body",
}));

vi.mock("@modelcontextprotocol/sdk/client/index.js", () => ({
  Client: class {
    name = "";
    transport?: { url: string; protocolVersion?: string };
    async connect(transport: { url: string; protocolVersion?: string }) {
      if (sdk.failing.has(transport.url)) throw new Error("unreachable");
      // What the browser throws for a refused connection, a rejected CORS preflight
      // and a mixed-content block alike.
      if (sdk.fetchFailures.has(transport.url)) throw new TypeError("Failed to fetch");
      this.transport = transport;
      this.name = sdk.names.get(transport.url) ?? "server";
    }
    getServerVersion() {
      return {
        name: this.name,
        title: `${this.name} title`,
        version: "1.2.3",
        description: `${this.name} description`,
        websiteUrl: "https://example.test/server",
      };
    }
    getServerCapabilities() {
      return { tools: { listChanged: true }, resources: {} };
    }
    getInstructions() {
      return "Use the echo tool.";
    }
    async listTools() {
      return {
        tools: [
          {
            name: "echo",
            title: "Echo",
            description: "Returns its input.",
            inputSchema: { type: "object", properties: {} },
          },
        ],
      };
    }
    async callTool() {
      return sdk.callResult ?? { content: [{ type: "text", text: "ok" }] };
    }
    async listResources() {
      return { resources: sdk.resources };
    }
    async listResourceTemplates() {
      return { resourceTemplates: [] };
    }
    async listPrompts() {
      return { prompts: sdk.prompts };
    }
    async readResource({ uri }: { uri: string }) {
      return (
        sdk.resourceContents ?? { contents: [{ uri, text: sdk.resourceText }] }
      );
    }
    async getPrompt({ name }: { name: string }) {
      return {
        messages: [
          { role: "user", content: { type: "text", text: `${sdk.promptText}:${name}` } },
        ],
      };
    }
    async close() {}
  },
}));

vi.mock("@modelcontextprotocol/sdk/client/streamableHttp.js", () => ({
  StreamableHTTPClientTransport: class {
    url: string;
    protocolVersion = "2025-06-18";
    constructor(url: URL) {
      this.url = String(url);
    }
  },
}));

vi.mock("../mcpConfirmation", () => ({
  requestMcpConfirmation: vi.fn(async () => true),
}));

import { requestMcpConfirmation } from "../mcpConfirmation";

const local = { url: "http://localhost:9000/mcp", enabled: true };

describe("MCP server entries", () => {
  it("recognises a server by its URL, not by a gateway id", () => {
    expect(hasLocalMcpServerValue([local])).toBe(true);
    expect(hasLocalMcpServerValue([{ id: "gateway-id" }])).toBe(false);
    expect(hasMcpServerValue([local])).toBe(true);
    expect(hasMcpServerValue([{ id: "gateway-id" }])).toBe(false);
  });

  it("resolves globally configured selections for a chat", () => {
    const globals = [
      { id: "g-files", name: "Files", url: "http://localhost:9000/mcp" },
      { id: "g-notes", name: "Notes", url: "http://localhost:9100/mcp" },
    ];
    const resolved = resolveMcpServers(
      { mcp_local_server_ids: ["g-files", "g-notes"] },
      globals,
    );
    expect(resolved).toEqual([
      expect.objectContaining({ url: "http://localhost:9000/mcp" }),
      expect.objectContaining({ url: "http://localhost:9100/mcp", name: "Notes" }),
    ]);
  });

  it("resolves every configured server when MCP is on without a selection", () => {
    const globals = [
      { id: "g-files", name: "Files", url: "http://localhost:9000/mcp" },
      { id: "g-notes", name: "Notes", url: "http://localhost:9100/mcp" },
    ];
    const resolved = resolveMcpServers({ tools: { mcp: true } }, globals);
    expect(resolved).toEqual([
      expect.objectContaining({ url: "http://localhost:9000/mcp" }),
      expect.objectContaining({ url: "http://localhost:9100/mcp" }),
    ]);
  });

  it("keeps MCP servers off while the tool is disabled", () => {
    const globals = [
      { id: "g-files", name: "Files", url: "http://localhost:9000/mcp" },
    ];
    expect(resolveMcpServers({ tools: { mcp: false } }, globals)).toEqual([]);
    expect(resolveMcpServers({}, globals)).toEqual([]);
  });

  it("respects an explicitly cleared selection", () => {
    const globals = [
      { id: "g-files", name: "Files", url: "http://localhost:9000/mcp" },
    ];
    expect(
      resolveMcpServers({ tools: { mcp: true }, mcp_local_server_ids: [] }, globals),
    ).toEqual([]);
  });

  it("does not fall back to every server when legacy entries exist", () => {
    const resolved = resolveMcpServers(
      {
        tools: { mcp: true },
        mcp_servers: [{ url: "http://legacy.test/mcp", enabled: true }],
      },
      [{ id: "g-files", name: "Files", url: "http://localhost:9000/mcp" }],
    );
    expect(resolved).toEqual([
      expect.objectContaining({ url: "http://legacy.test/mcp" }),
    ]);
  });

  it("uses the global address instead of a legacy per-chat entry", () => {
    const resolved = resolveMcpServers(
      {
        mcp_servers: [{ url: "http://old-host:9000/mcp", enabled: true }],
        mcp_local_server_ids: ["g-local"],
      },
      [
        {
          id: "g-local",
          name: "Files",
          url: "http://new-host:9000/mcp",
        },
      ],
    );
    expect(resolved).toHaveLength(1);
    expect(resolved[0]).toEqual(
      expect.objectContaining({ url: "http://new-host:9000/mcp" }),
    );
  });

  it("drops the same address when it is selected twice", () => {
    const resolved = resolveMcpServers(
      {
        mcp_servers: [{ url: "localhost:9000/mcp", enabled: true }],
        mcp_local_server_ids: ["g-local"],
      },
      [{ id: "g-local", url: "http://localhost:9000/mcp" }],
    );
    expect(resolved).toHaveLength(1);
  });

  it("activates only URL servers for the agent", () => {
    expect(
      activeMcpServers({
        tools: { mcp: true },
        mcp_servers: [{ id: "gateway-id", enabled: true }, local],
      }),
    ).toEqual([local]);
  });

  it("skips a server whose stored address is not a URL", () => {
    expect(
      activeMcpServers({
        tools: { mcp: true },
        mcp_servers: [
          { url: "julian_kunkel", enabled: true },
          { url: "https://julian_kunkel/", enabled: true },
          local,
        ],
      }),
    ).toEqual([local]);
  });
});

describe("MCP URL normalization", () => {
  it("adds a scheme to bare local addresses", () => {
    expect(normalizeMcpUrl("localhost:9000/mcp")).toBe(
      "http://localhost:9000/mcp",
    );
    expect(normalizeMcpUrl("127.0.0.1:9000")).toBe("http://127.0.0.1:9000/");
  });

  it("defaults other bare hosts to https", () => {
    expect(normalizeMcpUrl("example.com/mcp")).toBe(
      "https://example.com/mcp",
    );
  });

  it("rejects names that are not valid host names", () => {
    expect(normalizeMcpUrl("julian_kunkel")).toBe("");
    expect(normalizeMcpUrl("https://julian_kunkel/")).toBe("");
    expect(normalizeMcpUrl("https://foo_bar.example.com/")).toBe("");
  });

  it("rejects unsupported protocols", () => {
    expect(normalizeMcpUrl("ftp://example.com")).toBe("");
  });
});

describe("MCP authorization normalization", () => {
  it("prepends Bearer to a bare token and keeps other schemes", () => {
    expect(normalizeMcpAuthorization("secret-token")).toBe(
      "Bearer secret-token",
    );
    expect(normalizeMcpAuthorization("  secret-token  ")).toBe(
      "Bearer secret-token",
    );
    expect(normalizeMcpAuthorization("bearer   secret-token")).toBe(
      "Bearer secret-token",
    );
    expect(normalizeMcpAuthorization("Basic dXNlcjpwYXNz")).toBe(
      "Basic dXNlcjpwYXNz",
    );
    expect(normalizeMcpAuthorization("Bearer")).toBe("");
    expect(normalizeMcpAuthorization("")).toBe("");
  });

  it("normalizes Authorization headers case-insensitively and drops empty ones", () => {
    expect(
      normalizeMcpHeaders({
        authorization: "secret-token",
        "X-Custom": "value",
      }),
    ).toEqual({
      Authorization: "Bearer secret-token",
      "X-Custom": "value",
    });
    expect(normalizeMcpHeaders({ Authorization: "  " })).toBeUndefined();
  });
});

describe("MCP transport security", () => {
  it("marks https and warns about plain http outside localhost", () => {
    expect(getMcpTransportSecurity("https://mcp.example.org/mcp")).toBe("https");
    expect(getMcpTransportSecurity("mcp.example.org/mcp")).toBe("https");
    expect(getMcpTransportSecurity("http://localhost:9000/mcp")).toBe(
      "http-local",
    );
    expect(getMcpTransportSecurity("http://127.0.0.1:9000/mcp")).toBe(
      "http-local",
    );
    expect(getMcpTransportSecurity("http://[::1]:9000/mcp")).toBe("http-local");
    expect(getMcpTransportSecurity("http://mcp.example.org/mcp")).toBe(
      "http-insecure",
    );
    expect(getMcpTransportSecurity("not a url")).toBe("none");
  });
});

describe("MCP server name changes", () => {
  it("asks when the reported name differs and accepts the new name", async () => {
    sdk.names.set("http://name-a.test/mcp", "New Name");
    const onNameMismatch = vi.fn(async () => true);

    const { tools } = await connectMcpServers(
      [{ url: "http://name-a.test/mcp", enabled: true, name: "Old Name" }],
      new Set(),
      { onNameMismatch },
    );

    expect(onNameMismatch).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Old Name" }),
      "New Name",
    );
    expect(tools.map((tool) => tool.name)).toEqual([
      expect.stringMatching(/^New_Name__echo/),
    ]);
  });

  it("skips the server when the user declines the name change", async () => {
    sdk.names.set("http://name-b.test/mcp", "New Name");
    const onNameMismatch = vi.fn(async () => false);

    const { tools } = await connectMcpServers(
      [{ url: "http://name-b.test/mcp", enabled: true, name: "Old Name" }],
      new Set(),
      { onNameMismatch },
    );

    expect(onNameMismatch).toHaveBeenCalledTimes(1);
    expect(tools).toHaveLength(0);
  });

  it("does not ask when the name matches or was never saved", async () => {
    sdk.names.set("http://name-c.test/mcp", "Same Name");
    sdk.names.set("http://name-d.test/mcp", "Any Name");
    const onNameMismatch = vi.fn(async () => false);

    const { tools } = await connectMcpServers(
      [
        { url: "http://name-c.test/mcp", enabled: true, name: "Same Name" },
        { url: "http://name-d.test/mcp", enabled: true },
      ],
      new Set(),
      { onNameMismatch },
    );

    expect(onNameMismatch).not.toHaveBeenCalled();
    expect(tools).toHaveLength(2);
  });
});

describe("MCP tool confirmation", () => {
  it("runs a tool directly when the policy is always", async () => {
    sdk.names.set("http://always.test/mcp", "Always Server");
    const { tools } = await connectMcpServers(
      [{ url: "http://always.test/mcp", enabled: true }],
      new Set(),
      { confirm: false },
    );

    expect(tools).toHaveLength(1);
    await tools[0].execute("call-1", { text: "hi" }, undefined);

    expect(requestMcpConfirmation).not.toHaveBeenCalled();
  });

  it("asks before a tool call by default", async () => {
    vi.mocked(requestMcpConfirmation).mockClear();
    sdk.names.set("http://ask.test/mcp", "Ask Server");
    const { tools } = await connectMcpServers(
      [{ url: "http://ask.test/mcp", enabled: true }],
      new Set(),
    );

    await tools[0].execute("call-2", { text: "hi" }, undefined);

    expect(requestMcpConfirmation).toHaveBeenCalledWith(
      expect.objectContaining({ server: "http://ask.test/mcp", tool: "echo" }),
      undefined,
    );
  });

  it("runs every tool of a trusted server without confirmation", async () => {
    vi.mocked(requestMcpConfirmation).mockClear();
    sdk.names.set("https://trusted.test/mcp", "Trusted Server");
    const { tools } = await connectMcpServers(
      [
        {
          url: "https://trusted.test/mcp",
          enabled: true,
          trusted: true,
        },
      ],
      new Set(),
      { policy: "ask" },
    );

    await tools[0].execute("call-trusted", { text: "hi" }, undefined);

    expect(requestMcpConfirmation).not.toHaveBeenCalled();
  });

  it("still asks when a trusted server marks one tool as ask", async () => {
    vi.mocked(requestMcpConfirmation).mockClear();
    sdk.names.set("https://trusted-exception.test/mcp", "Trusted Exception");
    const { tools } = await connectMcpServers(
      [
        {
          url: "https://trusted-exception.test/mcp",
          enabled: true,
          trusted: true,
          toolPolicies: { echo: "ask" },
        },
      ],
      new Set(),
      { policy: "ask" },
    );

    await tools[0].execute("call-trusted-exception", {}, undefined);

    expect(requestMcpConfirmation).toHaveBeenCalledWith(
      expect.objectContaining({
        server: "https://trusted-exception.test/mcp",
        tool: "echo",
      }),
      undefined,
    );
  });

  it("allows an individual tool on an untrusted server", async () => {
    vi.mocked(requestMcpConfirmation).mockClear();
    sdk.names.set("https://untrusted-allow.test/mcp", "Untrusted Allow");
    const { tools } = await connectMcpServers(
      [
        {
          url: "https://untrusted-allow.test/mcp",
          enabled: true,
          toolPolicies: { echo: "allow" },
        },
      ],
      new Set(),
      { policy: "ask" },
    );

    await tools[0].execute("call-untrusted-allow", {}, undefined);

    expect(requestMcpConfirmation).not.toHaveBeenCalled();
  });

  it("lets a per-tool ask override the global always policy", () => {
    expect(
      mcpToolNeedsConfirmation(
        {
          url: "https://trusted.test/mcp",
          trusted: true,
          toolPolicies: { echo: "ask" },
        },
        "echo",
        "always",
      ),
    ).toBe(true);
    expect(
      mcpToolNeedsConfirmation(
        { url: "https://trusted.test/mcp", trusted: true },
        "echo",
        "ask",
      ),
    ).toBe(false);
  });

  it("does not allow trust or per-tool allow on plain remote HTTP", () => {
    expect(
      mcpToolNeedsConfirmation(
        { url: "http://remote.test/mcp", trusted: true },
        "echo",
        "ask",
      ),
    ).toBe(true);
    expect(
      mcpToolNeedsConfirmation(
        {
          url: "http://remote.test/mcp",
          toolPolicies: { echo: "allow" },
        },
        "echo",
        "ask",
      ),
    ).toBe(true);
    expect(
      mcpToolNeedsConfirmation(
        { url: "http://remote.test/mcp" },
        "echo",
        "always",
      ),
    ).toBe(true);
    expect(
      mcpToolNeedsConfirmation(
        { url: "http://localhost:9000/mcp", trusted: true },
        "echo",
        "ask",
      ),
    ).toBe(false);
  });
});

describe("MCP structured content", () => {
  it("forwards structuredContent when the text content is only a summary", async () => {
    sdk.callResult = {
      content: [{ type: "text", text: "2 workflows listed." }],
      structuredContent: {
        workflows: [{ id: "wf-1", title: "Review" }, { id: "wf-2", title: "Publish" }],
      },
    };
    try {
      sdk.names.set("http://structured.test/mcp", "Structured Server");
      const { tools } = await connectMcpServers(
        [{ url: "http://structured.test/mcp", enabled: true }],
        new Set(),
        { confirm: false },
      );

      const result = await tools[0].execute("call-structured", {}, undefined);
      const text = result.content
        .filter((part: any) => part.type === "text")
        .map((part: any) => part.text)
        .join("\n");
      expect(text).toContain("2 workflows listed.");
      expect(text).toContain('"workflows":[{"id":"wf-1","title":"Review"},{"id":"wf-2","title":"Publish"}]');

      const called = await callMcpServerTool(
        { url: "http://structured.test/mcp", enabled: true },
        "echo",
        {},
      );
      expect(called).toContain("2 workflows listed.");
      expect(called).toContain('"id":"wf-1"');

      const raw = (await callMcpServerToolResult(
        { url: "http://structured.test/mcp", enabled: true },
        "echo",
        {},
      )) as any;
      expect(raw.structuredContent.workflows).toHaveLength(2);
      expect(raw.content.map((part: any) => part.text).join("\n")).toContain(
        '"id":"wf-1"',
      );
    } finally {
      sdk.callResult = undefined;
    }
  });
});

describe("MCP resources, prompts and result limits", () => {
  it("exposes resources and prompts as synthetic tools", async () => {
    sdk.resources = [
      { uri: "memo://notes", name: "Notes", mimeType: "text/plain" },
    ];
    sdk.prompts = [{ name: "summarize", description: "Summarize a text" }];
    try {
      sdk.names.set("http://resources.test/mcp", "Resource Server");
      const { tools } = await connectMcpServers(
        [{ url: "http://resources.test/mcp", enabled: true, trusted: true }],
        new Set(),
        { policy: "ask" },
      );
      const names = tools.map((tool) => tool.name);
      expect(names).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/__list_resources$/),
          expect.stringMatching(/__read_resource$/),
          expect.stringMatching(/__list_prompts$/),
          expect.stringMatching(/__get_prompt$/),
        ]),
      );
      const listResources = tools.find((tool) => tool.name.endsWith("__list_resources"))!;
      const listed = await listResources.execute("call-r", {}, undefined);
      expect((listed.content[0] as any).text).toContain("memo://notes");

      const readResource = tools.find((tool) => tool.name.endsWith("__read_resource"))!;
      const read = await readResource.execute("call-rr", { uri: "memo://notes" }, undefined);
      expect((read.content[0] as any).text).toBe("resource text");

      const getPrompt = tools.find((tool) => tool.name.endsWith("__get_prompt"))!;
      const prompt = await getPrompt.execute("call-p", { name: "summarize" }, undefined);
      expect((prompt.content[0] as any).text).toContain("prompt body:summarize");
    } finally {
      sdk.resources = [];
      sdk.prompts = [];
      sdk.resourceContents = undefined;
    }
  });

  it("attaches binary resources read through resource tools", async () => {
    sdk.resources = [
      {
        uri: "memo://attachments/att_0690c924",
        name: "Paper",
        mimeType: "application/pdf",
      },
    ];
    sdk.resourceContents = {
      contents: [
        {
          uri: "memo://attachments/att_0690c924",
          mimeType: "application/pdf",
          blob: "JVBERi0xLjQ=",
        },
      ],
    };
    try {
      sdk.names.set("http://resources.test/mcp", "Resource Server");
      const attachFile = vi.fn();
      const { tools } = await connectMcpServers(
        [{ url: "http://resources.test/mcp", enabled: true, trusted: true }],
        new Set(),
        { policy: "ask", attachFile },
      );
      const readResource = tools.find((tool) => tool.name.endsWith("__read_resource"))!;
      const read = await readResource.execute(
        "call-rr",
        { uri: "memo://attachments/att_0690c924" },
        undefined,
      );

      expect(attachFile).toHaveBeenCalledWith({
        name: "att_0690c924.pdf",
        mimeType: "application/pdf",
        data: "JVBERi0xLjQ=",
        uri: "memo://attachments/att_0690c924",
      });
      expect((read.content[0] as any).text).toContain(
        "[Attached att_0690c924.pdf (application/pdf)",
      );
    } finally {
      sdk.resources = [];
      sdk.resourceContents = undefined;
    }
  });

  it("attaches binary resources returned by a tool call", async () => {
    sdk.callResult = {
      content: [
        {
          type: "resource",
          resource: {
            uri: "memo://attachments/att_tool",
            mimeType: "application/pdf",
            blob: "JVBERi0xLjQ=",
          },
        },
      ],
    };
    try {
      sdk.names.set("http://resources.test/mcp", "Resource Server");
      const attachFile = vi.fn();
      const { tools } = await connectMcpServers(
        [{ url: "http://resources.test/mcp", enabled: true, trusted: true }],
        new Set(),
        { policy: "ask", attachFile },
      );
      const tool = tools.find((entry) => entry.name.endsWith("__echo"))!;
      const result = await tool.execute("call-echo", {}, undefined);

      expect(attachFile).toHaveBeenCalledWith({
        name: "att_tool.pdf",
        mimeType: "application/pdf",
        data: "JVBERi0xLjQ=",
        uri: "memo://attachments/att_tool",
      });
      expect((result.content[0] as any).text).toContain(
        "[Attached att_tool.pdf (application/pdf)",
      );
    } finally {
      sdk.callResult = undefined;
      sdk.resources = [];
    }
  });

  it("removes tools marked never and truncates large tool results", async () => {
    sdk.callResult = { content: [{ type: "text", text: "x".repeat(50005) }] };
    try {
      sdk.names.set("http://never.test/mcp", "Never Server");
      const { tools } = await connectMcpServers(
        [
          {
            url: "http://never.test/mcp",
            enabled: true,
            toolPolicies: { echo: "never" },
          },
        ],
        new Set(),
        { policy: "ask" },
      );
      expect(tools).toHaveLength(0);

      const text = await callMcpServerTool(
        { url: "http://never.test/mcp", enabled: true },
        "echo",
        {},
      );
      expect(text).toContain("[... truncated");
      expect(text.length).toBeLessThan(51000);
    } finally {
      sdk.callResult = undefined;
    }
  });
});

describe("MCP connections use the URL the settings test uses", () => {
  it("adds the scheme a stored url left out", async () => {
    sdk.names.set("http://localhost:9000/mcp", "Bare Url Server");

    // The settings keep what the user typed; `new URL("localhost:9000/mcp")` would read
    // `localhost:` as the scheme, so the bridge failed where the test button succeeded.
    const result = await testMcpServer({ url: "localhost:9000/mcp", enabled: true });

    expect(result.name).toBe("Bare Url Server");
    expect(getMcpServerStatus("http://localhost:9000/mcp")).toBe("ready");
  });

  it("names the address and the causes when the browser blocks the request", async () => {
    sdk.fetchFailures.add("http://blocked.test/mcp");

    // A tool result reaches the model and the chat, so the bare browser wording is not
    // enough to act on: the url, CORS and mixed content all have to be in the message.
    await expect(
      testMcpServer({ url: "http://blocked.test/mcp", enabled: true }),
    ).rejects.toThrow(
      /Could not reach the MCP server at http:\/\/blocked\.test\/mcp.*CORS/,
    );
    expect(getMcpServerStatus("http://blocked.test/mcp")).toBe("error");
  });
});

describe("browser extension server", () => {
  it("keeps the built-in extension server out of the MCP resolution and policy", () => {
    const extensionUrl =
      "chrome-extension://bknpgnjodjmejhlbenhmppbhkbfcglfo/mcp";
    const globals = [
      { id: "ext", name: "Browser control", url: extensionUrl },
      { id: "notes", name: "Notes", url: "http://localhost:9000/mcp" },
    ];
    expect(enabledBrowserExtensionServers(globals)).toEqual([
      {
        url: extensionUrl,
        name: "Browser control",
        enabled: true,
        globalId: "ext",
      },
    ]);
    expect(
      enabledBrowserExtensionServers([
        { id: "ext", url: extensionUrl, disabled: true },
      ]),
    ).toEqual([]);
    const resolved = resolveMcpServers(
      { mcp_local_server_ids: ["ext", "notes"] },
      globals,
    );
    expect(resolved.map((server) => server.url)).toEqual([
      "http://localhost:9000/mcp",
    ]);
  });

  it("keeps the two per-action columns and hides an action only when both are never", () => {
    const extensionUrl =
      "chrome-extension://bknpgnjodjmejhlbenhmppbhkbfcglfo/mcp";
    const [server] = enabledBrowserExtensionServers([
      {
        id: "ext",
        name: "Browser control",
        url: extensionUrl,
        existingToolPolicies: { browser_read: "never", browser_open: "allow" },
        selfCreatedToolPolicies: { browser_read: "never", browser_close_tab: "allow" },
      },
    ]);
    expect(server.existingToolPolicies).toMatchObject({
      browser_read: "never",
      browser_open: "allow",
    });
    expect(server.selfCreatedToolPolicies).toMatchObject({
      browser_read: "never",
      browser_close_tab: "allow",
    });
    // browser_read is never on both columns; the others stay available.
    expect(server.toolPolicies).toEqual({ browser_read: "never" });
  });

  it("uses the extension transport for chrome-extension URLs", async () => {
    const extensionUrl =
      "chrome-extension://bknpgnjodjmejhlbenhmppbhkbfcglfo/mcp";
    sdk.names.set(extensionUrl, "chromium-mcp");

    const result = await testMcpServer({ url: extensionUrl, enabled: true });
    expect(result).toEqual({ name: "chromium-mcp", toolCount: 1 });
    expect(getMcpServerStatus(extensionUrl)).toBe("ready");
  });
});

describe("MCP server status", () => {
  it("records a working server and announces it, so a light can turn green", async () => {
    const events: Array<{ url?: string; status?: string }> = [];
    const onStatus = (event: Event) =>
      events.push((event as CustomEvent).detail);
    window.addEventListener("chatai:mcp-status", onStatus);

    await testMcpServer({ url: "http://status-ok.test/mcp", enabled: true });

    window.removeEventListener("chatai:mcp-status", onStatus);
    expect(getMcpServerStatus("http://status-ok.test/mcp")).toBe("ready");
    expect(events).toContainEqual({
      url: "http://status-ok.test/mcp",
      status: "ready",
    });
  });

  it("records a server that cannot be reached as an error", async () => {
    sdk.failing.add("http://status-bad.test/mcp");

    await expect(
      testMcpServer({ url: "http://status-bad.test/mcp", enabled: true }),
    ).rejects.toThrow("unreachable");

    expect(getMcpServerStatus("http://status-bad.test/mcp")).toBe("error");
    expect(getMcpServerStatus("http://status-unknown.test/mcp")).toBeUndefined();
  });
});

describe("MCP server details", () => {
  it("reports the implementation, protocol version, capabilities and tools", async () => {
    const details = await describeMcpServer({
      url: "http://details.test/mcp",
      enabled: true,
    });

    expect(details).toMatchObject({
      name: "server",
      title: "server title",
      version: "1.2.3",
      description: "server description",
      websiteUrl: "https://example.test/server",
      protocolVersion: "2025-06-18",
      instructions: "Use the echo tool.",
    });
    expect(details.capabilities).toContainEqual({
      name: "tools",
      detail: "listChanged",
    });
    expect(details.capabilities).toContainEqual({
      name: "resources",
      detail: undefined,
    });
    expect(details.tools).toEqual([
      { name: "echo", title: "Echo", description: "Returns its input." },
    ]);
  });
});
