import { createConversation, getFolder } from "../db";
import { createAttachedChat } from "../db/workspaceDb";
import {
  applyContainerSettings,
  applyContainerSystemPrompt,
} from "../utils/containerSettings";

export type NewChatTarget = {
  id: string;
  /** True when the chat was linked to a workspace while it was created. */
  attached: boolean;
};

/**
 * Creates the chat "New chat" starts in.
 *
 * A selected workspace wins: the chat is linked to it in the same step, the way
 * the workspace row's "+" does it, so it does not land under "Unsorted chats"
 * as an unassigned chat. Without a workspace the call keeps the old behaviour.
 */
export async function createNewChatConversation(
  workspaceId: string | null,
  conversation: Parameters<typeof createConversation>[0],
): Promise<NewChatTarget> {
  if (!workspaceId) {
    const folder = conversation.folderId
      ? await getFolder(conversation.folderId)
      : null;
    const containers = { folder: folder ?? null };
    const settings = applyContainerSettings(conversation.settings, containers);
    const messages = applyContainerSystemPrompt(conversation.messages, containers);
    const next =
      settings === conversation.settings && messages === conversation.messages
        ? conversation
        : { ...conversation, settings, messages };
    return {
      id: await createConversation(next),
      attached: false,
    };
  }
  return {
    id: await createAttachedChat(workspaceId, conversation),
    attached: true,
  };
}
