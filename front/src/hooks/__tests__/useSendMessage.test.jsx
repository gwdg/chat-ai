import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sendMessage: vi.fn(),
}));

vi.mock("react-redux", () => ({
  useDispatch: () => vi.fn(),
  useSelector: (selector) => selector({}),
}));

vi.mock("../../Redux/reducers/userSettingsReducer", () => ({
  selectAllMemories: () => [],
  selectDefaultMemoryGroup: () => "default",
  selectGlobalMcpServers: () => [],
  selectMemoryGroups: () => [],
  selectMemoryMode: () => 0,
  selectSetTitleOnce: () => false,
  selectSuggestUserPrompts: () => false,
  selectTimeout: () => 300000,
  selectMcpToolPolicy: () => "ask",
}));

vi.mock("../../config/deployment", () => ({
  isFeatureEnabled: () => false,
}));

vi.mock("../useExperience", () => ({
  useExperience: () => ({ level: "beginner" }),
}));

vi.mock("../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: vi.fn() }),
}));

vi.mock("../useToast", () => ({
  useToast: () => ({ notifyError: vi.fn(), notifySuccess: vi.fn() }),
}));

vi.mock("../../utils/sendMessage", () => ({
  default: (...args) => mocks.sendMessage(...args),
}));

import { useSendMessage } from "../useSendMessage";
import { recordPromptTrace } from "../../utils/promptTrace";

const makeState = () => ({
  id: "c1",
  settings: {
    model: { id: "m1" },
    tools: {},
  },
  messages: [{ role: "user", content: [{ type: "text", text: "Hello" }] }],
});

describe("useSendMessage prompt trace", () => {
  it("attaches the prompt trace to the user message as soon as it is recorded, before the reply finishes", async () => {
    let finishReply;
    mocks.sendMessage.mockImplementation(async () => {
      recordPromptTrace("c1", [
        { id: "base", labelKey: "prompt_trace.base", text: "System prompt" },
      ]);
      await new Promise((resolve) => {
        finishReply = resolve;
      });
    });
    let state = makeState();
    const setLocalState = vi.fn((updater) => {
      state = typeof updater === "function" ? updater(state) : updater;
    });
    const { result } = renderHook(() => useSendMessage());

    let pending;
    await act(async () => {
      pending = result.current({ localState: state, setLocalState });
      await waitFor(() => expect(mocks.sendMessage).toHaveBeenCalled());
    });

    await waitFor(() =>
      expect(state.messages.at(-1)?.meta?.promptTrace?.blocks).toEqual([
        { id: "base", labelKey: "prompt_trace.base", text: "System prompt" },
      ]),
    );
    expect(finishReply).toBeTypeOf("function");

    await act(async () => {
      finishReply();
      await pending;
    });
  });
});
