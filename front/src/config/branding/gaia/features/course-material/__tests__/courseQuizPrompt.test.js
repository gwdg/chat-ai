import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ensureCourse: vi.fn(),
  syncCourseQuiz: vi.fn(),
  selectQuizQuestion: vi.fn(),
}));

vi.mock("../../../../../../utils/courseCatalog", () => ({
  ensureCourse: mocks.ensureCourse,
}));
vi.mock("../../../../../../apis/saiaGaia", () => ({
  syncCourseQuiz: mocks.syncCourseQuiz,
  selectQuizQuestion: mocks.selectQuizQuestion,
}));

import {
  COURSE_QUIZ_TOOL,
  formatQuizToolResult,
  pickCourseQuestion,
} from "../courseQuizPrompt";
import { courseQuizTool } from "../courseQuizTool";

const course = {
  id: "c",
  title: "C",
  questions: [
    {
      id: "q-open",
      type: "open_end",
      question: "Why does call by value leave the variable unchanged?",
      answers: ["Secret sample answer"],
      correct: [],
      skills: ["werte"],
    },
    {
      id: "q-choice",
      type: "single_choice",
      question: "Which one is a pointer?",
      answers: ["int", "int *"],
      correct: [1],
      skills: ["zeiger"],
    },
  ],
};

beforeEach(() => {
  mocks.ensureCourse.mockReset();
  mocks.ensureCourse.mockResolvedValue(course);
  mocks.syncCourseQuiz.mockReset();
  mocks.syncCourseQuiz.mockResolvedValue({});
  mocks.selectQuizQuestion.mockReset();
  mocks.selectQuizQuestion.mockResolvedValue(null);
});

describe("course quiz tool", () => {
  it("tells the model that open free-text questions are cards too", () => {
    const tool = courseQuizTool({ courseId: "c" });
    const description = tool.definitions[0].function.description;

    expect(description).toContain("open free-text questions");
    expect(description).toContain("never say a question can only be done on the course page");
  });

  it("returns an open question with the note that the learner answers in the card", async () => {
    const tool = courseQuizTool({ courseId: "c" });
    const answer = await tool.run(COURSE_QUIZ_TOOL, { skill: "werte" });

    expect(answer).toContain("q-open");
    expect(answer).toContain("open question");
    expect(answer).toContain("learner writes the answer in the card");
    // The sample answer and the question bank's solution stay out of the reply.
    expect(answer).not.toContain("Secret sample answer");
  });

  it("can pick an open question by the learner's words", () => {
    expect(pickCourseQuestion(course, { search: "call by value" })?.id).toBe(
      "q-open",
    );
  });
});
