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
    expect(conversation.settings.enable_tools).toBe(true);
    expect(conversation.settings.tools).toEqual(
      expect.arrayContaining([
        { type: "web_search" },
        { type: "image_generation" },
        { type: "audio_transcription" },
      ]),
    );
    expect(conversation.settings.function_tools).toBeUndefined();
  });
});
