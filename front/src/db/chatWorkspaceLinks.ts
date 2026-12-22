import { db } from "./index";

export async function getChatWorkspaceLinksWithNames(
  conversationId: string,
): Promise<{ workspaceId: string; name: string }[]> {
  if (!conversationId) return [];
  const links = await db.workspace_chats
    .where("conversationId")
    .equals(conversationId)
    .toArray();
  links.sort(
    (a, b) =>
      a.createdAt - b.createdAt ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  const rows: { workspaceId: string; name: string }[] = [];
  for (const link of links) {
    const workspace = await db.workspaces.get(link.workspaceId);
    if (!workspace) continue;
    rows.push({ workspaceId: workspace.id, name: workspace.name || workspace.id });
  }
  return rows;
}
