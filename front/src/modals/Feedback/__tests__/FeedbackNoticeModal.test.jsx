import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import FeedbackNoticeModal from "../FeedbackNoticeModal";

const renderNotice = (props = {}) => {
  const onClose = vi.fn();
  const onConfirm = vi.fn();
  render(
    <FeedbackNoticeModal
      isOpen
      onClose={onClose}
      onConfirm={onConfirm}
      {...props}
    />,
  );
  return { onClose, onConfirm };
};

describe("FeedbackNoticeModal", () => {
  it("names the chat text when transcripts are sent", () => {
    renderNotice({ includeTranscript: true });

    expect(
      screen.getByText(/together with the last two turns of this chat/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send rating and chat text/i }),
    ).toBeInTheDocument();
  });

  it("says the chat text stays when transcripts are off", () => {
    renderNotice({ includeTranscript: false });

    expect(
      screen.getByText(/This chat's text is not sent/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^send rating$/i }),
    ).toBeInTheDocument();
  });

  it("continues the rating on confirm and closes on cancel", () => {
    const confirmed = renderNotice({ includeTranscript: false });
    fireEvent.click(screen.getByRole("button", { name: /^send rating$/i }));
    expect(confirmed.onConfirm).toHaveBeenCalledTimes(1);
    expect(confirmed.onClose).toHaveBeenCalledTimes(1);

    cleanup();
    const cancelled = renderNotice({ includeTranscript: false });
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(cancelled.onConfirm).not.toHaveBeenCalled();
    expect(cancelled.onClose).toHaveBeenCalledTimes(1);
  });
});
