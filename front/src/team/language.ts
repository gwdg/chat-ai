/** The languages the AI team can answer in. `"auto"` follows the interface. */
export type TeamLanguage = "auto" | "en" | "de";

export const TEAM_LANGUAGES: TeamLanguage[] = ["auto", "en", "de"];

export const normalizeTeamLanguage = (value: unknown): TeamLanguage =>
  value === "en" || value === "de" || value === "auto" ? value : "auto";

/** `"auto"` means the interface language; anything else is pinned. */
export function resolveTeamLanguage(
  stored: unknown,
  interfaceLanguage: string | undefined,
): "en" | "de" {
  const value = normalizeTeamLanguage(stored);
  if (value === "en" || value === "de") return value;
  return String(interfaceLanguage ?? "")
    .toLowerCase()
    .startsWith("de")
    ? "de"
    : "en";
}

/**
 * The one line every member (and the chair) gets about the answer language. The
 * AGENTS.md files may be written in either language; this decides what the user
 * reads.
 */
export function teamLanguageInstruction(language: "en" | "de"): string {
  return language === "de"
    ? "Antworte auf Deutsch, unabhängig von der Sprache der Dateien und der Anweisungen."
    : "Answer in English, regardless of the language of the files and instructions.";
}
