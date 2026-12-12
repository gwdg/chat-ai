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
  lernseiten: [
    {
      skill: "hello_world",
      title: "Hello page",
      url: "https://example.org/hello.html",
    },
  ],
};

const statistics = {
  course: "c",
  participants: 6,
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
      name: "Hello world",
      students: 2,
      attempts: 4,
      correct: 3,
      correct_rate: 0.75,
      average_level: 5,
      path_position: 1,
      material_views: 2,
      material_learners: 1,
      viewer_attempts: 2,
      viewer_correct: 2,
      viewer_correct_rate: 1,
      non_viewer_attempts: 2,
      non_viewer_correct: 1,
      non_viewer_correct_rate: 0.5,
      viewer_lift: 0.5,
    },
  ],
  materials: [
    {
      kind: "lernseite",
      item: "https://example.org/hello.html",
      skill: "hello_world",
      views: 3,
      learners: 2,
      last_viewed: 100,
    },
    {
      kind: "material",
      item: "c/slides.pdf",
      skill: "hello_world",
      views: 2,
      learners: 1,
      last_viewed: 90,
    },
  ],
  material_outcome_correlation: 0.8,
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

  it("shows learning-page and material usage", async () => {
    render(<CourseAnalytics course={course} section="learning" />);

    expect(
      await screen.findByText("Learning pages and material usage"),
    ).toBeInTheDocument();
    expect(screen.getByText("Hello page")).toBeInTheDocument();
    expect(screen.getByText("c/slides.pdf")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    // The question section is not part of this view.
    expect(screen.queryByText("Question quality")).not.toBeInTheDocument();
  });

  it("shows only the question usage in the quiz review", async () => {
    render(<CourseAnalytics course={course} section="questions" />);

    expect(await screen.findByText("Question quality")).toBeInTheDocument();
    expect(screen.getByText("Which answer is correct?")).toBeInTheDocument();
    expect(screen.queryByText("Participants")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Learning pages and material usage"),
    ).not.toBeInTheDocument();
  });

  it("correlates the learning path, material use and outcomes", async () => {
    render(<CourseAnalytics course={course} />);

    expect(
      await screen.findByText("Learning path, material and outcomes"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Material ↔ correct rate: r = 0.80/)).toBeInTheDocument();
    expect(screen.getByText("With material")).toBeInTheDocument();
    expect(screen.getByText("Without material")).toBeInTheDocument();
    expect(screen.getByText("+50 pp")).toBeInTheDocument();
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
