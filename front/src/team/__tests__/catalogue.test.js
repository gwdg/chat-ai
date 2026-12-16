import { describe, expect, it } from "vitest";

import {
  CATALOG_DE,
  CATALOG_EN,
  CATALOG_PRESETS,
  CATALOG_TYPES,
  catalogueFor,
  filterCatalogue,
} from "../catalogue";

describe("teammate catalogue", () => {
  it("keeps ids stable across languages and names unique", () => {
    expect(CATALOG_EN.map((entry) => entry.id)).toEqual(
      CATALOG_DE.map((entry) => entry.id),
    );
    expect(new Set(CATALOG_EN.map((entry) => entry.id)).size).toBe(
      CATALOG_EN.length,
    );
    expect(new Set(CATALOG_EN.map((entry) => entry.name)).size).toBe(
      CATALOG_EN.length,
    );
    // The named colleagues keep their names in both languages; role entries translate.
    for (const id of ["timo", "lena", "aylin", "marco", "clara", "emre", "yusuf", "mira"]) {
      expect(CATALOG_EN.find((entry) => entry.id === id)?.name).toBe(
        CATALOG_DE.find((entry) => entry.id === id)?.name,
      );
    }
  });

  it("gives every entry a type, a role and a complete system prompt", () => {
    for (const catalog of [CATALOG_EN, CATALOG_DE]) {
      for (const entry of catalog) {
        expect(["role", "named"]).toContain(entry.kind);
        expect(entry.types.length).toBeGreaterThan(0);
        for (const type of entry.types) expect(CATALOG_TYPES).toContain(type);
        expect(entry.role.length).toBeGreaterThan(8);
        expect(entry.prompt.startsWith(`# ${entry.name}`)).toBe(true);
        expect(entry.prompt.length).toBeGreaterThan(150);
        expect(entry.saying.en.length).toBeGreaterThan(3);
        expect(entry.saying.de.length).toBeGreaterThan(3);
      }
    }
  });

  it("keeps the catalogue row descriptions short and about the character", () => {
    for (const catalog of [CATALOG_EN, CATALOG_DE]) {
      for (const entry of catalog) {
        expect(entry.role.length).toBeLessThanOrEqual(90);
        expect(entry.role.split(/[.!?]/).filter((part) => part.trim())).toHaveLength(1);
      }
    }
  });

  it("gives every profile a distinct speciality and suggestion lens", () => {
    for (const catalog of [CATALOG_EN, CATALOG_DE]) {
      const prompts = catalog.map((entry) => entry.prompt);
      expect(new Set(prompts).size).toBe(prompts.length);
      for (const entry of catalog) {
        expect(entry.prompt).toMatch(/## (Speciality|Spezialität)/);
        expect(entry.prompt).toMatch(
          /## (Proposing replies|Antwortvorschläge)/,
        );
        expect(entry.prompt.length).toBeGreaterThan(900);
      }
    }
  });

  it("offers real-world professions alongside the roles and characters", () => {
    for (const id of [
      "physician",
      "nurse",
      "medical-student",
      "student",
      "lawyer",
      "software-engineer",
      "teacher",
      "social-worker",
      "architect",
      "accountant",
      "product-manager",
    ]) {
      expect(CATALOG_EN.find((entry) => entry.id === id)?.kind).toBe("role");
      expect(CATALOG_DE.find((entry) => entry.id === id)?.kind).toBe("role");
    }
    expect(
      filterCatalogue(CATALOG_EN, { query: "doctor" }).map((entry) => entry.id),
    ).toContain("physician");
    expect(
      filterCatalogue(CATALOG_EN, { query: "student" }).map((entry) => entry.id),
    ).toEqual(expect.arrayContaining(["student", "medical-student"]));
  });

  it("gives the characters tiny AI-flavoured names while keeping search aliases", () => {
    expect(CATALOG_EN.find((entry) => entry.id === "yoda")?.name).toBe("Master YodAI");
    expect(CATALOG_DE.find((entry) => entry.id === "yoda")?.name).toBe("Meister YodAI");
    expect(CATALOG_EN.find((entry) => entry.id === "gerald")?.name).toBe("GerAId");
    expect(
      filterCatalogue(CATALOG_EN, { query: "Sherlock Holmes" }).map((entry) => entry.id),
    ).toContain("sherlock");
  });

  it("gives every profile a voice and traits section", () => {
    for (const catalog of [CATALOG_EN, CATALOG_DE]) {
      for (const entry of catalog) {
        expect(entry.prompt).toMatch(/## (Voice|Stimme)\b/);
      }
    }
  });

  it("requires the catalogue characters to keep their unmistakable voice", () => {
    for (const catalog of [CATALOG_EN, CATALOG_DE]) {
      for (const entry of catalog.filter((item) => item.types.includes("characters"))) {
        expect(entry.prompt).toMatch(/## (Voice — unmistakable|Stimme — unverwechselbar)/);
      }
    }
    expect(CATALOG_EN.find((entry) => entry.id === "yoda")?.prompt).toContain(
      "EVERY sentence must use Yoda's syntax",
    );
    expect(CATALOG_EN.find((entry) => entry.id === "sherlock")?.prompt).toContain(
      "Data first.",
    );
    expect(CATALOG_EN.find((entry) => entry.id === "gerald")?.prompt).toContain(
      "Acceptable.",
    );
  });

  it("offers characters, including a grumpy one and Master Yoda", () => {
    const characters = CATALOG_EN.filter((entry) =>
      entry.types.includes("characters"),
    ).map((entry) => entry.id);

    expect(characters).toContain("yoda");
    expect(characters).toContain("gerald");
    expect(CATALOG_EN.find((entry) => entry.id === "gerald")?.tags).toContain(
      "grumpy",
    );
    expect(CATALOG_EN.find((entry) => entry.id === "yoda")?.prompt).toMatch(
      /EVERY sentence must use Yoda's syntax|front the object/,
    );
  });

  it("separates named characters from plain role drafts", () => {
    const entries = catalogueFor("en");
    const named = filterCatalogue(entries, { kind: "named" });
    const roles = filterCatalogue(entries, { kind: "role" });

    expect(named.every((entry) => entry.kind === "named")).toBe(true);
    expect(roles.every((entry) => entry.kind === "role")).toBe(true);
    expect(named.map((entry) => entry.id)).toContain("yoda");
    expect(named.map((entry) => entry.id)).toContain("timo");
    expect(roles.map((entry) => entry.id)).toContain("note-taker");
    expect(roles.map((entry) => entry.id)).not.toContain("yoda");
  });

  it("keeps the presets pointing at catalogue entries", () => {
    for (const preset of CATALOG_PRESETS) {
      for (const id of preset.entryIds) {
        expect(CATALOG_EN.some((entry) => entry.id === id)).toBe(true);
      }
    }
  });

  it("filters by type and searches names, roles and tags", () => {
    const entries = catalogueFor("en");

    expect(
      filterCatalogue(entries, { type: "characters" }).every((entry) =>
        entry.types.includes("characters"),
      ),
    ).toBe(true);
    expect(filterCatalogue(entries, { query: "yoda" }).map((e) => e.id)).toEqual([
      "yoda",
    ]);
    expect(
      filterCatalogue(entries, { query: "grumpy" }).map((e) => e.id),
    ).toEqual(["gerald"]);
    expect(
      filterCatalogue(entries, { query: "statistics" }).map((e) => e.id),
    ).toEqual(["lena"]);
    expect(
      filterCatalogue(entries, { query: "proposal", type: "advisory" }).map(
        (e) => e.id,
      ),
    ).toEqual(["timo"]);
    expect(filterCatalogue(entries)).toHaveLength(entries.length);
  });
});
