import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  selectQuizQuestion: vi.fn(),
  judgeOpenAnswer: vi.fn(),
  submitFeedback: vi.fn(),
}));

vi.mock("../../../apis/saiaGaia", () => ({
  selectQuizQuestion: mocks.selectQuizQuestion,
}));
vi.mock("../../../hooks/useQuizFeedback", () => ({
  useQuizFeedback: () => ({ submit: mocks.submitFeedback }),
  newQuizAttemptId: () => "attempt-1",
}));
vi.mock("../../../utils/openAnswerJudge", () => ({
  judgeOpenAnswer: mocks.judgeOpenAnswer,
}));

import i18n from "../../../i18n";
import CoursePracticeSession from "../CoursePracticeSession";

const course = {
  id: "c",
  skillsDoc: { skills: [{ key: "s", name: "Skill" }] },
  questions: [
    {
      id: "q-open",
      type: "open_end",
      question: "Explain call by value.",
      answers: ["The parameter receives a copy."],
      correct: [],
      skills: ["s"],
    },
  ],
};

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage("en");
  mocks.selectQuizQuestion.mockReset();
  mocks.selectQuizQuestion.mockResolvedValue({ question_id: "q-open" });
  mocks.judgeOpenAnswer.mockReset();
  mocks.submitFeedback.mockReset();
  mocks.submitFeedback.mockResolvedValue(true);
  mocks.judgeOpenAnswer.mockResolvedValue({
    verdict: "correct",
    correct: true,
    correctness: 1,
    completeness: 1,
    relevance: 1,
    keyConceptsFound: ["Kopie"],
    missingConcepts: [],
    misconceptions: [],
    feedback: "Passt.",
  });
});

describe("CoursePracticeSession", () => {
  it("judges an open answer with the LLM judge and counts its verdict", async () => {
    render(
      <CoursePracticeSession
        course={course}
        focusSkill="s"
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /start 5 questions/i }));
    expect(await screen.findByText("Explain call by value.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Answer"), {
      target: { value: "A parameter is a copy." },
    });
    fireEvent.click(screen.getByRole("button", { name: /^check$/i }));

    expect(await screen.findByText("Passt.")).toBeInTheDocument();
    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(mocks.judgeOpenAnswer).toHaveBeenCalledWith({
      question: "Explain call by value.",
      referenceAnswer: "The parameter receives a copy.",
      studentAnswer: "A parameter is a copy.",
    });
    expect(mocks.submitFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        question: expect.objectContaining({ id: "q-open", type: "open_end" }),
        graded: expect.objectContaining({ verdict: "correct", correct: true }),
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /next question/i }),
      ).toBeInTheDocument(),
    );
  });
});
