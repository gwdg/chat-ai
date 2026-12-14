import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { recordPromptTrace } from "../../../utils/promptTrace";
import PromptTraceModal from "../PromptTraceModal";

describe("PromptTraceModal", () => {
  it("lists the appended blocks with the feature that added each", () => {
    recordPromptTrace("c-trace", [
      { id: "base", labelKey: "prompt_trace.base", text: "You are Chat AI." },
      {
        id: "team",
        labelKey: "prompt_trace.team",
        text: "The workspace's AI team: Timo.",
      },
    ]);

    render(
      <PromptTraceModal isOpen onClose={() => {}} conversationId="c-trace" />,
    );

    expect(screen.getByText("Chat instructions")).toBeInTheDocument();
    expect(screen.getByText("AI team in the room")).toBeInTheDocument();
    expect(screen.getByText(/You are Chat AI/)).toBeInTheDocument();
    expect(screen.getAllByText("read-only").length).toBeGreaterThan(0);
  });

  it("says when the last request belonged to another chat", () => {
    recordPromptTrace("someone-else", [
      { id: "base", labelKey: "prompt_trace.base", text: "x" },
    ]);

    render(<PromptTraceModal isOpen onClose={() => {}} conversationId="mine" />);

    expect(screen.getByText(/another chat/i)).toBeInTheDocument();
  });
});
