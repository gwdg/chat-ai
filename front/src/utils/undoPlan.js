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
 * One click removes exactly one team reply, the newest one.
 * - After the chat model's answer, only that reply goes; the answer stays and an
 *   empty prompt remains.
 * - When it was the last reply directly after the user's message (a @mention), the
 *   empty prompt goes too, so the user's message becomes the last one again — the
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

  // Exactly one reply per click, not the whole round.
  const kept = list.slice(0, end);
  const before = kept[kept.length - 1];
  if (before?.role === "user" && extractMessageText(before).trim()) {
    return kept;
  }
  return [...kept, { role: "user", content: [{ type: "text", text: "" }] }];
}
