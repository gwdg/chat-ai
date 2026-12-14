/**
 * What was appended to the system prompt in the last request of a chat, block by
 * block with the feature that added each one. The inspector is read-only: the trace
 * is written by the send paths (`runAgent`, `sendMessage`), never by the dialog.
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
