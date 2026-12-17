import { describe, expect, it } from "vitest";
import { isExternalModel } from "../externalModel";

describe("isExternalModel", () => {
  it("reads the display name the deployed /models uses", () => {
    expect(
      isExternalModel({ id: "openai-gpt6-astra", name: "OpenAI GPT-6 Astra (External)" }),
    ).toBe(true);
    expect(isExternalModel({ id: "custom", name: "Something external" })).toBe(true);
  });

  it("honours the external flag when a deployment sends one", () => {
    expect(isExternalModel({ id: "custom", external: true })).toBe(true);
  });

  it("falls back to the backend's id rule", () => {
    expect(isExternalModel({ id: "openai-gpt6-astra" })).toBe(true);
    expect(isExternalModel({ id: "openai_gpt6_astra" })).toBe(true);
    expect(isExternalModel("claude-opus-5")).toBe(true);
  });

  it("keeps local models local", () => {
    expect(isExternalModel({ id: "qwen3.5-122b-a10b", name: "Qwen 3.5" })).toBe(false);
    expect(isExternalModel({ id: "openai-gpt-oss-120b" })).toBe(false);
    expect(isExternalModel(undefined)).toBe(false);
  });
});
