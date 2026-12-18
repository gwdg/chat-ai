import { act, renderHook } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import userSettingsReducer from "../../Redux/reducers/userSettingsReducer";
import { setCurrentBrand } from "../../config/brands";
import { useSendMessage } from "../useSendMessage";

const mocks = vi.hoisted(() => ({
  sendMessage: vi.fn(async () => {}),
  pickOfferedModel: vi.fn(),
}));

vi.mock("../../utils/sendMessage", () => ({
  default: (...args) => mocks.sendMessage(...args),
}));
vi.mock("../../apis/modelIds", () => ({
  pickOfferedModel: (...args) => mocks.pickOfferedModel(...args),
}));
vi.mock("../useToast", () => ({
  useToast: () => ({ notifyError: vi.fn(), notifySuccess: vi.fn() }),
}));
vi.mock("../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: vi.fn() }),
}));

const wrapper = ({ children }) => (
  <Provider store={configureStore({ reducer: { user_settings: userSettingsReducer } })}>
    {children}
  </Provider>
);

const localState = {
  id: "chat-1",
  settings: {
    model: { id: "deepseek-v4.1-flash-1017", name: "DeepSeek", input: [], output: [] },
  },
  messages: [{ role: "user", content: "Hallo" }],
};

beforeEach(() => {
  mocks.sendMessage.mockClear();
  mocks.pickOfferedModel.mockReset();
});

afterEach(() => {
  setCurrentBrand(null);
});

describe("useSendMessage with a brand-locked model", () => {
  it("sends the pinned model the deployment offers instead of the stored one", async () => {
    setCurrentBrand({
      id: "test",
      restrictions: {
        models: {
          fixed: ["deepseek-v4.1-flash-1017", "bridge/deepseek-v4.1-flash-1017"],
        },
      },
    });
    mocks.pickOfferedModel.mockResolvedValue({
      id: "bridge/deepseek-v4.1-flash-1017",
      name: "DeepSeek",
      input: [],
      output: [],
    });

    const { result } = renderHook(() => useSendMessage(), { wrapper });
    await act(async () => {
      await result.current({ localState, setLocalState: vi.fn() });
    });

    expect(mocks.pickOfferedModel).toHaveBeenCalledWith([
      "deepseek-v4.1-flash-1017",
      "bridge/deepseek-v4.1-flash-1017",
    ]);
    expect(mocks.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        localState: expect.objectContaining({
          settings: expect.objectContaining({
            model: expect.objectContaining({
              id: "bridge/deepseek-v4.1-flash-1017",
            }),
          }),
        }),
      }),
    );
  });

  it("sends the stored model when the pinned id cannot be resolved", async () => {
    setCurrentBrand({
      id: "test",
      restrictions: { models: { fixed: ["only-model"] } },
    });
    mocks.pickOfferedModel.mockResolvedValue(null);

    const { result } = renderHook(() => useSendMessage(), { wrapper });
    await act(async () => {
      await result.current({ localState, setLocalState: vi.fn() });
    });

    expect(mocks.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({ localState }),
    );
  });

  it("does not ask for a model when no brand pins one", async () => {
    const { result } = renderHook(() => useSendMessage(), { wrapper });
    await act(async () => {
      await result.current({ localState, setLocalState: vi.fn() });
    });

    expect(mocks.pickOfferedModel).not.toHaveBeenCalled();
    expect(mocks.sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({ localState }),
    );
  });
});
