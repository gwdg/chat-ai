import { beforeEach, describe, expect, it, vi } from "vitest";

const { chatCompletions } = vi.hoisted(() => ({ chatCompletions: vi.fn() }));
vi.mock("../../apis/chatCompletions", () => ({ chatCompletions }));

// The agent module is available, but this chat switched Agentic mode off.
vi.mock("../../apis/agentEndpoints", async (importOriginal) => ({
  ...(await importOriginal()),
  isAgentEnabled: () => true,
}));

import sendMessage from "../sendMessage";

const localState = {
  id: "conversation-agentic-off",
  settings: {
    model: { id: "some-tool-model" },
    agentic_mode: false,
    enable_tools: false,
    tools: { web_search: true, image_generation: true, arcana: false },
  },
  messages: [
    { role: "system", content: [{ type: "text", text: "system prompt" }] },
    { role: "user", content: [{ type: "text", text: "hello" }] },
  ],
};

beforeEach(() => {
  chatCompletions.mockReset();
  chatCompletions.mockImplementation(async function* empty() {});
});

describe("Agentic mode off", () => {
  it("keeps the same tools on the plain chat path without the old master switch", async () => {
    await sendMessage({
      localState,
      setLocalState: undefined,
      memories: [],
      openModal: vi.fn(),
      notifyError: vi.fn(),
      notifySuccess: vi.fn(),
      dispatch: vi.fn(),
      timeout: 30000,
    });

    const conversation = chatCompletions.mock.calls[0][0];
    // Plain-mode tools run in the browser as function tools, not through the
    // server-side tool gateway (which would hide them from the model).
    expect(conversation.settings.enable_tools).toBeUndefined();
    expect(conversation.settings.tools).toEqual([]);
    expect(conversation.settings.tool_choice).toBe("auto");
    expect(
      conversation.settings.function_tools.map(
        (definition) => definition.function.name,
      ),
    ).toEqual(expect.arrayContaining(["web_search", "generate_image"]));
  });

  it("does not ask the tool gateway for speech transcription", async () => {
    await sendMessage({
      localState,
      setLocalState: undefined,
      memories: [],
      openModal: vi.fn(),
      notifyError: vi.fn(),
      notifySuccess: vi.fn(),
      dispatch: vi.fn(),
      timeout: 30000,
      speechMode: true,
    });

    const conversation = chatCompletions.mock.calls[0][0];
    expect(conversation.settings.enable_tools).toBeUndefined();
    expect(conversation.settings.tools).toEqual([]);
  });

  it("refuses web search in a confidential chat even when the stored switch is on", async () => {
    const confidential = {
      ...localState,
      settings: {
        ...localState.settings,
        data_classification: "confidential",
        enable_web_search: true,
      },
    };
    await sendMessage({
      localState: confidential,
      setLocalState: undefined,
      memories: [],
      openModal: vi.fn(),
      notifyError: vi.fn(),
      notifySuccess: vi.fn(),
      dispatch: vi.fn(),
      timeout: 30000,
    });

    const conversation = chatCompletions.mock.calls[0][0];
    expect(
      conversation.settings.function_tools.map(
        (definition) => definition.function.name,
      ),
    ).not.toContain("web_search");
    expect(conversation.settings.enable_web_search).toBe(false);
  });
});
