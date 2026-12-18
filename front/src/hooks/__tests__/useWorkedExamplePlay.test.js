import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  judgeOpenAnswer: vi.fn(),
  syncCourseQuiz: vi.fn(),
  recordWorkedExampleFeedback: vi.fn(),
  save: vi.fn(),
  update: vi.fn(),
}));

vi.mock("../../apis/openaiClient", () => ({
  createBackendClient: () => ({ chat: { completions: { create: mocks.create } } }),
}));
vi.mock("../../apis/saiaGaia", () => ({
  syncCourseQuiz: mocks.syncCourseQuiz,
  recordWorkedExampleFeedback: mocks.recordWorkedExampleFeedback,
}));
vi.mock("../useCourseProgressConsent", () => ({
  useCourseProgressConsent: () => true,
}));
vi.mock("../../utils/openAnswerJudge", () => ({
  judgeOpenAnswer: mocks.judgeOpenAnswer,
}));

import { useWorkedExamplePlay } from "../useWorkedExamplePlay";

const course = {
  id: "c",
  persona: {
    model: "course-model",
    temperature: 0.4,
    top_p: 0.9,
    messages: [{ role: "system", content: "Kurs-Systemprompt" }],
  },
};
const example = {
  id: "we",
  title: "Beispiel",
  infotext: "Einführung",
  tutorPrompt: "Sei geduldig.",
  skills: ["s"],
  content: [
    {
      id: "s1",
      type: "step",
      heading: "Sichtbarer Schritt",
      thoughts: "Gedanke",
      example: "Code",
    },
    {
      id: "s2",
      type: "step",
      heading: "Zweiter Schritt",
      thoughts: "Mehr",
      example: "Code 2",
    },
  ],
};
const baseSession = {
  id: "session-1",
  exampleId: "we",
  state: "active",
  nextEventIndex: 1,
  answers: {},
  tutorMessages: [],
};

beforeEach(() => {
  mocks.create.mockReset();
  mocks.save.mockReset();
  mocks.update.mockReset();
  mocks.judgeOpenAnswer.mockReset();
  mocks.syncCourseQuiz.mockReset();
  mocks.recordWorkedExampleFeedback.mockReset();
});

describe("useWorkedExamplePlay tutor chat", () => {
  it("streams a tutor answer with the visible lesson context and saves both messages", async () => {
    let session = { ...baseSession };
    mocks.update.mockImplementation((_id, updater) => {
      session = updater(session);
    });
    mocks.create.mockResolvedValue(
      (async function* () {
        yield { choices: [{ delta: { content: "Hallo " } }] };
        yield { choices: [{ delta: { content: "Welt" } }] };
      })(),
    );

    const { result } = renderHook(() =>
      useWorkedExamplePlay({
        example,
        session,
        save: mocks.save,
        update: mocks.update,
        course,
      }),
    );

    await act(async () => {
      await result.current.sendTutorMessage("Was bedeutet das?");
    });

    const call = mocks.create.mock.calls[0][0];
    expect(call).toMatchObject({
      model: "course-model",
      temperature: 0.4,
      top_p: 0.9,
      stream: true,
    });
    expect(call.messages[0].content).toContain("Kurs-Systemprompt");
    expect(call.messages[0].content).toContain("Sichtbarer Schritt");
    expect(call.messages[0].content).not.toContain("Zweiter Schritt");
    expect(call.messages.at(-1)).toEqual({
      role: "user",
      content: "Was bedeutet das?",
    });

    expect(session.tutorMessages).toHaveLength(2);
    expect(session.tutorMessages[0]).toMatchObject({
      role: "user",
      content: "Was bedeutet das?",
    });
    expect(session.tutorMessages[1]).toMatchObject({
      role: "assistant",
      content: "Hallo Welt",
    });
    expect(mocks.update).toHaveBeenCalledTimes(2);
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("treats weiter as advancing the lesson instead of calling the model", async () => {
    const session = { ...baseSession };
    const { result } = renderHook(() =>
      useWorkedExamplePlay({
        example,
        session,
        save: mocks.save,
        update: mocks.update,
        course,
      }),
    );

    await act(async () => {
      await result.current.sendTutorMessage("weiter");
    });

    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ nextEventIndex: 2 }),
    );
  });
});
