import { describe, expect, it } from "vitest";

import {
  modelSupportsFileType,
  modelSupportsReasoning,
} from "../modelCapabilities";

describe("modelSupportsReasoning", () => {
  it("trusts the models endpoint when it lists the thought output", () => {
    expect(
      modelSupportsReasoning({ id: "unknown", output: ["text", "thought"] }),
    ).toBe(true);
  });

  it("uses the model config when the endpoint does not list thought", () => {
    // gemma-4-31b-it has a reasoning setting (none/on) but no thought output.
    expect(
      modelSupportsReasoning({ id: "gemma-4-31b-it", output: ["text"] }),
    ).toBe(true);
  });

  it("is false when neither source declares reasoning", () => {
    expect(modelSupportsReasoning({ id: "unknown", output: ["text"] })).toBe(
      false,
    );
    expect(modelSupportsReasoning(undefined)).toBe(false);
  });
});

describe("modelSupportsFileType", () => {
  it("lets GPT-5/6 models accept unprocessed PDF and DOCX files", () => {
    const ids = [
      "openai-gpt5",
      "openai-gpt5-mini",
      "openai-gpt5-nano",
      "openai-gpt5.1",
      "openai-gpt5.2",
      "openai-gpt5.4",
      "openai-gpt5.4-mini",
      "openai-gpt5.4-nano",
      "openai-gpt5.5",
      "openai-gpt5.6-luna",
      "openai-gpt5.6-sol",
      "openai-gpt5.6-terra",
      "openai-gpt6-astra",
      "openai-gpt6-luna",
      "openai-gpt6-sol",
    ];
    for (const id of ids) {
      const model = { id, input: ["text", "image"], output: ["text"] };
      expect(modelSupportsFileType(model, "pdf")).toBe(true);
      expect(modelSupportsFileType(model, "docx")).toBe(true);
    }
  });

  it("does not mark the text-only gpt-oss-120b as supporting binary documents", () => {
    const model = {
      id: "openai-gpt-oss-120b",
      input: ["text"],
      output: ["text"],
    };
    expect(modelSupportsFileType(model, "pdf")).toBe(false);
    expect(modelSupportsFileType(model, "docx")).toBe(false);
  });
});
