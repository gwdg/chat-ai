import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AttachMediaButton from "../AttachMediaButton";

const attachmentMocks = vi.hoisted(() => ({ addAttachments: vi.fn() }));

vi.mock("../../../hooks/useAttachments", () => ({
  useAttachments: () => ({ addAttachments: attachmentMocks.addAttachments }),
}));
vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));
vi.mock("../../../apis/agentEndpoints", () => ({
  isAgentEnabled: () => false,
}));

const localState = {
  id: "conversation",
  messages: [{ role: "user", content: [] }],
  settings: { model: { id: "vision", input: ["image"] } },
};

beforeEach(() => {
  attachmentMocks.addAttachments.mockClear();
});

describe("AttachMediaButton", () => {
  it("is a labelled button that opens its file picker from the keyboard", async () => {
    const user = userEvent.setup();
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(() => {});
    render(
      <AttachMediaButton localState={localState} setLocalState={vi.fn()} />,
    );

    const button = screen.getByRole("button", { name: "Attach Media" });
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
  });
});
