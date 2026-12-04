import { beforeEach, describe, expect, it, vi } from "vitest";
import { chatCompletions } from "../chatCompletions";
import {
  responsesCompletions,
  toResponsesInput,
  toResponsesTools,
  usesResponsesApi,
} from "../responsesCompletions";
import { createBackendClient } from "../openaiClient";

vi.mock("../openaiClient", () => ({
  createBackendClient: vi.fn(),
}));

const completionsCreate = vi.fn();
const responsesCreate = vi.fn();

const collect = async (iterator) => {
  const chunks = [];
  let step = await iterator.next();
  while (!step.done) {
    chunks.push(step.value);
    step = await iterator.next();
  }
  return { chunks, result: step.value };
};

const conversation = (model, settings = {}, messages = [{ role: "user", content: "hello" }]) => ({
  settings: { model: { id: model }, temperature: 0.5, top_p: 0.5, ...settings },
  messages,
});

describe("usesResponsesApi", () => {
  it("routes external models to /responses", () => {
    expect(usesResponsesApi({ id: "openai-gpt6-astra" })).toBe(true);
    expect(usesResponsesApi({ id: "openai_gpt6_astra" })).toBe(true);
    expect(
      usesResponsesApi({ id: "unknown", name: "OpenAI GPT-6 Astra (External)" }),
    ).toBe(true);
    expect(usesResponsesApi("claude-opus-5")).toBe(true);
    expect(usesResponsesApi({ id: "some-model", external: true })).toBe(true);
  });

  it("keeps local models on /chat/completions", () => {
    expect(usesResponsesApi({ id: "qwen3.5-122b-a10b" })).toBe(false);
    expect(usesResponsesApi({ id: "openai-gpt-oss-120b" })).toBe(false);
    expect(usesResponsesApi(undefined)).toBe(false);
  });
});

describe("responses request shaping", () => {
  it("moves system text to instructions and flattens a tool loop", () => {
    const { input, instructions } = toResponsesInput([
      { role: "system", content: "be brief" },
      { role: "user", content: [{ type: "text", text: "hi" }] },
      {
        role: "assistant",
        content: "checking",
        tool_calls: [
          { id: "call_1", type: "function", function: { name: "look", arguments: '{"q":1}' } },
        ],
      },
      { role: "tool", tool_call_id: "call_1", content: "result" },
    ]);

    expect(instructions).toBe("be brief");
    expect(input).toEqual([
      { role: "user", content: "hi" },
      { role: "assistant", content: "checking" },
      { type: "function_call", call_id: "call_1", name: "look", arguments: '{"q":1}' },
      { type: "function_call_output", call_id: "call_1", output: "result" },
    ]);
  });

  it("converts function tools and passes gateway tools through", () => {
    expect(
      toResponsesTools([
        {
          type: "function",
          function: { name: "look", description: "look", parameters: { type: "object" } },
        },
        { type: "web_search_preview" },
      ]),
    ).toEqual([
      { type: "function", name: "look", description: "look", parameters: { type: "object" } },
      { type: "web_search_preview" },
    ]);
  });
});

describe("responsesCompletions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createBackendClient).mockReturnValue({
      chat: { completions: { create: completionsCreate } },
      responses: { create: responsesCreate },
    });
  });

  it("sends the Responses shape with reasoning and function tools", async () => {
    responsesCreate.mockImplementation(async function* events() {
      yield { type: "response.output_text.delta", delta: "Hi" };
      yield {
        type: "response.completed",
        response: { usage: { input_tokens: 3, output_tokens: 1, total_tokens: 4 } },
      };
    });

    const iterator = responsesCompletions(
      conversation(
        "openai-gpt6-astra",
        {
          reasoning_effort: 3,
          function_tools: [
            { type: "function", function: { name: "look", parameters: { type: "object" } } },
          ],
          tool_choice: "auto",
        },
        [{ role: "system", content: "sys" }, { role: "user", content: "hello" }],
      ),
      5000,
      true,
    );
    const { chunks, result } = await collect(iterator);

    const params = responsesCreate.mock.calls[0][0];
    expect(params.model).toBe("openai-gpt6-astra");
    expect(params.instructions).toBe("sys");
    expect(params.input).toEqual([{ role: "user", content: "hello" }]);
    expect(params.reasoning).toEqual({ effort: "xhigh" });
    expect(params.tools).toEqual([
      { type: "function", name: "look", parameters: { type: "object" } },
    ]);
    expect(params.tool_choice).toBe("auto");
    expect(params.store).toBe(false);
    expect(chunks[0].choices[0].delta.content).toBe("Hi");
    expect(chunks.at(-1).usage.total_tokens).toBe(4);
    expect(result.answer).toBe("Hi");
  });

  it("omits the reasoning block for the off level", async () => {
    responsesCreate.mockImplementation(async function* events() {
      yield { type: "response.completed", response: { usage: {} } };
    });

    await collect(
      responsesCompletions(conversation("openai-gpt5.2", { reasoning_effort: 0 }), 5000, true),
    );

    expect(responsesCreate.mock.calls[0][0].reasoning).toBeUndefined();
  });

  it("turns function-call events into tool-call deltas", async () => {
    responsesCreate.mockImplementation(async function* events() {
      yield {
        type: "response.output_item.added",
        output_index: 0,
        item: { type: "function_call", call_id: "call_9", name: "look" },
      };
      yield {
        type: "response.function_call_arguments.delta",
        output_index: 0,
        delta: '{"q":1}',
      };
      yield { type: "response.completed", response: { usage: {} } };
    });

    const { chunks } = await collect(
      responsesCompletions(conversation("openai-gpt6-astra"), 5000, true),
    );

    const calls = chunks.flatMap((chunk) => chunk.choices?.[0]?.delta?.tool_calls ?? []);
    expect(calls[0]).toMatchObject({ id: "call_9", function: { name: "look" } });
    expect(calls[1].function.arguments).toBe('{"q":1}');
  });
});

describe("chatCompletions dispatch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createBackendClient).mockReturnValue({
      chat: { completions: { create: completionsCreate } },
      responses: { create: responsesCreate },
    });
  });

  it("uses /responses for an external model", async () => {
    responsesCreate.mockImplementation(async function* events() {
      yield { type: "response.completed", response: { usage: {} } };
    });

    await collect(chatCompletions(conversation("openai-gpt6-astra"), 5000, true));

    expect(responsesCreate).toHaveBeenCalledTimes(1);
    expect(completionsCreate).not.toHaveBeenCalled();
  });

  it("keeps an internal model on /chat/completions", async () => {
    completionsCreate.mockImplementation(async function* chunks() {
      yield { choices: [{ delta: {}, finish_reason: "stop" }] };
    });

    await collect(chatCompletions(conversation("qwen3.5-122b-a10b"), 5000, true));

    expect(completionsCreate).toHaveBeenCalledTimes(1);
    expect(responsesCreate).not.toHaveBeenCalled();
  });
});
