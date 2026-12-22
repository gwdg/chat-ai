import { db } from "./index";
import { normalizePath } from "../workspace/paths";

const DERIVED_SOURCE_KINDS = new Set(["chat", "agent"]);

/**
 * Mounted sources the user linked into a workspace. The instruction file is
 * read from the mounted folder's root, so a project mounted at /project is
 * covered without scanning its whole tree. Sources the app derives itself
 * (attached chat folders and agent files) are not instruction sources.
 */
export async function getWorkspaceInstructionMounts(workspaceId: string) {
  const mounts = await db.workspace_mounts
    .where("workspaceId")
    .equals(workspaceId)
    .toArray();
  mounts.sort(
    (a, b) =>
      normalizePath(a.path).localeCompare(normalizePath(b.path)) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  const rows: {
    mount: (typeof mounts)[number];
    source: NonNullable<Awaited<ReturnType<typeof db.workspace_sources.get>>>;
  }[] = [];
  for (const mount of mounts) {
    const source = await db.workspace_sources.get(mount.sourceId);
    if (!source || DERIVED_SOURCE_KINDS.has(source.kind)) continue;
    rows.push({ mount, source });
  }
  return rows;
}
