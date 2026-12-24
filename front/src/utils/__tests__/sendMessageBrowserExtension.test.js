import { beforeEach, describe, expect, it, vi } from "vitest";

const { chatCompletions, connectMcpServers } = vi.hoisted(() => ({
  chatCompletions: vi.fn(),
  connectMcpServers: vi.fn(),
}));

const EXT_URL = "chrome-extension://bknpgnjodjmejhlbenhmppbhkbfcglfo/mcp";

vi.mock("../../apis/chatCompletions", () => ({ chatCompletions }));
vi.mock("../../agent/mcp", async (importOriginal) => ({
  ...(await importOriginal()),
  connectMcpServers,
}));
vi.mock("../../apis/agentEndpoints", async (importOriginal) => ({
  ...(await importOriginal()),
  isAgentEnabled: () => true,
}));
vi.mock("../../config/deployment", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    isFeatureEnabled: (name) =>
      name === "mcp_servers" ? false : actual.isFeatureEnabled(name),
  };
});
vi.mock("../../config/brandPolicy", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    isBrandExternalAllowed: (name) =>
      name === "mcp" ? false : actual.isBrandExternalAllowed(name),
  };
});

import sendMessage from "../sendMessage";

const tool = {
  name: "chromium_mcp__browser_open",
  description: "Open a page",
  parameters: { type: "object", properties: { url: { type: "string" } } },
  execute: vi.fn(async (_id, args) => ({
    content: [{ type: "text", text: `opened ${args.url}` }],
  })),
};

const state = () => ({
  id: "conversation-extension",
  settings: {
    model: { id: "some-tool-model" },
    agentic_mode: false,
    enable_tools: false,
    tools: { web_search: false, arcana: false, mcp: false },
  },
  messages: [
    { role: "system", content: [{ type: "text", text: "system prompt" }] },
    { role: "user", content: [{ type: "text", text: "open example.com" }] },
  ],
});

beforeEach(() => {
  chatCompletions.mockReset();
  connectMcpServers.mockReset();
  tool.execute.mockClear();
  connectMcpServers.mockResolvedValue({ tools: [tool] });
});

describe("browser extension tools on the plain chat path", () => {
  it("runs even with the MCP feature, MCP switch and MCP policy off", async () => {
    let round = 0;
    chatCompletions.mockImplementation(async function* () {
      round += 1;
      if (round === 1) {
        yield {
          choices: [
            {
              delta: {
                tool_calls: [
                  {
                    index: 0,
                    id: "call-1",
                    function: {
                      name: "chromium_mcp__browser_open",
                      arguments: '{"url":"https://example.com"}',
                    },
                  },
                ],
              },
            },
          ],
        };
        return;
      }
      yield { choices: [{ delta: { content: "Done." } }] };
    });

    let current = state();
    await sendMessage({
      localState: current,
      setLocalState: (updater) => {
        current = typeof updater === "function" ? updater(current) : updater;
      },
      memories: [],
      openModal: vi.fn(),
      notifyError: vi.fn(),
      notifySuccess: vi.fn(),
      dispatch: vi.fn(),
      timeout: 30000,
      mcpToolPolicy: "never",
      globalMcpServers: [
        { id: "browser-extension", name: "Browser control", url: EXT_URL },
      ],
    });

    // Only the extension server is connected, and directly (no MCP confirmation).
    expect(connectMcpServers).toHaveBeenCalledTimes(1);
    expect(connectMcpServers.mock.calls[0][0]).toEqual([
      { url: EXT_URL, name: "Browser control", enabled: true, globalId: "browser-extension" },
    ]);
    expect(connectMcpServers.mock.calls[0][2]).toMatchObject({
      policy: "always",
    });

    const request = chatCompletions.mock.calls[0][0];
    expect(
      request.settings.function_tools.map(
        (definition) => definition.function.name,
      ),
    ).toContain("chromium_mcp__browser_open");
    expect(tool.execute).toHaveBeenCalledWith("call-1", {
      url: "https://example.com",
    });
    expect(
      request.messages.find((message) => message.role === "system")?.content,
    ).toContain("Browser extension tools");
  });

  it("stays off in a chat whose browser_extension switch is off", async () => {
    chatCompletions.mockImplementation(async function* () {
      yield { choices: [{ delta: { content: "ok" } }] };
    });
    let current = state();
    current.settings.tools.browser_extension = false;
    await sendMessage({
      localState: current,
      setLocalState: (updater) => {
        current = typeof updater === "function" ? updater(current) : updater;
      },
      memories: [],
      openModal: vi.fn(),
      notifyError: vi.fn(),
      notifySuccess: vi.fn(),
      dispatch: vi.fn(),
      timeout: 30000,
      globalMcpServers: [
        { id: "browser-extension", name: "Browser control", url: EXT_URL },
      ],
    });

    expect(connectMcpServers).not.toHaveBeenCalled();
    expect(
      chatCompletions.mock.calls[0][0].settings.function_tools ?? [],
    ).toEqual([]);
  });
});
