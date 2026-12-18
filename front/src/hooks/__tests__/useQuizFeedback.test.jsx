import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consent: true,
  syncCourseQuiz: vi.fn(async () => ({})),
  recordQuizFeedback: vi.fn(async () => ({})),
}));

vi.mock("../useCourseProgressConsent", () => ({
  useCourseProgressConsent: () => mocks.consent,
}));
vi.mock("../../apis/saiaGaia", () => ({
  syncCourseQuiz: mocks.syncCourseQuiz,
  recordQuizFeedback: mocks.recordQuizFeedback,
}));

import { useQuizFeedback } from "../useQuizFeedback";

const course = { id: "c", questions: [] };
const question = { id: "q1", type: "single_choice", skills: ["s1"] };
const answer = { checked: true, selection: [1] };

beforeEach(() => {
  mocks.consent = true;
  mocks.syncCourseQuiz.mockClear();
  mocks.recordQuizFeedback.mockClear();
});

describe("useQuizFeedback", () => {
  it("syncs the bank and records the judged choice question", async () => {
    const { result } = renderHook(() => useQuizFeedback(course));

    await act(async () => {
      await result.current.submit({
        question,
        answer,
        graded: { correct: true },
        attemptId: "a1",
      });
    });

    expect(mocks.syncCourseQuiz).toHaveBeenCalledWith(course);
    expect(mocks.recordQuizFeedback).toHaveBeenCalledWith({
      courseId: "c",
      questionId: "q1",
      correct: true,
      selected: [1],
      clientAttemptId: "a1",
    });
  });

  it("stores the selected options in the question's original order", async () => {
    const shown = {
      ...question,
      optionOrder: [2, 0, 1],
      correct: [1],
    };
    const { result } = renderHook(() => useQuizFeedback(course));

    await act(async () => {
      await result.current.submit({
        question: shown,
        answer: { checked: true, selection: [1] },
        graded: { correct: true },
        attemptId: "a2",
      });
    });

    expect(mocks.recordQuizFeedback).toHaveBeenCalledWith(
      expect.objectContaining({ selected: [0] }),
    );
  });

  it("records a judged open question with an empty selection list", async () => {
    const openQuestion = { id: "q-open", type: "open_end", skills: ["s1"] };
    const evaluation = { verdict: "partially_correct", correct: false };
    const { result } = renderHook(() => useQuizFeedback(course));

    await act(async () => {
      await result.current.submit({
        question: openQuestion,
        answer: { checked: true, text: "Eine Kopie", evaluation },
        graded: evaluation,
        attemptId: "a-open",
      });
    });

    expect(mocks.recordQuizFeedback).toHaveBeenCalledWith({
      courseId: "c",
      questionId: "q-open",
      correct: false,
      selected: [],
      verdict: "partially_correct",
      score: undefined,
      clientAttemptId: "a-open",
    });
  });

  it("does nothing without consent or before an open answer was judged", async () => {
    mocks.consent = false;
    const { result } = renderHook(() => useQuizFeedback(course));
    await act(async () => {
      await result.current.submit({
        question: { id: "q-open", type: "open_end", skills: ["s1"] },
        answer: { checked: true, text: "x", evaluation: { correct: true } },
        graded: { correct: true },
      });
    });
    expect(mocks.recordQuizFeedback).not.toHaveBeenCalled();

    mocks.consent = true;
    await act(async () => {
      await result.current.submit({
        question: { id: "q-open", type: "open_end", skills: ["s1"] },
        answer: { checked: true, text: "x" },
        graded: {},
      });
    });
    expect(mocks.recordQuizFeedback).not.toHaveBeenCalled();
  });
});
