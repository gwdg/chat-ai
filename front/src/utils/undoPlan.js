import { extractMessageText } from "./conversationSummary";

export const isTeamMessage = (message) =>
  Boolean(message?.meta?.team || message?.meta?.teamParticipant);

export const isEmptyUserDraft = (message) =>
  message?.role === "user" &&
  !extractMessageText(message).trim() &&
  !message.loading;

/**
 * Undo when the newest content is a team reply.
 *
 * - After the chat model's answer, only the team reply goes; the answer stays and
 *   an empty prompt remains.
 * - Directly after the user's message (a @mention round), the team reply and the
 *   empty prompt go, so the user's message becomes the last one again — the
 *   composer shows it, exactly like undoing a normal exchange.
 *
 * Returns null when the newest content is not a team reply, so the caller keeps
 * its normal undo.
 */
export function planTeamUndo(messages) {
  const list = Array.isArray(messages) ? messages : [];
  const last = list[list.length - 1];
  const hasDraft = isEmptyUserDraft(last);
  const end = hasDraft ? list.length - 2 : list.length - 1;
  if (end < 0 || !isTeamMessage(list[end])) return null;

  let start = end;
  while (start >= 0 && isTeamMessage(list[start])) start -= 1;
  const kept = list.slice(0, start + 1);
  const before = kept[kept.length - 1];
  if (before?.role === "user" && extractMessageText(before).trim()) {
    return kept;
  }
  return [...kept, { role: "user", content: [{ type: "text", text: "" }] }];
}
