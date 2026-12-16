import { describe, expect, it } from "vitest";

import {
  CONSULTATION_LEAD_PROMPT,
  DEVILS_ADVOCATE_PROMPT,
  secondOpinionProfile,
} from "../consultation";

describe("team consultation prompts", () => {
  it("asks the dissenting reviewer for a concrete, evidence-bound objection", () => {
    expect(DEVILS_ADVOCATE_PROMPT).toContain("# Devil's Advocate");
    expect(DEVILS_ADVOCATE_PROMPT).toContain("Strongest objection");
    expect(DEVILS_ADVOCATE_PROMPT).toContain("Missing evidence");
    expect(DEVILS_ADVOCATE_PROMPT).toContain("What would change my mind");
    expect(DEVILS_ADVOCATE_PROMPT).toContain("never invent a source");
  });

  it("asks the consultation lead for a decision brief, not another debate", () => {
    expect(CONSULTATION_LEAD_PROMPT).toContain("# Consultation Lead");
    expect(CONSULTATION_LEAD_PROMPT).toContain("Options and trade-offs");
    expect(CONSULTATION_LEAD_PROMPT).toContain("Assumptions");
    expect(CONSULTATION_LEAD_PROMPT).toContain("Uncertainty");
    expect(CONSULTATION_LEAD_PROMPT).toContain("Open questions");
  });

  it("keeps the member profile and adds second-opinion instructions", () => {
    const profile = "# Analyst\n\nYou check the evidence.";
    const prompt = secondOpinionProfile({ prompt: profile });
    expect(prompt.startsWith(profile)).toBe(true);
    expect(prompt).toContain("## Second-opinion instructions");
    expect(prompt).toContain("Do not simply agree");
  });
});
