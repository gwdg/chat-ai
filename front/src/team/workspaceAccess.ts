import { db } from "../db";
import { getWorkspace } from "../agent/workspace";
import { createProvider } from "../workspace/providers";
import { createWorkspaceRootProvider } from "../workspace/workspaceRoot";
import { WorkspaceAgentVfs } from "../workspace/agentVfs";

export type TeamWorkspace = {
  workspaceId: string;
  vfs: WorkspaceAgentVfs;
  close: () => void;
};

/**
 * The read/write view a team member sees: the workspace root with its mounts, plus
 * the chat's own storage under `/uploads` (the same layering the browser agent uses).
 *
 * The team is read-only by policy, but the VFS is the same object so a file the
 * member reads is the file the user and the agent see.
 */
/**
 * The chat's own storage is only reached through `/uploads`. The workspace page has
 * no conversation, so the team panel there gets an empty stub instead of a path
 * derived from `undefined`.
 */
const emptyVfs = {
  async readFile(): Promise<Uint8Array> {
    throw new Error("Not found");
  },
  async writeFile(): Promise<void> {},
  async mkdir(): Promise<void> {},
  async readdir(): Promise<{ name: string; dir: boolean }[]> {
    return [];
  },
  async stat(): Promise<null> {
    return null;
  },
  async remove(): Promise<void> {},
};

export async function openTeamWorkspace(
  workspaceId: string,
  conversationId?: string,
): Promise<TeamWorkspace> {
  const root = createWorkspaceRootProvider(workspaceId);
  await root.connect().catch(() => {});

  const mounts: { mount: any; provider: any }[] = [];
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    try {
      root.close?.();
    } catch {}
    for (const { provider } of mounts) {
      try {
        provider.close?.();
      } catch {}
    }
  };

  try {
    const [sources, mountRows] = await Promise.all([
      db.workspace_sources.where("workspaceId").equals(workspaceId).toArray(),
      db.workspace_mounts.where("workspaceId").equals(workspaceId).toArray(),
    ]);
    for (const mount of mountRows) {
      const source = sources.find((candidate) => candidate.id === mount.sourceId);
      if (!source) continue;
      const provider = createProvider(source);
      try {
        await provider.connect();
        mounts.push({ mount, provider });
      } catch {
        provider.close?.();
      }
    }
  } catch (error) {
    close();
    throw error;
  }

  const conversation = conversationId
    ? await getWorkspace(conversationId)
    : emptyVfs;
  return {
    workspaceId,
    vfs: new WorkspaceAgentVfs(conversation as any, workspaceId, root, mounts),
    close,
  };
}

const INDEX_SKIP = new Set([
  ".git",
  "node_modules",
  ".DS_Store",
  "__pycache__",
  ".venv",
  "dist",
]);

/**
 * A compact tree for the prompt and for the suggestion call: paths only, bounded in
 * breadth and depth so a large workspace cannot flood the context.
 */
export async function listWorkspaceIndex(
  vfs: { readdir: (path: string) => Promise<{ name: string; dir: boolean }[]> },
  { maxEntries = 200, maxDepth = 3 } = {},
): Promise<string[]> {
  const out: string[] = [];
  const walk = async (path: string, depth: number) => {
    if (out.length >= maxEntries || depth > maxDepth) return;
    let entries: { name: string; dir: boolean }[] = [];
    try {
      entries = await vfs.readdir(path);
    } catch {
      return;
    }
    for (const entry of entries) {
      if (out.length >= maxEntries) return;
      if (INDEX_SKIP.has(entry.name)) continue;
      const child = path === "/" ? `/${entry.name}` : `${path}/${entry.name}`;
      out.push(entry.dir ? `${child}/` : child);
      if (entry.dir) await walk(child, depth + 1);
    }
  };
  await walk("/", 0);
  return out;
}

const MAX_READ_BYTES = 60 * 1024;

/** Reads a text file, refusing binaries and capping the size the model may see. */
export async function readWorkspaceText(
  vfs: { readFile: (path: string) => Promise<Uint8Array> },
  path: string,
): Promise<string> {
  const bytes = await vfs.readFile(path);
  const slice = bytes.length > MAX_READ_BYTES ? bytes.slice(0, MAX_READ_BYTES) : bytes;
  const text = new TextDecoder("utf-8", { fatal: false }).decode(slice);
  // A NUL byte in the first block is the cheapest binary signal we have.
  if (text.slice(0, 1024).includes("\u0000")) {
    throw new Error("This file is binary; only text files can be read.");
  }
  return text;
}
