import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  judgeOpenAnswer: vi.fn(),
  syncCourseQuiz: vi.fn(),
  recordWorkedExampleFeedback: vi.fn(),
  save: vi.fn(),
  update: vi.fn(),
  brandCandidates: [],
  offeredIds: null,
}));

vi.mock("../../apis/openaiClient", () => ({
  createBackendClient: () => ({ chat: { completions: { create: mocks.create } } }),
}));
vi.mock("../../apis/modelIds", () => ({
  getModelIds: vi.fn(async () => mocks.offeredIds),
  pickOfferedModel: vi.fn(async (candidates) =>
    (candidates || []).map((id) => ({ id })).find((row) => mocks.offeredIds?.has(row.id)) || null,
  ),
  peekOfferedModel: () => null,
}));
vi.mock("../../config/brandPolicy", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    brandModelPolicy: () => ({
      fixed: mocks.brandCandidates[0] || null,
      candidates: mocks.brandCandidates,
      allowed: null,
    }),
  };
});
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
  mocks.brandCandidates = [];
  mocks.offeredIds = null;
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

  it("reveals the first event on a fresh session so the tutor sees the intro and a step", async () => {
    const fresh = { ...baseSession, id: "fresh", nextEventIndex: 0 };
    mocks.create.mockResolvedValue(
      (async function* () {
        yield { choices: [{ delta: { content: "Hallo" } }] };
      })(),
    );

    const { result, rerender } = renderHook(
      (props) =>
        useWorkedExamplePlay({
          example,
          course,
          save: mocks.save,
          update: mocks.update,
          ...props,
        }),
      { initialProps: { session: fresh } },
    );

    expect(mocks.save).toHaveBeenCalledTimes(1);
    const revealed = mocks.save.mock.calls[0][0];
    expect(revealed).toMatchObject({ id: "fresh", nextEventIndex: 1 });

    rerender({ session: revealed });
    await act(async () => {
      await result.current.sendTutorMessage("Worum geht es?");
    });

    const systemPrompt = mocks.create.mock.calls[0][0].messages[0].content;
    expect(systemPrompt).toContain("Einführung");
    expect(systemPrompt).toContain("Sichtbarer Schritt");
  });

  it("does not reveal again for a session that already has a visible event", () => {
    renderHook(() =>
      useWorkedExamplePlay({
        example,
        session: { ...baseSession },
        save: mocks.save,
        update: mocks.update,
        course,
      }),
    );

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

  it("uses the pinned model id this deployment offers", async () => {
    mocks.brandCandidates = [
      "deepseek-v4.1-flash-1017",
      "bridge/deepseek-v4.1-flash-1017",
    ];
    mocks.offeredIds = new Set(["bridge/deepseek-v4.1-flash-1017"]);
    mocks.create.mockResolvedValue(
      (async function* () {
        yield { choices: [{ delta: { content: "Hallo" } }] };
      })(),
    );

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
      await result.current.sendTutorMessage("Hilfe");
    });

    expect(mocks.create.mock.calls[0][0].model).toBe(
      "bridge/deepseek-v4.1-flash-1017",
    );
  });

  it("keeps the preferred pinned id when the deployment lists neither", async () => {
    mocks.brandCandidates = [
      "deepseek-v4.1-flash-1017",
      "bridge/deepseek-v4.1-flash-1017",
    ];
    mocks.offeredIds = new Set(["some-other-model"]);
    mocks.create.mockResolvedValue(
      (async function* () {
        yield { choices: [{ delta: { content: "Hallo" } }] };
      })(),
    );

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
      await result.current.sendTutorMessage("Hilfe");
    });

    expect(mocks.create.mock.calls[0][0].model).toBe(
      "deepseek-v4.1-flash-1017",
    );
  });
});
