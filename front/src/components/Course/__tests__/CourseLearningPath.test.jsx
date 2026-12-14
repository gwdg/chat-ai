import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "../../../i18n";

const progress = vi.hoisted(() => ({
  byKey: new Map(),
}));

vi.mock("../CourseProgressContext", () => ({
  useCourseProgress: () => ({
    status: "ready",
    profile: { overall: 5, skills: [] },
    byKey: progress.byKey,
  }),
}));

import CourseLearningPath from "../CourseLearningPath";

const skills = [
  {
    key: "a",
    topicKey: "one",
    name: "Alpha",
    prerequisites: [],
    prerequisiteSkills: [],
  },
  {
    key: "b",
    topicKey: "one",
    name: "Beta",
    prerequisites: ["a"],
    prerequisiteSkills: [{ key: "a", name: "Alpha", known: true }],
  },
  {
    key: "c",
    topicKey: "two",
    name: "Gamma",
    prerequisites: [],
    prerequisiteSkills: [],
  },
];

const course = {
  id: "c",
  skillsDoc: { skills },
  groups: [
    { topic: { key: "one", name: "One" }, skills: [skills[0], skills[1]] },
    { topic: { key: "two", name: "Two" }, skills: [skills[2]] },
  ],
  questions: [{ id: "q", skills: ["a"], type: "single_choice" }],
  lernseiten: [
    {
      skill: "c",
      title: "Gamma page",
      url: "https://example.org/c.html",
    },
  ],
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  progress.byKey = new Map([
    ["a", { skill: "a", level: 8, attempts: 2 }],
    ["b", { skill: "b", level: 2, attempts: 1 }],
  ]);
});

describe("CourseLearningPath", () => {
  it("recommends the ready new skill and starts its learning page", () => {
    const onOpenLernseite = vi.fn();
    render(
      <CourseLearningPath course={course} onOpenLernseite={onOpenLernseite} />,
    );

    expect(screen.getByText("Gamma")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Start" }));

    expect(onOpenLernseite).toHaveBeenCalledWith(
      expect.objectContaining({ skill: "c" }),
    );
  });

  it("restricts the plan to a chosen skill and exposes its details", () => {
    const onSelectSkill = vi.fn();
    render(
      <CourseLearningPath
        course={course}
        focusSkill="b"
        onSelectSkill={onSelectSkill}
      />,
    );

    expect(screen.getAllByText("Beta").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(onSelectSkill).toHaveBeenCalledWith("b");
  });
});
