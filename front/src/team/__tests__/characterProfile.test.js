import { describe, expect, it } from "vitest";

import {
  buildCharacterProfilePayload,
  characterSlug,
  cleanCharacterName,
  parseCharacterProfile,
} from "../characterProfile";

const profile = {
  name: "Hypatia",
  role: "A mathematician and astronomer who teaches by diagrams and proofs.",
  prompt:
    "# Hypatia\n\nYou are Hypatia, a mathematician and astronomer who teaches by diagrams and proofs.\n\n## Speciality and instincts\nYou test every claim with a construction.\n\n## Proposing replies from your seat\nAsk for the missing construction.",
  saying: { en: "Let us construct it:", de: "Konstruieren wir es:" },
};

describe("famous character profiles", () => {
  it("builds a request that asks for a full system prompt in the target language", () => {
    const payload = buildCharacterProfilePayload({
      name: "  Hypatia  ",
      language: "de",
      model: "m1",
    });
    const system = payload.messages[0].content;
    expect(system).toContain("German");
    expect(system).toContain("## Spezialität und Instinkte");
    expect(system).toContain("## Antwortvorschläge aus deiner Sicht");
    expect(system).toContain("Du bist <Anzeigename>");
    expect(payload.messages[1].content).toContain("Hypatia");
    expect(payload.settings.model).toBe("m1");
  });

  it("parses fenced JSON and normalises the heading, role and saying", () => {
    const parsed = parseCharacterProfile(
      `Here you go:\n\`\`\`json\n${JSON.stringify(profile)}\n\`\`\``,
      { name: "Hypatia", language: "en" },
    );
    expect(parsed.name).toBe("Hypatia");
    expect(parsed.id).toBe("hypatia");
    expect(parsed.role).toContain("mathematician");
    expect(parsed.prompt.startsWith("# Hypatia")).toBe(true);
    expect(parsed.saying).toEqual({
      en: "Let us construct it:",
      de: "Konstruieren wir es:",
    });
    expect(parsed.types).toEqual(["characters"]);
  });

  it("adds a canonical heading when the prompt lacks one and rejects empty output", () => {
    const parsed = parseCharacterProfile(
      JSON.stringify({
        name: "Ada Lovelace",
        prompt: "You are Ada Lovelace, a systems mathematician.\n\n## Speciality\nStructure first.",
      }),
      { name: "ada lovelace" },
    );
    expect(parsed.name).toBe("Ada Lovelace");
    expect(parsed.prompt.startsWith("# Ada Lovelace")).toBe(true);
    expect(parsed.role).toContain("systems mathematician");
    expect(parseCharacterProfile("not json", { name: "Nobody" })).toBeNull();
  });

  it("cleans names and slugs", () => {
    expect(cleanCharacterName("  Marie   Curie  ")).toBe("Marie Curie");
    expect(characterSlug("Marie Curie")).toBe("marie-curie");
    expect(characterSlug("Ödön von Horváth")).toBe("odon-von-horvath");
  });
});
