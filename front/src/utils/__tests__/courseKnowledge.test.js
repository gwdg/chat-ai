import { describe, expect, it } from "vitest";

import {
  formatKnowledgeGain,
  formatKnowledgeLevel,
  knowledgeHighlights,
  knowledgeReport,
  knowledgeSkillRows,
  normalizeKnowledgeTrace,
} from "../courseKnowledge";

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
    effective_questions: 2,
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

const course = {
  id: "c",
  groups: [{ topic: { key: "intro", name: "Intro" }, skills: [] }],
  skillsDoc: {
    skills: [
      { key: "zeiger", name: "Zeiger verstehen", topicKey: "intro" },
      { key: "felder", name: "Felder", topicKey: "intro" },
      { key: "neu", name: "Neu", topicKey: "intro" },
    ],
  },
};

describe("courseKnowledge helpers", () => {
  it("normalises the service snake_case payload", () => {
    const trace = normalizeKnowledgeTrace(payload, "course");
    expect(trace.scope).toBe("course");
    expect(trace.summary.averageGainLevel).toBe(1.2);
    expect(trace.summary.model.fittedSkills).toBe(2);
    expect(trace.curves.overall).toHaveLength(2);
    expect(trace.curves.skills.zeiger).toHaveLength(2);
    expect(trace.skills[0]).toMatchObject({
      key: "zeiger",
      initialLevel: 3,
      finalLevel: 7,
      gainLevel: 4,
    });
    expect(trace.questions[0].effectiveness).toBe("effective");
  });

  it("falls back to the raw 0-1 initial/final values", () => {
    const trace = normalizeKnowledgeTrace(
      {
        skills: [
          { skill: "zeiger", attempts: 1, initial: 0.25, final: 0.6 },
        ],
      },
      "learner",
    );
    expect(trace.skills[0]).toMatchObject({
      initialLevel: 2.5,
      finalLevel: 6,
    });
  });

  it("joins the course names and keeps an unpractised skill", () => {
    const trace = normalizeKnowledgeTrace(payload, "course");
    const rows = knowledgeSkillRows(trace, course);

    expect(rows.map((row) => row.key)).toEqual(["zeiger", "felder", "neu"]);
    expect(rows[0]).toMatchObject({
      name: "Zeiger verstehen",
      topic: "Intro",
      attempts: 7,
    });
    expect(rows[2]).toMatchObject({
      name: "Neu",
      attempts: 0,
      gainLevel: null,
    });
  });

  it("highlights the largest gain and the weakest practised skill", () => {
    const trace = normalizeKnowledgeTrace(payload, "learner");
    const { improved, attention } = knowledgeHighlights(
      knowledgeSkillRows(trace, course),
    );

    expect(improved.map((row) => row.key)).toEqual(["zeiger"]);
    expect(attention.map((row) => row.key)).toEqual(["felder"]);
  });

  it("builds an identity-free report for the chat tools", () => {
    const trace = normalizeKnowledgeTrace(payload, "learner");
    const report = knowledgeReport(trace);

    expect(report).toMatchObject({
      attempts: 12,
      finalLevel: 6.4,
      gainLevel: 1.2,
    });
    expect(report.skills.map((row) => row.key)).toEqual(["zeiger", "felder"]);
  });

  it("formats levels and signed gains", () => {
    expect(formatKnowledgeLevel(4)).toBe("4.0");
    expect(formatKnowledgeLevel(null)).toBe("—");
    expect(formatKnowledgeGain(1.24)).toBe("+1.2");
    expect(formatKnowledgeGain(-0.44)).toBe("-0.4");
    expect(formatKnowledgeGain(0)).toBe("0.0");
  });
});
