import { fireEvent, render, screen } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getBrandProfile, setCurrentBrand } from "../../../config/brands";
import userSettingsReducer from "../../../Redux/reducers/userSettingsReducer";
import SendButton from "../SendButton";

const handleSend = vi.fn();
vi.mock("../../../hooks/useSendMessage", () => ({
  useSendMessage: () => vi.fn(),
}));
vi.mock("../../../hooks/useSendWithEnter", () => ({
  useSendWithEnter: () => true,
}));
vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));

const makeState = (settings) => ({
  settings: {
    model: { name: "Internal", input: [] },
    tools: {},
    ...settings,
  },
  messages: [
    { role: "user", content: [{ type: "text", text: "hello" }] },
  ],
});

afterEach(() => {
  setCurrentBrand(null);
});

const renderButton = (localState, send = handleSend, extra = {}) =>
  render(
    <Provider
      store={configureStore({
        reducer: { user_settings: userSettingsReducer },
      })}
    >
      <SendButton
        localState={localState}
        setLocalState={vi.fn()}
        handleSend={send}
        prompt="hello"
        {...extra}
      />
    </Provider>,
  );

describe("SendButton", () => {
  it("shows the safe tone and sends on click", () => {
    const { container } = renderButton(makeState({}));
    const icon = container.querySelector('[data-guide="send"]');
    expect(icon).toHaveClass("text-success");
    fireEvent.click(icon);
    expect(handleSend).toHaveBeenCalled();
  });

  it("warns when MCP is enabled", () => {
    const { container } = renderButton(
      makeState({ tools: { mcp: true } }),
      vi.fn(),
    );
    expect(container.querySelector('[data-guide="send"]')).toHaveClass("text-warning");
  });

  it("turns yellow when an active teammate uses an external model", () => {
    const { container } = renderButton(makeState({}), vi.fn(), {
      teamMembers: [
        { slug: "ada", enabled: true, model: "external-model" },
      ],
      modelsData: [
        { id: "external-model", name: "External Model", external: true },
      ],
    });
    expect(container.querySelector('[data-guide="send"]')).toHaveClass(
      "text-warning",
    );
  });

  it("blocks a confidential chat when an active teammate uses an external model", () => {
    setCurrentBrand(getBrandProfile("mpg-test"));
    const send = vi.fn();
    const { container } = renderButton(
      makeState({ data_classification: "confidential" }),
      send,
      {
        teamMembers: [{ slug: "ada", enabled: true, model: "external-model" }],
        modelsData: [
          { id: "external-model", name: "External Model", external: true },
        ],
      },
    );
    const icon = container.querySelector('[data-guide="send"]');
    expect(icon).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(icon);
    expect(send).not.toHaveBeenCalled();
  });

  it("blocks a confidential chat while its settings are unsafe", () => {
    setCurrentBrand(getBrandProfile("mpg-test"));
    const send = vi.fn();
    const { container } = renderButton(
      makeState({
        data_classification: "confidential",
        model: { id: "external", name: "External", external: true },
        tools: { mcp: true },
      }),
      send,
    );
    const icon = container.querySelector('[data-guide="send"]');
    expect(icon).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(icon);
    expect(send).not.toHaveBeenCalled();
  });

  it("allows an unsafe public chat to send", () => {
    setCurrentBrand(getBrandProfile("mpg-test"));
    const send = vi.fn();
    const { container } = renderButton(
      makeState({
        data_classification: "public",
        tools: { mcp: true },
      }),
      send,
    );
    fireEvent.click(container.querySelector('[data-guide="send"]'));
    expect(send).toHaveBeenCalled();
  });
});
