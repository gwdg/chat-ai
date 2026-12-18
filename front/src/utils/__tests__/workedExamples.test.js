import { describe, expect, it } from "vitest";

import {
  activeWorkedExamples,
  answerWorkedExampleQuestion,
  awaitingWorkedExampleQuestion,
  createWorkedExampleSession,
  parseWorkedExamplesDocument,
  pickWorkedExample,
  revealNextWorkedExampleEvent,
  skipWorkedExampleQuestion,
  visibleWorkedExampleEvents,
  workedExamplesForSkill,
} from "../workedExamples";

const document = {
  format: "gaia-worked-examples",
  version: 1,
  course: "c",
  worked_examples: [
    {
      id: "we-1",
      title: "Sum of a list",
      infotext: "Watch the example.",
      tutor_prompt: "Help gently.",
      skills: ["arrays"],
      attachments: ["trace.png"],
      content: [
        {
          type: "step",
          heading: "Read the task",
          thoughts: "What is asked?",
          example: "Sum all numbers.",
          instruction: "Tutor instruction one",
        },
        {
          type: "question",
          question: "What is the first sum?",
          answer: "Reference answer",
          instruction: "Tutor instruction two",
        },
      ],
    },
    {
      id: "we-draft",
      title: "Draft example",
      status: "draft",
      content: [{ type: "step", heading: "Only", thoughts: "Text", example: "" }],
    },
    { id: "bad", title: "No steps", content: [] },
  ],
};

describe("parseWorkedExamplesDocument", () => {
  it("normalizes entries and drops invalid ones", () => {
    const parsed = parseWorkedExamplesDocument(JSON.stringify(document));
    expect(parsed.examples).toHaveLength(2);
    expect(parsed.examples[0]).toMatchObject({
      id: "we-1",
      status: "active",
      tutorPrompt: "Help gently.",
      skills: ["arrays"],
      attachments: ["trace.png"],
    });
    expect(parsed.examples[0].content[0]).toMatchObject({
      type: "step",
      heading: "Read the task",
      instruction: "Tutor instruction one",
    });
    expect(parsed.examples[1].status).toBe("draft");
    expect(parsed.examples[1].content[0].id).toContain("we-draft-step-");
  });

  it("rejects a foreign format and accepts an object without format", () => {
    expect(() =>
      parseWorkedExamplesDocument({ format: "other", worked_examples: [] }),
    ).toThrow(/format/i);
    expect(parseWorkedExamplesDocument({ worked_examples: [] }).examples).toEqual([]);
  });
});

describe("worked example lookup", () => {
  it("filters by status and skill and picks by search or skill", () => {
    const { examples } = parseWorkedExamplesDocument(document);
    expect(activeWorkedExamples(examples).map((item) => item.id)).toEqual(["we-1"]);
    expect(workedExamplesForSkill(examples, "arrays").map((item) => item.id)).toEqual([
      "we-1",
    ]);
    expect(pickWorkedExample(examples, { search: "sum" })?.id).toBe("we-1");
    const skillMap = new Map([["arrays", { key: "arrays", name: "Arrays" }]]);
    expect(pickWorkedExample(examples, { skill: "Arrays", skillMap })?.id).toBe("we-1");
  });
});

describe("worked example session flow", () => {
  const { examples } = parseWorkedExamplesDocument(document);
  const example = examples[0];

  it("reveals a step, pauses on the final question and completes after answering", () => {
    let session = createWorkedExampleSession("we-1", 1000);
    expect(awaitingWorkedExampleQuestion(example, session)).toBeNull();

    const first = revealNextWorkedExampleEvent(example, session, 1100);
    expect(first.event.type).toBe("step");
    session = first.session;
    expect(session.nextEventIndex).toBe(1);
    expect(session.state).toBe("active");
    expect(visibleWorkedExampleEvents(example, session)).toHaveLength(1);

    const second = revealNextWorkedExampleEvent(example, session, 1200);
    expect(second.event.type).toBe("question");
    session = second.session;
    expect(session.state).toBe("active");
    expect(awaitingWorkedExampleQuestion(example, session)?.eventIndex).toBe(1);

    // Continue is blocked while a question waits for an answer.
    expect(revealNextWorkedExampleEvent(example, session, 1300).changed).toBe(false);

    session = answerWorkedExampleQuestion(example, session, 1, "  42  ", 1400);
    expect(session.answers[1].text).toBe("42");
    expect(session.state).toBe("completed");
    expect(session.completedAt).toBe(1400);
    expect(awaitingWorkedExampleQuestion(example, session)).toBeNull();
  });

  it("skips a question without recording an answer", () => {
    let session = createWorkedExampleSession("we-1", 1000);
    session = revealNextWorkedExampleEvent(example, session, 1100).session;
    session = revealNextWorkedExampleEvent(example, session, 1200).session;
    session = skipWorkedExampleQuestion(example, session, 1, 1300);
    expect(session.answers[1]).toMatchObject({ skipped: true });
    expect(session.state).toBe("completed");
  });

  it("completes after a final step and ignores empty answers", () => {
    const stepOnly = {
      id: "steps",
      content: [
        { id: "s1", type: "step", heading: "One", thoughts: "", example: "" },
      ],
    };
    let session = createWorkedExampleSession("steps", 1000);
    session = revealNextWorkedExampleEvent(stepOnly, session, 1100).session;
    expect(session.state).toBe("completed");
    expect(answerWorkedExampleQuestion(example, session, 1, "", 1200)).toBe(session);
  });
});
