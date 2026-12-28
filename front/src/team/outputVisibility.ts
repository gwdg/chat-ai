import {
  getConversationWorkspaceIds,
  listWorkspacesByIds,
} from "../db/workspaceDb";

export const isTeamMessage = (message: any): boolean =>
  Boolean(message?.meta?.team || message?.meta?.teamParticipant);

export type TeamOutputVisibility = {
  /** Whether this message should be put into the chat model's context. */
  visible: (message: any) => boolean;
  /** Whether any team message in the list is visible. */
  hasVisible: (messages: any[]) => boolean;
};

/**
 * Resolves the workspace's "share team output with the chat model" setting
 * (`teamShareOutput`, default on) for the messages of one chat. New team
 * messages carry their workspaceId; older ones fall back to the attached
 * workspaces, and a deleted workspace keeps the default-on reading.
 */
export async function loadTeamOutputVisibility(
  conversationId: string | undefined,
  messages: any[] = [],
): Promise<TeamOutputVisibility> {
  const linkedIds = conversationId
    ? await getConversationWorkspaceIds(conversationId).catch(() => [])
    : [];
  const messageWorkspaceIds = messages
    .map((message) => message?.meta?.teamParticipant?.workspaceId)
    .filter(Boolean);
  const ids = [...new Set([...linkedIds, ...messageWorkspaceIds])];
  const rows = ids.length
    ? await listWorkspacesByIds(ids).catch(() => [])
    : [];
  const enabled = new Map(
    rows.map((row) => [row.id, row.teamShareOutput !== false]),
  );

  const visible = (message: any) => {
    if (!isTeamMessage(message)) return true;
    const workspaceId = message?.meta?.teamParticipant?.workspaceId;
    if (workspaceId) {
      return enabled.get(workspaceId) !== false;
    }
    if (!linkedIds.length) return true;
    return linkedIds.some((id) => enabled.get(id) !== false);
  };

  return {
    visible,
    hasVisible: (list) =>
      (list || []).some(
        (message) => isTeamMessage(message) && visible(message),
      ),
  };
}
