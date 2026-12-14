import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "../../../i18n";

const progress = vi.hoisted(() => ({
  byKey: new Map(),
}));

vi.mock("../CourseProgressContext", () => ({
  useCourseProgress: () => ({
    status: "ready",
    byKey: progress.byKey,
  }),
}));

import CourseSkillTree from "../CourseSkillTree";

const skill = (key, topicKey, prerequisites = []) => ({
  key,
  topicKey,
  name: key,
  concept: key,
  prerequisites,
  prerequisiteSkills: prerequisites.map((prerequisite) => ({
    key: prerequisite,
    name: prerequisite,
    known: true,
  })),
});

const course = {
  skillsDoc: {
    skills: [
      skill("a", "one"),
      skill("b", "one", ["a"]),
      skill("c", "one", ["b"]),
      skill("d", "two"),
    ],
  },
  groups: [
    { topic: { key: "one", name: "One" }, skills: [] },
    { topic: { key: "two", name: "Two" }, skills: [] },
  ],
  questions: [],
  lernseiten: [],
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  progress.byKey = new Map([
    ["a", { skill: "a", level: 8, attempts: 2 }],
    ["b", { skill: "b", level: 0, attempts: 0 }],
    ["c", { skill: "c", level: 0, attempts: 0 }],
    ["d", { skill: "d", level: 0, attempts: 0 }],
  ]);
});

describe("CourseSkillTree progressive view", () => {
  it("shows roots and ready follow-ups with their level", () => {
    render(<CourseSkillTree course={course} />);

    expect(screen.getByTitle("a — 8.0/10")).toBeInTheDocument();
    expect(screen.getByTitle(/^b — not started/)).toBeInTheDocument();
    // c depends on b, which has no sufficient level yet.
    expect(screen.queryByTitle(/^c —/)).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Show all skills" })).toBeInTheDocument();
  });

  it("reveals the locked skills when the user asks for all", () => {
    render(<CourseSkillTree course={course} />);

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Show all skills" }),
    );

    expect(screen.getByTitle(/^c —/)).toBeInTheDocument();
  });
});
