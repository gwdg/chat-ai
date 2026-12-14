import { describe, expect, it } from "vitest";

import {
  normalizeTeamLanguage,
  resolveTeamLanguage,
  teamLanguageInstruction,
} from "../language";

describe("team language", () => {
  it("follows the interface language on auto", () => {
    expect(resolveTeamLanguage("auto", "de")).toBe("de");
    expect(resolveTeamLanguage("auto", "de-DE")).toBe("de");
    expect(resolveTeamLanguage(undefined, "en-GB")).toBe("en");
    expect(resolveTeamLanguage("auto", undefined)).toBe("en");
  });

  it("pins a stored choice over the interface language", () => {
    expect(resolveTeamLanguage("en", "de")).toBe("en");
    expect(resolveTeamLanguage("de", "en")).toBe("de");
  });

  it("normalizes anything unknown to auto", () => {
    expect(normalizeTeamLanguage("fr")).toBe("auto");
    expect(normalizeTeamLanguage(null)).toBe("auto");
    expect(normalizeTeamLanguage("de")).toBe("de");
  });

  it("states the answer language", () => {
    expect(teamLanguageInstruction("de")).toMatch(/Deutsch/);
    expect(teamLanguageInstruction("en")).toMatch(/English/);
  });
});
