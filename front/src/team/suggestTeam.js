import { chatCompletions } from "../apis/chatCompletions";
import { extractMessageText } from "../utils/conversationSummary";
import { parseTeamSuggestions } from "./prompt";

const MAX_SUGGEST_MESSAGES = 12;
const MAX_SUGGEST_CHARS = 12_000;
const MAX_INDEX_LINES = 150;

/**
 * Asks the proposal model for team members that fit this workspace and this chat.
 *
 * The model sees the chat digest and a bounded file index — never file contents —
 * and must answer with complete AGENTS.md drafts, so accepting a suggestion writes
 * a file the user can edit.
 */
export async function suggestTeam({
  messages,
  title,
  fileIndex = [],
  model,
  timeout = 120_000,
  existingNames = [],
}) {
  const digest = [];
  let used = 0;
  for (let index = (messages || []).length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role !== "user" && message?.role !== "assistant") continue;
    const text = extractMessageText(message).trim();
    if (!text) continue;
    if (digest.length >= MAX_SUGGEST_MESSAGES || used + text.length > MAX_SUGGEST_CHARS) break;
    digest.unshift(`${message.role}: ${text.slice(0, 1500)}`);
    used += text.length;
  }

  const system = `You design a small AI team for one workspace of Chat AI.
Answer with a single JSON object and nothing else:
{"candidates":[{"name":"...","why":"...","prompt":"..."}]}
Rules:
- At most 3 candidates. Quality over quantity; one good member beats three generic ones.
- Base each candidate on the transcript and the file tree you are given. Name the evidence in "why".
- "prompt" is a complete AGENTS.md in Markdown: a "# Name" heading, what the member produces as a
  concrete output shape, and 3-6 rules. Do not describe tool mechanics; the app provides the tools.
- Do not repeat an existing member. Do not propose a member that only restates the user.
- Write the file in English. The member answers in the user's language at runtime.`;

  const user = [
    title ? `Chat title: ${title}` : "Chat title: (untitled)",
    existingNames.length ? `Existing members: ${existingNames.join(", ")}` : "Existing members: none",
    "",
    "Workspace file index (paths only):",
    fileIndex.slice(0, MAX_INDEX_LINES).join("\n") || "(empty workspace)",
    "",
    "Transcript (oldest first):",
    digest.join("\n\n") || "(no messages yet)",
  ].join("\n");

  let accumulated = "";
  for await (const chunk of chatCompletions(
    {
      settings: { model, temperature: 0.4, top_p: 0.9 },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    },
    timeout,
    true,
  )) {
    const delta = chunk?.choices?.[0]?.delta;
    if (typeof delta?.content === "string") accumulated += delta.content;
  }

  return parseTeamSuggestions(accumulated, 3);
}
