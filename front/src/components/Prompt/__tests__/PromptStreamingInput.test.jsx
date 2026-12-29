import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { sendMessage, notifyError } = vi.hoisted(() => ({
  sendMessage: vi.fn(),
  notifyError: vi.fn(),
}));

vi.mock("../../../hooks/useSendMessage", () => ({
  useSendMessage: () => sendMessage,
}));
vi.mock("../../../hooks/useSpeechSession", () => ({
  useSpeechSession: () => ({
    phase: "idle",
    level: 0,
    error: null,
    notice: null,
    start: vi.fn(),
    stop: vi.fn(),
    interrupt: vi.fn(),
    sendNow: vi.fn(),
    retry: vi.fn(),
  }),
}));
vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifyError, notifySuccess: vi.fn() }),
}));
vi.mock("../../../hooks/usePanelLayout", () => ({
  usePanelLayout: () => ({
    isCompact: false,
    isShort: false,
    isDockedSidebar: true,
    isRightPanelDocked: true,
    sheetFullWidth: false,
  }),
}));
vi.mock("../../../hooks/useExperience", () => ({
  useExperience: () => ({
    level: "advanced",
    canManage: () => true,
    ui: { model_selector: true, workspaces: true, tools: true },
    seesWorkspaces: true,
  }),
}));

vi.mock("../PromptTextArea", () => ({
  default: ({ prompt, handleChange }) => (
    <textarea
      aria-label="prompt"
      value={prompt}
      onChange={handleChange}
    />
  ),
}));
vi.mock("../AbortButton", () => ({ default: () => null }));
vi.mock("../SendButton", () => ({ default: () => null }));
vi.mock("../MicButton", () => ({ default: () => null }));
vi.mock("../AttachmentsContainer", () => ({ default: () => null }));
vi.mock("../ModelButton", () => ({ default: () => null }));
vi.mock("../ToolsButton", () => ({ default: () => null }));
vi.mock("../AttachButton", () => ({ default: () => null }));
vi.mock("../WorkspaceAttachButton", () => ({ default: () => null }));
vi.mock("../AttachMediaButton", () => ({ default: () => null }));
vi.mock("../ModelNoToolsWarning", () => ({ default: () => null }));
vi.mock("../SpeechModeButton", () => ({ default: () => null }));
vi.mock("../SpeechModePanel", () => ({ default: () => null }));
vi.mock("../../Header/SettingsButton", () => ({ default: () => null }));
vi.mock("../../Header/WarningExternalModel", () => ({
  default: () => null,
}));
vi.mock("../../Conversation/UndoButton", () => ({ default: () => null }));

import Prompt from "../Prompt";

function Harness() {
  const [state, setState] = useState({
    id: "conversation-streaming",
    settings: { model: { id: "model" }, tools: {} },
    messages: [
      { role: "user", content: [{ type: "text", text: "question" }] },
      {
        role: "assistant",
        content: [{ type: "text", text: "partial" }],
        loading: true,
      },
      { role: "user", content: [{ type: "text", text: "" }] },
    ],
  });
  return (
    <>
      <Prompt localState={state} setLocalState={setState} />
      <button
        type="button"
        onClick={() =>
          setState((prev) => {
            const messages = [...prev.messages];
            const assistant = messages[1];
            messages[1] = {
              ...assistant,
              content: [
                {
                  type: "text",
                  text: `${assistant.content[0].text} more`,
                },
              ],
            };
            return { ...prev, messages };
          })
        }
      >
        stream
      </button>
    </>
  );
}

afterEach(() => {
  vi.useRealTimers();
  sendMessage.mockClear();
  notifyError.mockClear();
});

describe("Prompt streaming", () => {
  it("keeps the user's typed input while the assistant streams", () => {
    vi.useFakeTimers();
    render(<Harness />);
    const textarea = screen.getByLabelText("prompt");

    fireEvent.change(textarea, { target: { value: "my next question" } });
    expect(textarea).toHaveValue("my next question");

    // An assistant chunk replaces localState.messages in the conversation.
    fireEvent.click(screen.getByText("stream"));
    expect(textarea).toHaveValue("my next question");

    // The debounced draft save must not clear or reset what was typed.
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(textarea).toHaveValue("my next question");

    fireEvent.click(screen.getByText("stream"));
    expect(textarea).toHaveValue("my next question");
  });
});
