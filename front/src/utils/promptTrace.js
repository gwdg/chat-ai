import { extractMessageText } from "./conversationSummary";

/**
 * What was appended to the system prompt in the last request of a chat, block by
 * block with the feature that added each one. The inspector is read-only: the trace
 * is written by the send paths (`runAgent`, `sendMessage`), never by the dialog.
 *
 * The trace is also attached to the user message that sent it (`meta.promptTrace`),
 * so hovering an old prompt shows what was appended back then. Export/import and the
 * sync archive leave it out: it is device-side diagnostics, not chat content.
 */
let trace = null;
const listeners = new Set();

export function recordPromptTrace(conversationId, blocks) {
  if (!conversationId) return;
  const seen = new Set();
  trace = {
    conversationId,
    blocks: (blocks || [])
      .filter((block) => {
        if (!block.text?.trim() || seen.has(block.id)) return false;
        seen.add(block.id);
        return true;
      })
      .map((block) => ({ ...block, text: block.text.trim() })),
    at: Date.now(),
  };
  for (const listener of listeners) listener();
}

export const getPromptTrace = () => trace;

export function subscribePromptTrace(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Copies a trace onto the newest user message that carries text. */
export function withPromptTrace(messages, promptTrace) {
  const next = [...(messages || [])];
  for (let index = next.length - 1; index >= 0; index -= 1) {
    const message = next[index];
    if (message?.role !== "user" || !extractMessageText(message).trim()) {
      continue;
    }
    next[index] = {
      ...message,
      meta: {
        ...(message.meta || {}),
        promptTrace: {
          at: promptTrace.at,
          blocks: promptTrace.blocks,
        },
      },
    };
    break;
  }
  return next;
}
