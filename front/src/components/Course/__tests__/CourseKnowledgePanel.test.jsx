import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "../../../i18n";
import { parseSkillsDocument } from "../../../utils/gaiaContent";
import { normalizeKnowledgeTrace } from "../../../utils/courseKnowledge";

const mocks = vi.hoisted(() => ({
  useCourseKnowledge: vi.fn(),
}));

vi.mock("../../../hooks/useCourseKnowledge", () => ({
  useCourseKnowledge: mocks.useCourseKnowledge,
}));

import CourseKnowledgePanel from "../CourseKnowledgePanel";

const skillsDoc = parseSkillsDocument({
  topics: [{ key: "intro", name: "Intro" }],
  skills: [
    {
      key: "zeiger",
      topic_key: "intro",
      name: "Zeiger verstehen",
      prerequisites: [],
    },
    {
      key: "felder",
      topic_key: "intro",
      name: "Felder",
      prerequisites: [],
    },
  ],
});

const course = {
  id: "c",
  skillsDoc,
  groups: skillsDoc.groups,
  questions: [
    {
      id: "q1",
      type: "single_choice",
      question: "Which one?",
      answers: ["a", "b"],
      correct: [1],
      skills: ["zeiger"],
    },
  ],
};

const payload = {
  course: "c",
  scope: "course",
  summary: {
    attempts: 12,
    correct: 8,
    correct_rate: 0.66,
    participants: 6,
    skills_total: 2,
    skills_practiced: 2,
    average_gain_level: 1.2,
    average_final_level: 6.4,
    effective_questions: 1,
    model: { fitted_skills: 2, observations: 12 },
  },
  skills: [
    {
      skill: "zeiger",
      name: "Zeiger",
      position: 1,
      attempts: 7,
      learners: 4,
      initial_level: 3,
      final_level: 7,
      gain_level: 4,
      bkt: { prior: 0.2, learn: 0.1, guess: 0.2, slip: 0.1, observations: 7 },
    },
    {
      skill: "felder",
      name: "Felder",
      position: 2,
      attempts: 5,
      learners: 3,
      initial_level: 6,
      final_level: 5,
      gain_level: -1,
    },
  ],
  questions: [
    {
      question: "q1",
      skills: ["zeiger"],
      attempts: 7,
      correct: 5,
      correct_rate: 0.71,
      average_gain: 0.04,
      effectiveness_score: 70,
      effectiveness: "effective",
    },
  ],
  curves: {
    overall: [
      { attempt: 1, level: 3, learners: 2 },
      { attempt: 2, level: 4.5, learners: 3 },
    ],
    skills: {
      zeiger: [
        { attempt: 1, level: 3, learners: 1 },
        { attempt: 2, level: 5, learners: 2 },
      ],
    },
  },
};

const ready = (scope) =>
  mocks.useCourseKnowledge.mockReturnValue({
    status: "ready",
    payload: normalizeKnowledgeTrace({ ...payload, scope }, scope),
    consent: true,
    error: null,
    unavailable: false,
    reload: vi.fn(),
  });

beforeEach(async () => {
  await i18n.changeLanguage("en");
  mocks.useCourseKnowledge.mockReset();
});

describe("CourseKnowledgePanel", () => {
  it("shows the aggregate trace to a trainer", () => {
    ready("course");
    render(<CourseKnowledgePanel course={course} scope="course" />);

    expect(screen.getByText("Knowledge tracing")).toBeInTheDocument();
    expect(screen.getByText("Participants")).toBeInTheDocument();
    expect(screen.getByText("Question effectiveness")).toBeInTheDocument();
    expect(screen.getByText("Which one?")).toBeInTheDocument();
    expect(screen.getByText("Fitted BKT model")).toBeInTheDocument();
    expect(screen.queryByText("Most improved")).not.toBeInTheDocument();
  });

  it("shows the learner's trajectory without cohort counts or questions", () => {
    ready("learner");
    render(<CourseKnowledgePanel course={course} scope="learner" />);

    expect(screen.getByText("Your learning progress")).toBeInTheDocument();
    expect(screen.getByText("Most improved")).toBeInTheDocument();
    expect(screen.getByText("Worth another look")).toBeInTheDocument();
    expect(screen.queryByText("Participants")).not.toBeInTheDocument();
    expect(screen.queryByText("Question effectiveness")).not.toBeInTheDocument();
  });

  it("withholds curves and questions for a small cohort", () => {
    mocks.useCourseKnowledge.mockReturnValue({
      status: "ready",
      payload: normalizeKnowledgeTrace(
        {
          ...payload,
          summary: { ...payload.summary, participants: 3 },
        },
        "course",
      ),
      consent: true,
      error: null,
      unavailable: false,
      reload: vi.fn(),
    });
    render(<CourseKnowledgePanel course={course} scope="course" />);

    expect(
      screen.getByText(/Fewer than five learners have participated/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Question effectiveness"),
    ).not.toBeInTheDocument();
  });

  it("explains consent, unavailability and errors", () => {
    mocks.useCourseKnowledge.mockReturnValue({
      status: "consent",
      payload: null,
      consent: false,
      error: null,
      unavailable: false,
      reload: vi.fn(),
    });
    const { rerender } = render(
      <CourseKnowledgePanel course={course} scope="learner" />,
    );
    expect(screen.getByText(/needs your consent/)).toBeInTheDocument();

    mocks.useCourseKnowledge.mockReturnValue({
      status: "unavailable",
      payload: null,
      consent: true,
      error: null,
      unavailable: true,
      reload: vi.fn(),
    });
    rerender(<CourseKnowledgePanel course={course} scope="learner" />);
    expect(screen.getByText(/does not offer knowledge tracing/)).toBeInTheDocument();

    mocks.useCourseKnowledge.mockReturnValue({
      status: "error",
      payload: null,
      consent: true,
      error: "offline",
      unavailable: false,
      reload: vi.fn(),
    });
    rerender(<CourseKnowledgePanel course={course} scope="learner" />);
    expect(screen.getByText("The knowledge trace could not be loaded.")).toBeInTheDocument();
  });
});
