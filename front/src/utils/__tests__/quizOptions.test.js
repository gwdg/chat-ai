import { describe, expect, it } from "vitest";

import { originalSelection, shuffleQuizOptions } from "../quizOptions";

const question = {
  id: "q1",
  answers: ["A", "B", "C", "D"],
  correct: [0, 2],
};

describe("shuffleQuizOptions", () => {
  it("keeps the correct options mapped to their new positions", () => {
    const shown = shuffleQuizOptions(question, [2, 0, 3, 1]);
    expect(shown.answers).toEqual(["C", "A", "D", "B"]);
    expect(shown.correct).toEqual([0, 1]);
    expect(shown.optionOrder).toEqual([2, 0, 3, 1]);
    // The source question is not mutated.
    expect(question.answers).toEqual(["A", "B", "C", "D"]);
  });

  it("produces a complete permutation when no order is given", () => {
    const shown = shuffleQuizOptions(question);
    expect([...shown.optionOrder].sort()).toEqual([0, 1, 2, 3]);
    expect(shown.answers).toHaveLength(4);
  });

  it("maps a displayed selection back to the original indexes", () => {
    const shown = shuffleQuizOptions(question, [2, 0, 3, 1]);
    expect(originalSelection(shown, [0, 3])).toEqual([2, 1]);
  });

  it("leaves a question without options alone", () => {
    const open = { id: "q2", type: "open_end", answers: [], correct: [] };
    expect(shuffleQuizOptions(open)).toBe(open);
  });
});
