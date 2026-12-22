import { db } from "./index";

/** Workspaces attached to a chat, in attachment order, for `.skills` discovery. */
export async function getChatWorkspacesForSkills(conversationId: string) {
  const links = await db.workspace_chats
    .where("conversationId")
    .equals(conversationId)
    .toArray();
  links.sort(
    (a, b) =>
      a.createdAt - b.createdAt ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  const rows: { id: string; name: string }[] = [];
  for (const link of links) {
    const workspace = await db.workspaces.get(link.workspaceId);
    if (!workspace) continue;
    rows.push({ id: workspace.id, name: workspace.name || workspace.id });
  }
  return rows;
}

export async function getWorkspaceNameForSkills(workspaceId: string) {
  const workspace = await db.workspaces.get(workspaceId);
  return workspace?.name || workspaceId;
}
