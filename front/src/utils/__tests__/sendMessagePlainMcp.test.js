import { beforeEach, describe, expect, it, vi } from "vitest";

const { chatCompletions, connectMcpServers } = vi.hoisted(() => ({
  chatCompletions: vi.fn(),
  connectMcpServers: vi.fn(),
}));

vi.mock("../../apis/chatCompletions", () => ({ chatCompletions }));
vi.mock("../../agent/mcp", async (importOriginal) => ({
  ...(await importOriginal()),
  connectMcpServers,
}));
vi.mock("../../apis/agentEndpoints", async (importOriginal) => ({
  ...(await importOriginal()),
  isAgentEnabled: () => true,
}));

import sendMessage from "../sendMessage";

const tool = {
  name: "demo__ping",
  description: "Ping the demo server",
  parameters: { type: "object", properties: { value: { type: "string" } } },
  execute: vi.fn(async (_id, args) => ({
    content: [{ type: "text", text: `pong ${args.value}` }],
  })),
};

const state = () => ({
  id: "conversation-mcp",
  settings: {
    model: { id: "some-tool-model" },
    agentic_mode: false,
    enable_tools: false,
    tools: { web_search: false, arcana: false, mcp: true },
    mcp_servers: [{ url: "http://localhost:9000/mcp", enabled: true }],
  },
  messages: [
    { role: "system", content: [{ type: "text", text: "system prompt" }] },
    { role: "user", content: [{ type: "text", text: "ping it" }] },
  ],
});

beforeEach(() => {
  chatCompletions.mockReset();
  connectMcpServers.mockReset();
  tool.execute.mockClear();
  connectMcpServers.mockResolvedValue({ tools: [tool] });
});

