import { describe, expect, it } from "vitest";

import {
  buildLearningPlan,
  courseProgressReport,
  skillReady,
  topicProgress,
} from "../courseProgress";

const skills = [
  {
    key: "a",
    topicKey: "one",
    name: "A",
    prerequisites: [],
    prerequisiteSkills: [],
  },
  {
    key: "b",
    topicKey: "one",
    name: "B",
    prerequisites: ["a"],
    prerequisiteSkills: [{ key: "a", name: "A", known: true }],
  },
  {
    key: "c",
    topicKey: "two",
    name: "C",
    prerequisites: [],
    prerequisiteSkills: [],
  },
];

const course = {
  skillsDoc: { skills },
  groups: [
    { topic: { key: "one", name: "One" }, skills: [skills[0], skills[1]] },
    { topic: { key: "two", name: "Two" }, skills: [skills[2]] },
  ],
};

const byKey = (rows) => new Map(rows.map((row) => [row.skill, row]));

describe("course progress", () => {
  it("shows the min-max range of a topic and how many skills are practised", () => {
    const progress = topicProgress(
      course.groups[0].skills,
      byKey([
        { skill: "a", level: 8, attempts: 2 },
        { skill: "b", level: 2, attempts: 1 },
      ]),
    );

    expect(progress).toMatchObject({
      min: 2,
      max: 8,
      average: 5,
      practiced: 2,
      total: 2,
    });
  });

  it("treats an unpractised skill as level 0", () => {
    const progress = topicProgress(
      course.groups[0].skills,
      byKey([{ skill: "a", level: 8, attempts: 2 }]),
    );

    expect(progress.min).toBe(0);
    expect(progress.max).toBe(8);
    expect(progress.practiced).toBe(1);
  });

  it("only calls a skill ready when its prerequisites reached the threshold", () => {
    const map = byKey([{ skill: "a", level: 3, attempts: 1 }]);
    expect(skillReady(skills[1], map, new Map(skills.map((s) => [s.key, s])))).toBe(
      false,
    );
    expect(
      skillReady(
        skills[1],
        byKey([{ skill: "a", level: 4, attempts: 1 }]),
        new Map(skills.map((s) => [s.key, s])),
      ),
    ).toBe(true);
  });

  it("puts a new ready skill before due practice in the automatic plan", () => {
    const plan = buildLearningPlan({
      course,
      byKey: byKey([
        { skill: "a", level: 8, attempts: 2, next_review: null },
        { skill: "b", level: 2, attempts: 1, next_review: 1 },
      ]),
      intent: "auto",
    });

    expect(plan[0].skill.key).toBe("c");
    expect(plan.map((entry) => entry.skill.key)).toContain("b");
    expect(plan.find((entry) => entry.skill.key === "b").reason).toBe(
      "review_due",
    );
  });

  it("keeps new and strengthen intents separate", () => {
    const levels = byKey([
      { skill: "a", level: 8, attempts: 2, next_review: null },
      { skill: "b", level: 2, attempts: 1, next_review: 1 },
    ]);
    expect(
      buildLearningPlan({ course, byKey: levels, intent: "new" }).map(
        (entry) => entry.skill.key,
      ),
    ).toEqual(["c"]);
    expect(
      buildLearningPlan({ course, byKey: levels, intent: "strengthen" }).map(
        (entry) => entry.skill.key,
      ),
    ).toEqual(["b"]);
  });

  it("offers a weaknesses plan, lowest practised skill first", () => {
    const plan = buildLearningPlan({
      course,
      byKey: byKey([
        { skill: "a", level: 5, attempts: 2, next_review: null },
        { skill: "b", level: 2, attempts: 1, next_review: null },
      ]),
      intent: "weak",
    });

    expect(plan.map((entry) => entry.skill.key)).toEqual(["b", "a"]);
  });

  it("warm-starts a chosen skill with its weak prerequisite", () => {
    const plan = buildLearningPlan({
      course,
      byKey: byKey([{ skill: "a", level: 1, attempts: 1 }]),
      intent: "focus",
      focusKey: "b",
    });

    expect(plan[0]).toMatchObject({
      skill: { key: "a" },
      reason: "prerequisite",
    });
    expect(plan[1]).toMatchObject({ skill: { key: "b" }, reason: "chosen" });
  });
});

describe("courseProgressReport", () => {
  it("names mastered skills and keeps unpractised ones", () => {
    const report = courseProgressReport(course, {
      skills: [
        { skill: "a", level: 9, attempts: 4, correct: 4 },
        { skill: "b", level: 2.5, attempts: 2, correct: 1 },
      ],
    });

    expect(report.summary).toMatchObject({
      skills: 3,
      practised: 2,
      mastered: 1,
      averageLevel: 5.8,
    });
    expect(report.skills.map((row) => row.key)).toEqual(["a", "b", "c"]);
    expect(report.skills[0]).toMatchObject({
      name: "A",
      topic: "One",
      level: 9,
      mastered: true,
    });
    expect(report.skills[2]).toMatchObject({
      key: "c",
      practised: false,
      level: 0,
    });
    expect(report.topics).toEqual([
      { key: "one", name: "One", skills: 2, practised: 2, averageLevel: 5.8 },
      { key: "two", name: "Two", skills: 1, practised: 0, averageLevel: 0 },
    ]);
  });

  it("keeps the skill names without consent", () => {
    const report = courseProgressReport(course, null, { consent: false });
    expect(report.consent).toBe(false);
    expect(report.summary).toMatchObject({ skills: 3, practised: 0 });
    expect(report.skills.map((row) => row.name)).toEqual(["A", "B", "C"]);
  });
});
