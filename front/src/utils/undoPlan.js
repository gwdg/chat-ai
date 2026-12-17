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
  const hasDraft = last?.role === "user";
  const emptyDraft = isEmptyUserDraft(last);
  const end = hasDraft ? list.length - 2 : list.length - 1;
  if (end < 0 || !isTeamMessage(list[end])) return null;

  // Exactly one reply per click, not the whole round.
  const kept = list.slice(0, end);
  const before = kept[kept.length - 1];
  if (hasDraft) {
    // Keep a draft the user is editing; an empty draft goes away only when it
    // should reveal the directly mentioned user prompt underneath.
    if (!emptyDraft) return [...kept, last];
    if (before?.role === "user" && extractMessageText(before).trim()) {
      return kept;
    }
    return [...kept, last];
  }
  if (before?.role === "user" && extractMessageText(before).trim()) {
    return kept;
  }
  return [...kept, { role: "user", content: [{ type: "text", text: "" }] }];
}


/**
 * Normal undo for an LLM (or agent) reply: remove the reply and the trailing
 * empty draft if present, leaving the preceding user message as the last entry
 * so the composer shows it again for a redo. Handles both a message list with a
 * trailing empty draft and legacy/partial lists that end directly on the reply.
 * Returns null when there is nothing to undo.
 */
export function planUndo(messages) {
  const list = Array.isArray(messages) ? messages : [];
  const teamPlan = planTeamUndo(list);
  if (teamPlan) return teamPlan;
  if (!list.length) return null;
  const last = list[list.length - 1];
  const hasDraft = isEmptyUserDraft(last);
  const replyIndex = hasDraft ? list.length - 2 : list.length - 1;
  if (replyIndex < 1) return null;
  const reply = list[replyIndex];
  if (!reply || reply.role !== "assistant") return null;
  const before = list.slice(0, replyIndex);
  if (list[replyIndex - 1]?.role !== "user") return null;
  const next = [...before];
  const draft = hasDraft ? last : null;
  const previous = next[next.length - 1];
  if (
    draft &&
    previous?.role === "user" &&
    Array.isArray(draft.content) &&
    draft.content.length > 1
  ) {
    next[next.length - 1] = {
      ...previous,
      content: [
        ...(Array.isArray(previous.content) ? previous.content : []),
        ...draft.content.slice(1),
      ],
    };
  }
  return next;
}

/** Whether the Undo button has anything to remove in this message list. */
export function canUndo(messages) {
  return Boolean(planUndo(messages));
}
