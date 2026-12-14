import { extractMessageText } from "../utils/conversationSummary";
import { participantRole } from "./starterTeam";
import { teamLanguageInstruction } from "./language";

/** How many turns of the chat a member reads, and how much text in total. */
const MAX_HISTORY_MESSAGES = 40;
const MAX_HISTORY_CHARS = 48_000;
/** The chair sees a shorter digest; it only has to pick a speaker. */
const MAX_CHAIR_MESSAGES = 12;
const MAX_CHAIR_CHARS = 9_000;

export const MAX_TEAM_TURNS = 6;

/** The workspace's turn cap, clamped to what the loop can honour. */
export function clampTeamMaxTurns(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return MAX_TEAM_TURNS;
  return Math.min(MAX_TEAM_TURNS, Math.max(1, Math.round(number)));
}

/**
 * `@Name` / `@slug` in the user's message forces the first speaker. The mention
 * itself stays in the transcript; the member is expected to ignore the token.
 */
export function parseTeamMention(text, members = []) {
  const value = String(text || "");
  let best = null;
  for (const member of members) {
    for (const token of [member.name, member.slug]) {
      const trimmed = String(token || "").trim();
      if (!trimmed) continue;
      const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(`@${escaped}(?![\\p{L}\\p{N}_-])`, "iu");
      if (pattern.test(value) && (!best || trimmed.length > best.length)) {
        best = { member, length: trimmed.length };
      }
    }
  }
  return best?.member ?? null;
}

/** The tools a member may call: read-only access to the workspace. */
export const TEAM_TOOLS = [
  {
    type: "function",
    function: {
      name: "list_files",
      description:
        "List a folder of the workspace. Paths are absolute; '/' is the workspace root.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Folder path, for example '/' or '/data'.",
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "read_file",
      description:
        "Read a text file of the workspace. Only text files, and only the first part of a large file.",
      parameters: {
        type: "object",
        properties: {
          path: {
            type: "string",
            description: "Absolute file path, for example '/notes/plan.md'.",
          },
        },
        required: ["path"],
      },
    },
  },
];

export const PASS = "PASS";

/**
 * The stimulus the "React" button sends. It is never stored in the transcript and
 * never rendered: it is a user-role line appended to the request, so the team answers
 * the conversation as it stands instead of waiting for a new question.
 */
export const STIMULUS_MESSAGE =
  "The user has not written a new message. They ask the team to respond to the conversation as it stands: continue, correct, add what is missing, or say explicitly that nothing needs to be added.";

/** True when a member declined to add anything. */
export function isPassAnswer(text) {
  const value = String(text || "")
    .replace(/[`*_#]/g, "")
    .trim()
    .toUpperCase();
  return value === PASS || value === "PASS." || value === "PASS!" || value === "";
}

export function participantSummary(participant) {
  const role = participantRole(participant.prompt);
  return role ? `${participant.name} (${role})` : participant.name;
}

function teamLine(team) {
  return team.map(rosterEntry).join("\n");
}

/**
 * The history labels teammates' answers with `[Name]`, and a model sometimes
 * mirrors that label at the start of its own answer. The interface already prints
 * the speaker, so the label is stripped before the text is shown or stored.
 */
export function stripSpeakerPrefix(text, name) {
  const value = String(text ?? "");
  const escaped = String(name ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return value;
  return value.replace(
    new RegExp(
      `^\\s*(?:\\[${escaped}\\]|\\*\\*${escaped}:?\\*\\*|${escaped}:)\\s*`,
      "i",
    ),
    "",
  );
}

/**
 * The assistant's view of the room: the team that may answer after it. Without this
 * the chat model does not know the workspace has teammates, and it either speaks for
 * them or reacts to their answers as if a new person had joined.
 */
function rosterEntry(member) {
  // The raw role line, not participantSummary: that one already carries the name,
  // and quoting its "You are Master Yoda, …" made the assistant think it was him.
  const summary = participantRole(member.prompt)
    .replace(/^You are [^,]+,?\s*/i, "")
    .replace(/^Du bist [^,]+,?\s*/i, "");
  const sentence = summary.split(/(?<=[.!?])\s+/)[0] || summary;
  const clipped =
    sentence.length > 90 ? `${sentence.slice(0, 87).trimEnd()}…` : sentence;
  return `- ${member.name}${clipped ? ` — ${clipped}` : ""}`;
}

export function teamRosterLine(team = []) {
  if (!team.length) return "";
  return `The workspace's AI team — other participants, not you:\n${team
    .map(rosterEntry)
    .join(
      "\n",
    )}\nYou are the chat assistant. Never answer as them, never write their lines, and never adopt their name or voice. They may answer after you.`;
}

/**
 * The instructions shared by every member. They carry the room protocol, so a
 * member's AGENTS.md only states its role.
 */
export function buildRoomRules({
  participant,
  team,
  fileIndex = [],
  answered = [],
  language = "en",
}) {
  const others = team.filter((member) => member.slug !== participant.slug);
  const answeredNames = answered
    .map((name) => `- ${name} already answered in this round; do not repeat it.`)
    .join("\n");
  return `You are ${participant.name}, one member of an AI team that shares a single chat with a human user.

Other members in this room:
${others.length ? teamLine(others) : "(none — you are the only member)"}

How this room works:
- The user's messages are the goal. Answer to them, not to the other members.
- Another member may speak after you. Do not answer their greeting, and do not repeat what they said.
- If you have nothing new to add, answer exactly ${PASS} and nothing else. Silence is a valid answer.
- Every member sees the same chat. Prefix nothing; the interface shows your name.
- The user owns this workspace. You may read it with list_files and read_file. You cannot write, run commands or change anything.
- Cite a file as \`path\` when it carries the evidence. Never invent a path, a number or a source.
- Never begin with your own name, a [name] tag or a speaker label; the interface prints who speaks.
- ${teamLanguageInstruction(language)} Be concrete and short: at most 180 words unless the user asks for more.
${answeredNames ? `\nThis round so far:\n${answeredNames}\n` : ""}
${fileIndex?.length ? `Workspace index (paths only, bounded):\n${fileIndex.join("\n")}\n` : "The workspace is empty or could not be listed.\n"}`;
}

function historyFor(messages, { maxMessages, maxChars }) {
  const selected = [];
  let used = 0;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role !== "user" && message?.role !== "assistant") continue;
    const text = extractMessageText(message).trim();
    if (!text && !message?.loading) continue;
    if (!text) continue;
    const speaker = message?.meta?.teamParticipant?.name;
    const label = speaker ? `[${speaker}] ` : "";
    const body = `${label}${text}`;
    if (selected.length >= maxMessages || used + body.length > maxChars) break;
    selected.unshift({ role: message.role, content: body });
    used += body.length;
  }
  return selected;
}

