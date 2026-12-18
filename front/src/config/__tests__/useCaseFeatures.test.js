import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  tools: true,
  arcanas: true,
  courses: true,
  courseMaterial: true,
  brandId: "gaia",
  features: {},
}));

vi.mock("../../utils/modules.js", () => ({
  isToolsEnabled: () => state.tools,
  isToolPanelAvailable: () => state.tools,
  isAdvancedModeUseful: () => false,
  isAgentEnabled: () => false,
  isAgentsEnabled: () => false,
  isArcanasEnabled: () => state.arcanas,
  isFeedbackEnabled: () => false,
  isSpeechEnabled: () => false,
  isSyncEnabled: () => false,
}));
vi.mock("../deployment.js", () => ({
  isFeatureEnabled: (name) => state.features[name] !== false,
}));
vi.mock("../brands.js", () => ({
  currentBrand: () => ({ id: state.brandId, ui: {} }),
}));
vi.mock("../brandFeatures.js", () => ({
  brandFeatureFlag: (key) =>
    key === "courses"
      ? state.courses
      : key === "course_material"
        ? state.courseMaterial
        : false,
}));

import {
  buildUseCaseGuide,
  buildUseCasePrompt,
  isUseCaseAvailable,
  useCases,
} from "../useCases";

beforeEach(() => {
  state.tools = true;
  state.arcanas = true;
  state.courses = true;
  state.courseMaterial = true;
  state.brandId = "gaia";
  state.features = {};
});

describe("new feature use cases", () => {
  it("gates the course use cases on the GAIA course brand features", () => {
    for (const id of [
      "course_worked_examples",
      "course_open_quiz",
      "course_chat_worked_example",
    ]) {
      expect(isUseCaseAvailable(id), id).toBe(true);
      expect(buildUseCaseGuide(id), id).not.toBeNull();
    }

    state.courses = false;
    expect(isUseCaseAvailable("course_worked_examples")).toBe(false);
    expect(isUseCaseAvailable("course_open_quiz")).toBe(false);
    expect(isUseCaseAvailable("course_chat_worked_example")).toBe(false);

    state.courses = true;
    state.brandId = "gaia-tutor";
    expect(isUseCaseAvailable("course_worked_examples")).toBe(false);

    state.brandId = "gaia";
    state.courseMaterial = false;
    expect(isUseCaseAvailable("course_worked_examples")).toBe(true);
    expect(isUseCaseAvailable("course_chat_worked_example")).toBe(false);
  });

  it("gates the Arcana answer-verification case on tools and Arcanas", () => {
    expect(isUseCaseAvailable("rag_answer_verification")).toBe(true);
    expect(buildUseCaseGuide("rag_answer_verification")?.steps).toHaveLength(5);

    state.arcanas = false;
    expect(isUseCaseAvailable("rag_answer_verification")).toBe(false);
    state.arcanas = true;
    state.tools = false;
    expect(isUseCaseAvailable("rag_answer_verification")).toBe(false);
  });

  it("offers the gated cases to the Meta chat and nothing else", () => {
    const prompt = buildUseCasePrompt();
    expect(prompt).toContain("course_worked_examples:");
    expect(prompt).toContain("course_open_quiz:");
    expect(prompt).toContain("course_chat_worked_example:");
    expect(prompt).toContain("rag_answer_verification:");

    state.courses = false;
    state.tools = false;
    const gated = buildUseCasePrompt();
    expect(gated).not.toContain("course_worked_examples:");
    expect(gated).not.toContain("rag_answer_verification:");
    expect(gated).toContain("analyze_paper:");
  });

  it("keeps the new use cases in their categories with translated steps", () => {
    expect(useCases.course_worked_examples.steps.map((s) => s.textKey)).toEqual([
      "use_cases.course_worked_examples.step1",
      "use_cases.course_worked_examples.step2",
      "use_cases.course_worked_examples.step3",
      "use_cases.course_worked_examples.step4",
      "use_cases.course_worked_examples.step5",
    ]);
    expect(useCases.course_open_quiz.steps).toHaveLength(3);
  });
});
