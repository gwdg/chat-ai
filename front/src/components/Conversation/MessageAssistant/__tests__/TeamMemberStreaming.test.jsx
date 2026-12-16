import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import MessageAssistant from "../MessageAssistant";

vi.mock("../../../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: vi.fn(), confirmAction: vi.fn() }),
}));
vi.mock("../../../../context/FilePreviewContext", () => ({
  useFilePreview: () => ({ toggleFilePreview: vi.fn(), closeFilePreview: vi.fn() }),
}));
vi.mock("../../../../hooks/useSendMessage", () => ({
  useSendMessage: () => vi.fn(),
}));
vi.mock("../../../../hooks/useForkConversation", () => ({
  useForkConversation: () => ({ forkConversation: vi.fn() }),
}));
vi.mock("../../../../hooks/useToast", () => ({
  useToast: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));
vi.mock("react-redux", () => ({
  useSelector: (selector) => selector({ user_settings: {}, interface_settings: {} }),
  useDispatch: () => () => {},
}));

describe("streaming team message", () => {
  it("shows the speaker name and left rule before the first token arrives", () => {
    render(
      <MessageAssistant
        localState={{
          id: "c1",
          settings: { model: { id: "m" }, tools: {} },
          messages: [
            {
              role: "assistant",
              loading: true,
              content: [{ type: "text", text: "" }],
              meta: {
                team: true,
                teamParticipant: {
                  id: "p1",
                  workspaceId: "w1",
                  slug: "analyst",
                  name: "Analyst",
                },
              },
            },
          ],
        }}
        setLocalState={vi.fn()}
        message_index={0}
        modelsData={[]}
      />,
    );

    expect(screen.getByText("Analyst")).toBeInTheDocument();
    const block = document.querySelector('[data-guide="team-message-name"]');
    expect(block).not.toBeNull();
    // The member colour stays as the left clamp, but never indents the answer.
    expect(block.className).toContain("border-l-2");
    expect(block.className).not.toContain("pl-2");
    expect(block.style.borderColor).toBeTruthy();
    expect(block.className).toContain("overflow-hidden");
    expect(document.querySelector('[data-guide="team-typing"]')).not.toBeNull();
    expect(document.querySelector(".typing")).not.toBeNull();
  });

  it("renders a team member's thinking and tool steps with AgentSteps", () => {
    render(
      <MessageAssistant
        localState={{
          id: "c1",
          settings: { model: { id: "m" }, tools: {} },
          messages: [
            {
              role: "assistant",
              loading: false,
              content: [{ type: "text", text: "Final answer." }],
              meta: {
                team: true,
                teamParticipant: {
                  id: "p1",
                  workspaceId: "w1",
                  slug: "analyst",
                  name: "Analyst",
                },
                agent: [
                  {
                    role: "assistant",
                    content: [
                      {
                        type: "thinking",
                        thinking: "I should search the notes first.",
                      },
                      { type: "text", text: "Let me check the notes." },
                      {
                        type: "toolCall",
                        id: "call-1",
                        name: "search_files",
                        arguments: { query: "effect" },
                      },
                    ],
                  },
                  {
                    role: "toolResult",
                    toolCallId: "call-1",
                    content: [{ type: "text", text: "/notes/a.md:2: effect" }],
                  },
                  {
                    role: "assistant",
                    content: [{ type: "text", text: "Final answer." }],
                  },
                ],
              },
            },
          ],
        }}
        setLocalState={vi.fn()}
        message_index={0}
        modelsData={[]}
      />,
    );

    expect(screen.getByText("Analyst")).toBeInTheDocument();
    expect(screen.getByText(/Reasoning Process/)).toBeInTheDocument();
    expect(screen.getByText("search_files")).toBeInTheDocument();
    expect(screen.getByText("Final answer.")).toBeInTheDocument();
  });

  it("renders suggested replies on a core assistant message too", () => {
    render(
      <MessageAssistant
        localState={{
          id: "c1",
          settings: { model: { id: "m" }, tools: {} },
          messages: [
            {
              role: "assistant",
              content: [{ type: "text", text: "Done." }],
              meta: { teamSuggestions: ["Do the next thing"] },
            },
          ],
        }}
        setLocalState={vi.fn()}
        message_index={0}
        modelsData={[]}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Do the next thing" }),
    ).toBeInTheDocument();
  });

  it("shows a character suggestion message with name, color rule and clickable replies", () => {
    render(
      <MessageAssistant
        localState={{
          id: "c1",
          settings: { model: { id: "m" }, tools: {} },
          messages: [
            {
              role: "assistant",
              content: [{ type: "text", text: "" }],
              meta: {
                team: true,
                teamParticipant: {
                  id: "p1",
                  workspaceId: "w1",
                  slug: "writer",
                  name: "Writer",
                },
                teamSuggestions: ["Check run 4"],
                teamSuggestion: true,
              },
            },
          ],
        }}
        setLocalState={vi.fn()}
        message_index={0}
        modelsData={[]}
      />,
    );

    expect(screen.getByText("Writer")).toBeInTheDocument();
    const block = document.querySelector('[data-guide="team-message-name"]');
    expect(block).not.toBeNull();
    // The member colour stays as the left clamp, but never indents the answer.
    expect(block.className).toContain("border-l-2");
    expect(block.className).not.toContain("pl-2");
    expect(block.style.borderColor).toBeTruthy();
    expect(block.className).toContain("overflow-hidden");
    expect(screen.getByText("To move the text on, ask:")).toBeInTheDocument();
    expect(
      screen.queryByText("Suggested follow-ups"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check run 4" })).toBeInTheDocument();
  });
});
