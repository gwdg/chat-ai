import { beforeEach, describe, expect, it, vi } from "vitest";
import { chatCompletions, dropToolsForReasoning } from "../chatCompletions";
import { createBackendClient } from "../openaiClient";

vi.mock("../openaiClient", () => ({
  createBackendClient: vi.fn(),
}));

const create = vi.fn(async (params) => ({ choices: [{ message: { content: "ok" } }] }));

const conversation = (settings) => ({
  settings: {
    model: { id: "test-model" },
    temperature: 0.5,
    top_p: 0.5,
    ...settings,
  },
  messages: [{ role: "user", content: "hello" }],
});

describe("chatCompletions request shaping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createBackendClient).mockReturnValue({
      chat: { completions: { create } },
    });
  });

  it("forwards function tools when enable_tools is off", async () => {
    const iterator = chatCompletions(
      conversation({
        function_tools: [{ type: "function", function: { name: "list_memories" } }],
        tool_choice: "auto",
      }),
      5000,
      false,
    );
    await iterator.next();

    const params = create.mock.calls[0][0];
    expect(params.tools).toEqual([
      { type: "function", function: { name: "list_memories" } },
    ]);
    expect(params.tool_choice).toBe("auto");
    expect(params.enable_tools).toBeUndefined();
  });

  it("merges function tools with gateway tools when enable_tools is on", async () => {
    const iterator = chatCompletions(
      conversation({
        enable_tools: true,
        tools: [{ type: "web_search" }],
        function_tools: [
          { type: "function", function: { name: "demo__ping" } },
        ],
        tool_choice: "auto",
      }),
      5000,
      false,
    );
    await iterator.next();

    const params = create.mock.calls[0][0];
    expect(params.enable_tools).toBe(true);
    expect(params.tools).toEqual([
      { type: "web_search" },
      { type: "function", function: { name: "demo__ping" } },
    ]);
    expect(params.tool_choice).toBe("auto");
  });

  it("never sends an MCP field: servers are connected in the browser", async () => {
    const iterator = chatCompletions(
      conversation({
        tools: { mcp: true },
        mcp_servers: [
          { url: "http://localhost:9000/mcp", enabled: true },
          { id: "legacy-gateway", enabled: true },
        ],
      }),
      5000,
      false,
    );
    await iterator.next();

    expect(create.mock.calls[0][0]["mcp-servers"]).toBeUndefined();
  });

  it("passes a usage-only chunk through and keeps its token counts", async () => {
    // `stream_options.include_usage` closes the stream with a chunk that has no
    // choices. Dropping it lost the usage of every turn and logged a warning.
    create.mockImplementation(async function* chunks() {
      yield { choices: [{ delta: { content: "Hi" } }] };
      yield { choices: [], usage: { total_tokens: 7 } };
      yield { choices: [{ delta: {}, finish_reason: "stop" }] };
      yield { choices: [], usage: { total_tokens: 11 } };
    });

    const iterator = chatCompletions(conversation({}), 5000, true);
    const chunks = [];
    let step = await iterator.next();
    while (!step.done) {
      chunks.push(step.value);
      step = await iterator.next();
    }

    expect(chunks).toHaveLength(4);
    expect(chunks[1]).toEqual({ choices: [], usage: { total_tokens: 7 } });
    expect(step.value).toEqual({
      answer: "Hi",
      usage: { total_tokens: 11 },
    });
  });

  it("silently drops tools for an external model with reasoning on", async () => {
    const iterator = chatCompletions(
      conversation({
        model: { id: "openai-gpt6-astra", name: "OpenAI GPT-6 Astra (External)" },
        reasoning_effort: 2,
        function_tools: [{ type: "function", function: { name: "look" } }],
        tool_choice: "auto",
      }),
      5000,
      false,
    );
    await iterator.next();

    const params = create.mock.calls[0][0];
    expect(params.reasoning_effort).toBe("high");
    expect(params.tools).toBeUndefined();
    expect(params.tool_choice).toBeUndefined();
  });

  it("keeps tools when the external model's level is none", async () => {
    const iterator = chatCompletions(
      conversation({
        model: { id: "openai-gpt5.2", name: "OpenAI GPT-5.2 (External)" },
        reasoning_effort: 0,
        function_tools: [{ type: "function", function: { name: "look" } }],
        tool_choice: "auto",
      }),
      5000,
      false,
    );
    await iterator.next();

    const params = create.mock.calls[0][0];
    expect(params.reasoning_effort).toBe("none");
    expect(params.tools).toHaveLength(1);
    expect(params.tool_choice).toBe("auto");
  });
  it("ends quietly when aborted before the response headers arrive", async () => {
    // `fetchClient` names this error APIUserAbortError; treating it as a real
    // failure escaped the caller's cancellation path and left a team message loading.
    create.mockRejectedValueOnce(
      Object.assign(new Error("Request was aborted."), {
        name: "APIUserAbortError",
      }),
    );

    const iterator = chatCompletions(conversation({}), 5000, true);
    await expect(iterator.next()).resolves.toMatchObject({ done: true });
  });
});

describe("dropToolsForReasoning", () => {
  const external = { id: "openai-gpt6-astra", name: "OpenAI GPT-6 Astra (External)" };

  it("drops tools only for an external model with a real reasoning level", () => {
    expect(dropToolsForReasoning(external, { reasoning_effort: 2 })).toBe(true);
    expect(dropToolsForReasoning({ id: "openai-gpt6-astra" }, { reasoning_effort: 1 })).toBe(true);
    expect(dropToolsForReasoning(external, { reasoning_effort: 0 })).toBe(true);
    expect(dropToolsForReasoning({ id: "openai-gpt5.2" }, { reasoning_effort: 0 })).toBe(false);
    expect(dropToolsForReasoning({ id: "qwen3.5-122b-a10b" }, { reasoning_effort: 2 })).toBe(false);
  });
});
