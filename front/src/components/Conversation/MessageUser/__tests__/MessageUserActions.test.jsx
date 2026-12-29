import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../../hooks/useForkConversation", () => ({
  useForkConversation: () => ({ forkConversation: vi.fn(), forking: false }),
}));
vi.mock("../../../../hooks/useSendMessage", () => ({
  useSendMessage: () => vi.fn(),
}));
vi.mock("../../../../modals/ModalContext", () => ({
  useModal: () => ({ confirmAction: vi.fn() }),
}));

import ForkButton from "../ForkButton";
import RetryButton from "../RetryButton";
import EditButton from "../EditButton";
import UndoButton from "../../UndoButton";
import CopyButton from "../../MessageAssistant/CopyButton";

describe("message action buttons", () => {
  it("gives the icon-only user-message controls accessible names", () => {
    render(
      <>
        <RetryButton localState={{ messages: [] }} setLocalState={vi.fn()} message_index={1} />
        <ForkButton localState={{ messages: [] }} message_index={1} />
        <EditButton setEditMode={vi.fn()} />
      </>,
    );

    expect(screen.getByRole("button", { name: "Regenerate response" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue in a new chat" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit message" })).toBeInTheDocument();
  });

  it("names the undo and copy controls", () => {
    render(
      <>
        <UndoButton
          localState={{ messages: [{}, {}, {}, {}] }}
          setLocalState={vi.fn()}
        />
        <CopyButton message={{ content: [{ type: "text", text: "Hello" }] }} />
      </>,
    );

    expect(screen.getByRole("button", { name: "Undo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy message" })).toBeInTheDocument();
  });
});
