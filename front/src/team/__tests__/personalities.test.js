import { describe, expect, it } from "vitest";

import {
  PERSONALITIES_DE,
  PERSONALITIES_EN,
  PERSONALITY_NEEDS,
  personalitiesFor,
} from "../personalities";

describe("named teammates", () => {
  it("offers one person per need, with stable names in both languages", () => {
    expect(PERSONALITIES_EN).toHaveLength(8);
    expect(new Set(PERSONALITIES_EN.map((person) => person.slug)).size).toBe(8);
    expect(new Set(PERSONALITIES_EN.map((person) => person.name)).size).toBe(8);
    for (const need of PERSONALITY_NEEDS) {
      expect(PERSONALITIES_EN.some((person) => person.need === need)).toBe(true);
    }

    expect(PERSONALITIES_DE.map((person) => person.slug)).toEqual(
      PERSONALITIES_EN.map((person) => person.slug),
    );
    expect(PERSONALITIES_DE.map((person) => person.name)).toEqual(
      PERSONALITIES_EN.map((person) => person.name),
    );
  });

  it("gives each person a complete AGENTS.md and a one-line role", () => {
    for (const language of ["en", "de"]) {
      for (const person of personalitiesFor(language)) {
        expect(person.prompt.startsWith(`# ${person.name}`)).toBe(true);
        expect(person.prompt.length).toBeGreaterThan(200);
        expect(person.role.length).toBeGreaterThan(10);
      }
    }
  });

  it("reads like the example: Timo reviews research proposals", () => {
    expect(personalitiesFor("en").find((person) => person.slug === "timo")?.role).toMatch(
      /research proposals/i,
    );
  });
});
