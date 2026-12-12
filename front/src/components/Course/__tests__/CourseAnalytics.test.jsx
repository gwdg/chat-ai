import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "../../../i18n";
import { parseSkillsDocument } from "../../../utils/gaiaContent";

vi.mock("../../../apis/saiaGaia", () => ({
  getCourseStatistics: vi.fn(),
}));

import { getCourseStatistics } from "../../../apis/saiaGaia";
import CourseAnalytics from "../CourseAnalytics";

const question = {
  id: "question-1",
  type: "single_choice",
  question: "Which answer is correct?",
  answers: ["Wrong", "Right"],
  correct: [1],
  skills: ["hello_world"],
  explanation: "Because it is right.",
};

const skillsDoc = parseSkillsDocument({
  topics: [{ key: "intro", name: "Intro" }],
  skills: [
    {
      key: "hello_world",
      topic_key: "intro",
      name: "Hello world",
      prerequisites: [],
    },
  ],
});

const course = {
  id: "c",
  skillsDoc,
  groups: skillsDoc.groups,
  questions: [question],
};

const statistics = {
  course: "c",
  participants: 2,
  attempts: 4,
  correct: 3,
  correct_rate: 0.75,
  average_level: 5,
  score_bands: [
    { min: 0, max: 2, students: 0 },
    { min: 2, max: 4, students: 1 },
    { min: 4, max: 6, students: 1 },
    { min: 6, max: 8, students: 0 },
    { min: 8, max: 10, students: 0 },
  ],
  skills: [
    {
      skill: "hello_world",
      students: 2,
      attempts: 4,
      correct: 3,
      correct_rate: 0.75,
      average_level: 5,
    },
  ],
  questions: [
    {
      question: "question-1",
      skills: ["hello_world"],
      served: 4,
      students: 2,
      attempts: 4,
      correct: 3,
      correct_rate: 0.75,
      quality: "good",
      last_attempt: 100,
    },
  ],
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  getCourseStatistics.mockReset();
  getCourseStatistics.mockResolvedValue(statistics);
});

describe("CourseAnalytics", () => {
  it("shows participation, scoring and question quality", async () => {
    render(<CourseAnalytics course={course} />);

    expect(await screen.findByText("Participants")).toBeInTheDocument();
    expect(screen.getByText("Question quality")).toBeInTheDocument();
    expect(screen.getAllByText("Hello world").length).toBeGreaterThan(0);
    expect(screen.getAllByText("2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Good").length).toBeGreaterThan(0);
    expect(screen.queryByText("Draft")).not.toBeInTheDocument();
  });

  it("opens a question with its answers and explanation", async () => {
    render(<CourseAnalytics course={course} />);

    const questionButton = await screen.findByRole("button", {
      name: /Which answer is correct/,
    });
    fireEvent.click(questionButton);

    expect(screen.getByText("Right")).toBeInTheDocument();
    expect(screen.getByText("Because it is right.")).toBeInTheDocument();
    expect(screen.getByText("correct")).toBeInTheDocument();
  });

  it("starts the quiz for a question's skill", async () => {
    const onPracticeSkill = vi.fn();
    render(
      <CourseAnalytics course={course} onPracticeSkill={onPracticeSkill} />,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: /Which answer is correct/ }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Practise competency" }),
    );

    expect(onPracticeSkill).toHaveBeenCalledWith("hello_world");
  });
});
