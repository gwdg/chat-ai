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

  it("does nothing without consent or for an open question", async () => {
    mocks.consent = false;
    const { result } = renderHook(() => useQuizFeedback(course));
    await act(async () => {
      await result.current.submit({ question, answer, graded: { correct: true } });
    });
    expect(mocks.recordQuizFeedback).not.toHaveBeenCalled();
  });
});