describe("plain chat MCP tools", () => {
  it("connects the selected MCP servers and runs their function tools", async () => {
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
                    function: { name: "demo__ping", arguments: '{"value":' },
                  },
                ],
              },
            },
          ],
        };
        yield {
          choices: [
            {
              delta: {
                tool_calls: [
                  { index: 0, function: { arguments: '"hi"}' } },
                ],
              },
            },
          ],
        };
        return;
      }
      yield { choices: [{ delta: { content: "Result: pong hi" } }] };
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
    });

    expect(connectMcpServers).toHaveBeenCalledTimes(1);
    expect(connectMcpServers.mock.calls[0][0]).toEqual([
      { url: "http://localhost:9000/mcp", enabled: true },
    ]);
    expect(connectMcpServers.mock.calls[0][2]).toMatchObject({
      policy: "ask",
    });

    const firstRequest = chatCompletions.mock.calls[0][0];
    // The plain path runs tools in the browser as function tools. It must not
    // route through the server-side tool gateway, which hides function tools.
    expect(firstRequest.settings.enable_tools).toBeUndefined();
    expect(firstRequest.settings.tools).toEqual([]);
    expect(firstRequest.settings.tool_choice).toBe("auto");
    expect(
      firstRequest.settings.function_tools.map(
        (definition) => definition.function.name,
      ),
    ).toEqual(["demo__ping"]);

    expect(tool.execute).toHaveBeenCalledWith("call-1", { value: "hi" });
    const secondRequest = chatCompletions.mock.calls[1][0];
    expect(secondRequest.messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          role: "assistant",
          tool_calls: [
            expect.objectContaining({
              id: "call-1",
              function: expect.objectContaining({ name: "demo__ping" }),
            }),
          ],
        }),
        { role: "tool", tool_call_id: "call-1", content: "pong hi" },
      ]),
    );

    const assistant = current.messages.find(
      (message) => message.role === "assistant",
    );
    expect(assistant.content[0].text).toBe("Result: pong hi");
  });

  it("keeps server-side gateway tool types off the plain path", async () => {
    chatCompletions.mockImplementation(async function* () {
      yield { choices: [{ delta: { content: "ok" } }] };
    });
    let current = {
      ...state(),
      settings: {
        ...state().settings,
        model: {
          id: "external-model",
          name: "External Model (External)",
          external: true,
        },
        tools: {
          web_search: true,
          arcana: false,
          mcp: true,
          image_generation: true,
        },
      },
    };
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
    });

    const request = chatCompletions.mock.calls[0][0];
    expect(request.settings.enable_tools).toBeUndefined();
    expect(request.settings.tools).toEqual([]);
    expect(request.settings.tool_choice).toBe("auto");
    expect(
      request.settings.function_tools.map(
        (definition) => definition.function.name,
      ),
    ).toEqual(
      expect.arrayContaining(["web_search", "generate_image", "demo__ping"]),
    );
  });

  it("offers the document and image app tools on the plain chat path", async () => {
    chatCompletions.mockImplementation(async function* () {
      yield { choices: [{ delta: { content: "ok" } }] };
    });
    let current = {
      ...state(),
      settings: {
        ...state().settings,
        tools: {
          web_search: false,
          arcana: false,
          mcp: false,
          create_docx: true,
          image_analysis: true,
        },
        mcp_servers: [],
      },
    };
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
    });

    const request = chatCompletions.mock.calls[0][0];
    expect(
      request.settings.function_tools.map(
        (definition) => definition.function.name,
      ),
    ).toEqual(expect.arrayContaining(["create_docx", "explain_image"]));
  });

  it("leaves the user's MCP servers out when the policy is never", async () => {
    chatCompletions.mockImplementation(async function* () {
      yield { choices: [{ delta: { content: "No MCP" } }] };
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
    });

    expect(connectMcpServers).not.toHaveBeenCalled();
    const request = chatCompletions.mock.calls[0][0];
    expect(request.settings.function_tools).toBeUndefined();
  });

  it("leaves web search and MCP out of a confidential chat", async () => {
    chatCompletions.mockImplementation(async function* () {
      yield { choices: [{ delta: { content: "Confidential" } }] };
    });
    let current = {
      ...state(),
      settings: {
        ...state().settings,
        data_classification: "confidential",
        tools: { web_search: true, arcana: false, mcp: true },
      },
    };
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
    });

    expect(connectMcpServers).not.toHaveBeenCalled();
    const request = chatCompletions.mock.calls[0][0];
    expect(
      (request.settings.function_tools || []).map(
        (definition) => definition.function.name,
      ),
    ).not.toEqual(expect.arrayContaining(["web_search", "demo__ping"]));
  });

  it("persists a confirmed server rename to the global MCP definition", async () => {
    chatCompletions.mockImplementation(async function* () {
      yield { choices: [{ delta: { content: "ok" } }] };
    });
    let options;
    connectMcpServers.mockImplementation(async (_servers, _names, opts) => {
      options = opts;
      return { tools: [tool] };
    });
    let modal;
    const openModal = vi.fn((type, props) => {
      modal = { type, props };
    });
    const dispatch = vi.fn();
    let current = {
      ...state(),
      settings: {
        ...state().settings,
        mcp_servers: [],
        mcp_local_server_ids: ["global-mcp"],
      },
    };
    await sendMessage({
      localState: current,
      setLocalState: (updater) => {
        current = typeof updater === "function" ? updater(current) : updater;
      },
      globalMcpServers: [
        { id: "global-mcp", url: "http://localhost:9000/mcp", name: "Old Name" },
      ],
      memories: [],
      openModal,
      notifyError: vi.fn(),
      notifySuccess: vi.fn(),
      dispatch,
      timeout: 30000,
    });

    const resolved = connectMcpServers.mock.calls[0][0][0];
    expect(resolved.globalId).toBe("global-mcp");
    const accepted = options.onNameMismatch(resolved, "New Name");

    expect(modal.type).toBe("mcpNameChange");
    modal.props.onConfirm();

    await expect(accepted).resolves.toBe(true);
    expect(dispatch).toHaveBeenCalledWith({
      type: "user_settings/updateMcpServer",
      payload: { id: "global-mcp", patch: { name: "New Name" } },
    });
  });
});
