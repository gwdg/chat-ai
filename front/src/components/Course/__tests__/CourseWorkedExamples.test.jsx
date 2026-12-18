import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "../../../i18n";
import { parseWorkedExamplesDocument } from "../../../utils/workedExamples";

vi.mock("../../Conversation/MessageAssistant/MarkdownRenderer", () => ({
  default: ({ children }) => <div>{children}</div>,
}));
const judgeOpenAnswer = vi.hoisted(() => vi.fn());
const saiaGaia = vi.hoisted(() => ({
  syncCourseQuiz: vi.fn(),
  recordWorkedExampleFeedback: vi.fn(),
}));
vi.mock("../../../utils/openAnswerJudge", () => ({
  judgeOpenAnswer,
}));
vi.mock("../../../hooks/useCourseProgressConsent", () => ({
  useCourseProgressConsent: () => true,
}));
vi.mock("../../../apis/saiaGaia", () => saiaGaia);

import CourseWorkedExamples from "../CourseWorkedExamples";

const { examples } = parseWorkedExamplesDocument({
  format: "gaia-worked-examples",
  worked_examples: [
    {
      id: "we-1",
      title: "Sum a list",
      infotext: "Watch the example.",
      skills: ["arrays"],
      content: [
        {
          type: "step",
          heading: "Read the task",
          thoughts: "What is asked?",
          example: "Sum all numbers.",
          instruction: "Tutor-only instruction",
        },
        {
          type: "question",
          question: "What is the first sum?",
          answer: "Tutor-only answer",
          instruction: "Tutor-only question note",
        },
      ],
    },
    {
      id: "we-draft",
      title: "Draft example",
      status: "draft",
      content: [{ type: "step", heading: "Draft step" }],
    },
  ],
});

const course = {
  id: "c",
  title: "C",
  skillsDoc: {
    skills: [{ key: "arrays", name: "Arrays" }],
  },
  workedExamples: examples,
};

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage("en");
  saiaGaia.syncCourseQuiz.mockReset();
  saiaGaia.syncCourseQuiz.mockResolvedValue({});
  saiaGaia.recordWorkedExampleFeedback.mockReset();
  saiaGaia.recordWorkedExampleFeedback.mockResolvedValue({ ok: true });
  judgeOpenAnswer.mockReset();
  judgeOpenAnswer.mockResolvedValue({
    verdict: "correct",
    correct: true,
    correctness: 1,
    completeness: 1,
    relevance: 1,
    keyConceptsFound: ["erste Summe"],
    missingConcepts: [],
    misconceptions: [],
    feedback: "Gut erklärt.",
  });
});

describe("CourseWorkedExamples", () => {
  it("lists active examples only and steps through one session", async () => {
    render(<CourseWorkedExamples course={course} />);

    expect(screen.getByText("Sum a list")).toBeInTheDocument();
    expect(screen.queryByText("Draft example")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^start$/i }));
    expect(screen.getByText("Watch the example.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^continue$/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(screen.getAllByText("Read the task").length).toBeGreaterThan(0);
    expect(screen.getByText("Sum all numbers.")).toBeInTheDocument();
    expect(screen.queryByText("Tutor-only instruction")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(screen.getByText("What is the first sum?")).toBeInTheDocument();
    expect(screen.queryByText("Tutor-only answer")).not.toBeInTheDocument();
    const submit = screen.getByRole("button", { name: /submit answer/i });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Your answer"), {
      target: { value: "42" },
    });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    expect(await screen.findByText("Gut erklärt.")).toBeInTheDocument();
    expect(screen.getByText("Correct")).toBeInTheDocument();
    expect(judgeOpenAnswer).toHaveBeenCalledWith({
      question: "What is the first sum?",
      referenceAnswer: "Tutor-only answer",
      studentAnswer: "42",
    });
    await waitFor(() =>
      expect(saiaGaia.recordWorkedExampleFeedback).toHaveBeenCalledWith(
        expect.objectContaining({
          courseId: "c",
          exampleId: "we-1",
          eventIndex: 1,
          verdict: "correct",
          correct: true,
          skills: ["arrays"],
        }),
      ),
    );
    expect(
      screen.getByText("You have completed this worked example."),
    ).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.queryByText("Tutor-only answer")).not.toBeInTheDocument();
  });

  it("keeps history and confirms a restart", () => {
    render(<CourseWorkedExamples course={course} />);
    fireEvent.click(screen.getByRole("button", { name: /^start$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^back to overview$/i }));

    expect(screen.getByRole("button", { name: /^continue$/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^restart$/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/restart worked example/i)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /^restart$/i }));

    expect(screen.getByText("Watch the example.")).toBeInTheDocument();
    expect(localStorage.getItem("chatai.course.worked-examples.v1:c")).toContain("archived");
  });

  it("shows drafts and archived examples to trainers", () => {
    render(<CourseWorkedExamples course={course} trainer />);
    expect(screen.getByText("Sum a list")).toBeInTheDocument();
    expect(screen.getByText("Draft example")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^start$/i })).not.toBeInTheDocument();
  });
});
