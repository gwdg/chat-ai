import { db } from "./index";
import { useLiveQuery } from "dexie-react-hooks";
import type { ConversationInstructionsRow } from "./dbTypes";

export async function getConversationInstructions(conversationId: string) {
  if (!conversationId) return undefined;
  return db.conversation_instructions.get(conversationId);
}

/**
 * Stores the first capture for a chat and returns the stored row. A second tab
 * that captured at the same time gets the winner instead of replacing it, so
 * every request in both tabs uses the same instructions.
 */
export async function keepFirstConversationInstructions(
  row: ConversationInstructionsRow,
): Promise<ConversationInstructionsRow> {
  return db.transaction("rw", db.conversation_instructions, async () => {
    const existing = await db.conversation_instructions.get(row.conversationId);
    if (existing) return existing;
    await db.conversation_instructions.put(row);
    return row;
  });
}

/** Used when a synced conversation arrives with the snapshot it was captured with. */
export async function putConversationInstructions(
  row: ConversationInstructionsRow,
): Promise<void> {
  await db.conversation_instructions.put(row);
}

export async function setConversationInstructionsDisabled(
  conversationId: string,
  disabled: boolean,
): Promise<void> {
  const row = await db.conversation_instructions.get(conversationId);
  if (!row) return;
  await db.conversation_instructions.put({ ...row, disabled });
}

export async function deleteConversationInstructions(conversationId: string) {
  await db.conversation_instructions.delete(conversationId);
}

export function useConversationInstructions(conversationId?: string) {
  return useLiveQuery(
    () =>
      conversationId
        ? db.conversation_instructions.get(conversationId)
        : undefined,
    [conversationId],
  );
}