/**
 * The chat-completions payload for one member's turn.
 *
 * The member reads the shared transcript with the teammates' names attached, so it
 * can tell an earlier answer apart from the user's instruction.
 */
export function buildParticipantPayload({
  participant,
  team,
  messages,
  answered = [],
  fileIndex = [],
  model,
  settings = {},
  language = "en",
  stimulus = false,
}) {
  const history = historyFor(messages, {
    maxMessages: MAX_HISTORY_MESSAGES,
    maxChars: MAX_HISTORY_CHARS,
  });
  if (stimulus) history.push({ role: "user", content: STIMULUS_MESSAGE });
  return {
    settings: {
      model,
      temperature: settings.temperature,
      top_p: settings.top_p,
      reasoning_effort: settings.reasoning_effort,
      function_tools: TEAM_TOOLS,
      tool_choice: "auto",
    },
    messages: [
      {
        role: "system",
        content: [
          participant.prompt.trim(),
          "",
          "---",
          "",
          buildRoomRules({ participant, team, fileIndex, answered, language }),
        ].join("\n"),
      },
      ...history,
    ],
  };
}

/**
 * The chair: an invisible call that decides who speaks next, or that the round is
 * over. It never produces user-visible text.
 */
export function buildChairPayload({
  team,
  messages,
  answered = [],
  model,
  stimulus = false,
  maxTurns = MAX_TEAM_TURNS,
}) {
  const history = historyFor(messages, {
    maxMessages: MAX_CHAIR_MESSAGES,
    maxChars: MAX_CHAIR_CHARS,
  });
  const slugs = team.map((member) => member.slug);
  return {
    settings: { model, temperature: 0, top_p: 0.2 },
    messages: [
      {
        role: "system",
        content: `You chair a small AI team that answers a user in one shared chat.
Pick who speaks next, or end the round. Answer with a single JSON object and nothing else:
{"next":"<slug>","reason":"<one short sentence>"}
Use "next":"user" when the user has to decide or act before the team can continue.
Use "next":"stop" when the question is answered, the round added nothing, or the team is repeating itself.

Members: ${slugs.join(", ")}.`,
      },
      {
        role: "user",
        content: [
          `Already answered in this round: ${answered.length ? answered.join(", ") : "nobody"}.`,
          `Maximum turns in a round: ${clampTeamMaxTurns(maxTurns)}.`,
          ...(stimulus
            ? [
                "The user did not write a new message: they asked the team to react to the state of the conversation. Someone should speak unless it is already answered.",
              ]
            : []),
          "",
          "Transcript:",
          ...history.map(
            (message) =>
              `${message.role === "user" ? "user" : "assistant"}: ${message.content.slice(0, 1200)}`,
          ),
          "",
          "Who speaks next?",
        ].join("\n"),
      },
    ],
  };
}

/** Reads the chair's JSON, tolerating a code fence or a stray sentence. */
export function parseChairDecision(text, slugs) {
  const raw = String(text || "");
  const candidates = [raw.trim()];
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) candidates.push(fence[1].trim());
  const object = raw.match(/\{[\s\S]*\}/);
  if (object) candidates.push(object[0]);
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      const next = String(parsed?.next ?? parsed?.speaker ?? "").trim();
      if (next === "stop" || next === "user") return { next };
      if (slugs.includes(next)) return { next, reason: parsed?.reason };
    } catch {
      // try the next shape
    }
  }
  return { next: "stop" };
}

/** Parses the suggestion call into at most `limit` usable candidates. */
export function parseTeamSuggestions(text, limit = 3) {
  const raw = String(text || "");
  const candidates = [raw.trim()];
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) candidates.push(fence[1].trim());
  const array = raw.match(/\[[\s\S]*\]/);
  if (array) candidates.push(array[0]);
  const object = raw.match(/\{[\s\S]*\}/);
  if (object) candidates.push(object[0]);

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.candidates)
          ? parsed.candidates
          : Array.isArray(parsed?.team)
            ? parsed.team
            : [];
      const cleaned = list
        .filter((item) => item && typeof item === "object")
        .map((item) => ({
          name: String(item.name ?? "").trim().slice(0, 80),
          why: String(item.why ?? item.reason ?? "").trim().slice(0, 300),
          prompt: String(item.prompt ?? item.agents ?? "").trim(),
        }))
        .filter((item) => item.name && item.prompt);
      if (cleaned.length) return cleaned.slice(0, limit);
    } catch {
      // try the next shape
    }
  }
  return [];
}
