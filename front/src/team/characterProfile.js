import { chatCompletions } from "../apis/chatCompletions";
import { participantRole } from "./starterTeam";
import { DEFAULT_TEAM_SAYING, profileSayingFor } from "./sayings";

export const MAX_CHARACTER_NAME = 80;

/** Trims a typed famous-character name to a single safe line. */
export function cleanCharacterName(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_CHARACTER_NAME);
}

/** A stable draft id / slug for a typed name. */
export function characterSlug(name) {
  const slug = cleanCharacterName(name)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "character";
}

/**
 * The prompt that asks the proposal model to turn a famous name into a complete
 * teammate profile. The profile is the system prompt: it must say how the
 * character thinks, what they produce, what they notice and how they propose
 * replies, not just give a label.
 */
export function buildCharacterProfilePayload({ name, language = "en", model }) {
  const cleanName = cleanCharacterName(name);
  const german = String(language ?? "").toLowerCase().startsWith("de");
  const targetLanguage = german ? "German" : "English";
  const headings = german
    ? '"## Spezialität und Instinkte", "## Was du lieferst", "## Regeln", "## Stimme", "## Antwortvorschläge aus deiner Sicht"'
    : '"## Speciality and instincts", "## What you produce", "## Rules", "## Voice", "## Proposing replies from your seat"';
  const system = `You create one AI teammate profile for the Chat AI workspace team.
The user gives you the name of a famous person, historical figure or fictional character.
Answer with a single JSON object and nothing else:
{"name":"<display name>","role":"<short punchy description of the character, at most 90 characters>","prompt":"<complete system prompt>","saying":{"en":"<short opening>","de":"<short opening>"}}

Rules:
- The system prompt is the teammate's complete operating prompt, written in ${targetLanguage}.
- Format the prompt as Markdown starting with "# <display name>". Then a short paragraph beginning ${german ? '"Du bist <Anzeigename>, ..."' : '"You are <display name>, ..."'} that states the character's role, followed by sections using exactly these headings: ${headings}.
  - Speciality/instincts: what this figure notices, how they think, their method and standards.
  - What you produce: concrete output shape (numbered points or short bullets).
  - Rules: 3-6 crisp constraints that keep the answers useful and honest, including working from workspace files and never inventing facts.
  - Voice: manner, rhythm, favourite rhetorical moves, concrete example phrases in the prompt language, and what to avoid so the character is not a shallow cliché. The voice must be unmistakable in every response, list, tool note and suggested reply — not just in a decorative opening.
  - Proposing replies: questions the user could ask next that only this character's speciality would raise.
- Ground the profile in the figure's well-known public work, domain, methods, preoccupations and manner. If you do not recognise the name, still create a credible, clearly original specialist archetype under that name without inventing biographical claims.
- Make the character genuinely useful for a real workspace: their speciality must shape how they analyse, critique, teach, write or decide.
- The "role" line is a short, punchy description of the figure's character for the catalogue row (at most 90 characters); make it about personality and speciality, not a job ad.
- "saying" is a short in-character opening shown above reply suggestions, written in English and German.
- Do not describe app tool mechanics; the app provides the tools.`;
  const user = [
    `Character name: ${cleanName}`,
    `System prompt language: ${targetLanguage}`,
    "Create the profile now.",
  ].join("\n");
  return {
    settings: { model, temperature: 0.5, top_p: 0.9 },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };
}

function extractJsonCandidates(raw) {
  const value = String(raw ?? "").trim();
  const candidates = [value];
  const fence = value.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) candidates.push(fence[1].trim());
  const object = value.match(/\{[\s\S]*\}/);
  if (object) candidates.push(object[0]);
  return candidates;
}

function cleanSaying(value, fallbackName) {
  if (value && typeof value === "object") {
    const en = String(value.en ?? "").trim();
    const de = String(value.de ?? "").trim();
    if (en || de) return { en: en || de, de: de || en };
  }
  if (typeof value === "string" && value.trim()) {
    return { en: value.trim(), de: value.trim() };
  }
  return (
    profileSayingFor("", fallbackName) ?? { ...DEFAULT_TEAM_SAYING }
  );
}

/** Parses the generated profile, tolerating fences and stray prose. */
export function parseCharacterProfile(text, { name, language = "en" } = {}) {
  const fallbackName = cleanCharacterName(name);
  for (const candidate of extractJsonCandidates(text)) {
    try {
      const parsed = JSON.parse(candidate);
      const displayName =
        cleanCharacterName(parsed?.name) || fallbackName;
      if (!displayName) continue;
      let prompt = String(parsed?.prompt ?? parsed?.agents ?? "").trim();
      if (!prompt) continue;
      if (!new RegExp(`^#\\s+${displayName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "im").test(prompt)) {
        // Keep the heading canonical when the model wrapped it differently.
        const withoutHeading = prompt.replace(/^#\s+[^\n]+\n+/, "");
        prompt = `# ${displayName}\n\n${withoutHeading}`;
      }
      const roleText =
        String(parsed?.role ?? "").trim() || participantRole(prompt);
      if (!roleText) continue;
      const role =
        roleText.length > 90
          ? `${roleText.slice(0, 87).trimEnd()}…`
          : roleText;
      return {
        id: characterSlug(displayName),
        name: displayName,
        kind: "named",
        types: ["characters"],
        role,
        tags: ["famous", ...(Array.isArray(parsed?.tags) ? parsed.tags.map((tag) => String(tag).trim()).filter(Boolean) : [])],
        prompt,
        saying: cleanSaying(parsed?.saying, displayName),
        language: String(language ?? "en").toLowerCase().startsWith("de") ? "de" : "en",
      };
    } catch {
      // try the next shape
    }
  }
  return null;
}

/**
 * Generates a complete, already-saving-ready catalogue entry for a typed famous
 * character name through the deployment's chat model.
 */
export async function generateFamousCharacter({
  name,
  language = "en",
  model,
  timeout = 120_000,
}) {
  const cleanName = cleanCharacterName(name);
  if (!cleanName) throw new Error("A famous character needs a name");
  const payload = buildCharacterProfilePayload({
    name: cleanName,
    language,
    model,
  });
  let accumulated = "";
  for await (const chunk of chatCompletions(payload, timeout, true)) {
    const delta = chunk?.choices?.[0]?.delta;
    if (typeof delta?.content === "string") accumulated += delta.content;
  }
  const profile = parseCharacterProfile(accumulated, {
    name: cleanName,
    language,
  });
  if (!profile) {
    throw new Error("The character profile could not be generated");
  }
  return profile;
}
