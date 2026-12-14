import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { describe, expect, it, vi } from "vitest";

import Motto from "../Motto";
import userSettingsReducer from "../../../Redux/reducers/userSettingsReducer";
import interfaceSettingsReducer from "../../../Redux/reducers/interfaceSettingsSlice";

const modules = vi.hoisted(() => ({ chatFeedback: true }));
const consent = vi.hoisted(() => ({ granted: true }));

vi.mock("../../../apis/feedback", () => ({
  isChatFeedbackEnabled: () => modules.chatFeedback,
}));
vi.mock("../../../hooks/useFeedbackTranscriptConsent", () => ({
  useFeedbackTranscriptConsent: () => consent.granted,
}));

const renderMotto = (settings = {}) => {
  const state = userSettingsReducer(undefined, { type: "@@INIT" });
  return render(
    <Provider
      store={configureStore({
        reducer: {
          user_settings: userSettingsReducer,
          interface_settings: interfaceSettingsReducer,
        },
        preloadedState: {
          user_settings: { ...state, ...settings },
        },
      })}
    >
      <Motto />
    </Provider>,
  );
};

const sentence = /never stored on our servers/;

describe("Motto", () => {
  it("keeps the promise while no chat text leaves the app", () => {
    renderMotto({ feedback_enabled: false });
    expect(screen.getByText(sentence)).toBeInTheDocument();
  });

  it("is dropped while chat transcripts travel to the feedback service", () => {
    renderMotto({
      feedback_enabled: true,
      feedback_send_transcripts: true,
    });
    expect(screen.queryByText(sentence)).not.toBeInTheDocument();
  });

  it("stays when transcripts are switched off", () => {
    renderMotto({
      feedback_enabled: true,
      feedback_send_transcripts: false,
    });
    expect(screen.getByText(sentence)).toBeInTheDocument();
  });

  it("stays while the chat-content consent is missing", () => {
    consent.granted = false;
    try {
      renderMotto({
        feedback_enabled: true,
        feedback_send_transcripts: true,
      });
      expect(screen.getByText(sentence)).toBeInTheDocument();
    } finally {
      consent.granted = true;
    }
  });

  it("stays when the deployment has no feedback receiver", () => {
    modules.chatFeedback = false;
    try {
      renderMotto({
        feedback_enabled: true,
        feedback_send_transcripts: true,
      });
      expect(screen.getByText(sentence)).toBeInTheDocument();
    } finally {
      modules.chatFeedback = true;
    }
  });
});
