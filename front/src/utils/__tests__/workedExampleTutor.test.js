import { describe, expect, it } from "vitest";

import {
  buildWorkedExampleTutorMessages,
  buildWorkedExampleTutorPrompt,
  isContinueCommand,
} from "../workedExampleTutor";

const course = {
  persona: {
    messages: [
      { role: "system", content: "Du bist der C-Tutor." },
    ],
  },
};
const example = {
  id: "we",
  infotext: "Einführung",
  tutorPrompt: "Sei geduldig.",
  content: [
    {
      id: "s1",
      type: "step",
      heading: "Sichtbarer Schritt",
      thoughts: "Gedanke",
      example: "Code",
      instruction: "Nur sichtbare Schritt-Anweisung",
    },
    {
      id: "q1",
      type: "question",
      question: "Aktuelle Frage",
      answer: "Referenzantwort",
      instruction: "Aktuelle Frageanweisung",
    },
    {
      id: "s2",
      type: "step",
      heading: "Zukünftiger Schritt",
      thoughts: "Geheim",
      example: "Geheim",
      instruction: "Geheim",
    },
  ],
};
const session = {
  id: "s",
  state: "active",
  nextEventIndex: 2,
  answers: {},
  tutorMessages: [
    { id: "m1", role: "user", content: "Hallo" },
    { id: "m2", role: "assistant", content: "Hi" },
  ],
};

describe("worked-example tutor prompt", () => {
  it("includes only visible events, the current reference answer and the tutor prompt", () => {
    const prompt = buildWorkedExampleTutorPrompt({ course, example, session });
    expect(prompt).toContain("Du bist der C-Tutor.");
    expect(prompt).toContain("Aktueller Modus: Tutoring");
    expect(prompt).toContain("Sei geduldig.");
    expect(prompt).toContain("Sichtbarer Schritt");
    expect(prompt).toContain("Aktuelle Frage");
    expect(prompt).toContain("Referenzantwort");
    expect(prompt).toContain("Aktuelle Frageanweisung");
    expect(prompt).not.toContain("Nur sichtbare Schritt-Anweisung");
    expect(prompt).not.toContain("Zukünftiger Schritt");
    expect(prompt).not.toContain("Geheim");
  });

  it("presents the intro as visible content even before the first event", () => {
    const prompt = buildWorkedExampleTutorPrompt({
      course,
      example,
      session: { ...session, nextEventIndex: 0 },
    });
    expect(prompt).toContain("Einstiegstext:\nEinführung");
    expect(prompt).toContain("Der Einstiegstext oben ist der einzige sichtbare Inhalt");
    expect(prompt).toContain("sage niemals, die Ansicht sei leer");
  });

  it("builds model messages with the persisted tutor history", () => {
    const messages = buildWorkedExampleTutorMessages({
      course,
      example,
      session,
      userMessage: "Neue Frage",
    });
    expect(messages[0].role).toBe("system");
    expect(messages.slice(1)).toEqual([
      { role: "user", content: "Hallo" },
      { role: "assistant", content: "Hi" },
      { role: "user", content: "Neue Frage" },
    ]);
  });

  it("treats weiter/continue as a lesson command unless a question awaits an answer", () => {
    expect(isContinueCommand("weiter", example, { ...session, nextEventIndex: 1 })).toBe(true);
    expect(isContinueCommand(" continue ", example, { ...session, nextEventIndex: 1 })).toBe(true);
    // The revealed question has no answer yet: typing "weiter" goes to the tutor.
    expect(isContinueCommand("weiter", example, session)).toBe(false);
    // Once answered, the command advances again.
    expect(
      isContinueCommand("weiter", example, {
        ...session,
        answers: { 1: { text: "ok" } },
      }),
    ).toBe(true);
  });
});
