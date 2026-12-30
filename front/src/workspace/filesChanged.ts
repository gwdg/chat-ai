import { normalizePath } from "./paths";

// A workspace file changed under the tree's feet — the agent wrote, created or removed one.
// The tree listens for this and re-lists, so the sidebar follows the model without a manual
// refresh and without a poll. The path and kind let it mark the row that changed.
export const WORKSPACE_FILES_CHANGED_EVENT = "chatai:workspace-files-changed";

export type WorkspaceFileChangeKind = "create" | "modify" | "remove";

export type WorkspaceFileChange = {
  workspaceId: string;
  /** Workspace-space path, e.g. "/Docs/report.md". */
  path?: string;
  kind?: WorkspaceFileChangeKind;
};

/**
 * A change at a folder also affects every file below it, and a root change
 * affects everything. An event without a path is a general re-list of the
 * workspace, so it counts for every path too.
 */
export function changeAffectsPath(
  changedPath: string | undefined,
  watchedPath: string | undefined,
): boolean {
  if (!changedPath || !watchedPath) return true;
  const changed = normalizePath(changedPath);
  const watched = normalizePath(watchedPath);
  return (
    changed === "/" ||
    changed === watched ||
    watched.startsWith(`${changed}/`)
  );
}

// A preview pane can be unmounted while another tab is showing and mounted
// again later. Remember the last changes per workspace so a remount can tell
// whether its snapshot is stale without re-reading an unchanged file.
let sequence = 0;
const recentChanges = new Map<string, { seq: number; path?: string }[]>();
const MAX_RECENT_CHANGES = 200;

export function workspaceFileChangeVersion(
  workspaceId: string | undefined,
  path: string | undefined,
): number {
  if (!workspaceId) return 0;
  const entries = recentChanges.get(workspaceId) ?? [];
  let latest = 0;
  for (const entry of entries) {
    if (changeAffectsPath(entry.path, path) && entry.seq > latest) {
      latest = entry.seq;
    }
  }
  return latest;
}

export function notifyWorkspaceFilesChanged(
  workspaceId?: string,
  change: { path?: string; kind?: WorkspaceFileChangeKind } = {},
) {
  if (typeof window === "undefined" || !workspaceId) return;
  sequence += 1;
  const entries = recentChanges.get(workspaceId) ?? [];
  entries.push({ seq: sequence, path: change.path });
  if (entries.length > MAX_RECENT_CHANGES) {
    entries.splice(0, entries.length - MAX_RECENT_CHANGES);
  }
  recentChanges.set(workspaceId, entries);
  window.dispatchEvent(
    new CustomEvent(WORKSPACE_FILES_CHANGED_EVENT, {
      detail: { workspaceId, ...change },
    }),
  );
}
