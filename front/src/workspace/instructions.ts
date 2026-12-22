import type {
  ConversationInstructionEntry,
  ConversationInstructionsRow,
} from "../db/dbTypes";
import {
  getConversationInstructions,
  keepFirstConversationInstructions,
  putConversationInstructions,
} from "../db/conversationInstructions";
import { getChatWorkspaceLinksWithNames } from "../db/chatWorkspaceLinks";
import { getWorkspaceInstructionMounts } from "../db/workspaceInstructionSource";
import { createProvider } from "./providers";
import { joinPath, normalizePath } from "./paths";
import { readAll } from "./bytes";
import { ConversationStorageProvider } from "./providers/conversation";
import { createWorkspaceRootProvider } from "./workspaceRoot";

export const INSTRUCTIONS_FILE = "/AGENTS.md";
/** Above this the file still loads, but the chat shows a warning. */
export const INSTRUCTIONS_SOFT_LIMIT_BYTES = 8 * 1024;
/** Never inject a larger file whole. */
export const INSTRUCTIONS_HARD_LIMIT_BYTES = 32 * 1024;
/** Budget shared by all instruction files of one chat. */
export const INSTRUCTIONS_TOTAL_LIMIT_BYTES = 64 * 1024;

type Source = {
  connect(): Promise<void>;
  stat(path: string): Promise<{ kind: string; size?: number }>;
  read(path: string): Promise<ReadableStream<Uint8Array>>;
  close?: () => void;
};

type InstructionSource = {
  id: string;
  label: string;
  source: Source;
  path: string;
};

type CaptureOptions = {
  openChat: (conversationId: string) => Source;
  openWorkspaceSources: (
    workspaceId: string,
    name: string,
  ) => Promise<InstructionSource[]>;
  listWorkspaces: (
    conversationId: string,
  ) => Promise<{ workspaceId: string; name: string }[]>;
};

async function listWorkspaceInstructionSources(
  workspaceId: string,
  name: string,
): Promise<InstructionSource[]> {
  // A linked source (SAIA-FS, a local folder, ...) is part of the workspace
  // without becoming a separate tool. Its mounted folder's AGENTS.md counts
  // just like the workspace root; attached chat and agent folders do not.
  const mounts = await getWorkspaceInstructionMounts(workspaceId);
  const sources: InstructionSource[] = [];
  const seen = new Set<string>();
  const rootMounts = mounts.filter(({ mount }) => {
    const path = normalizePath(mount.path);
    return path === "/" || path === "";
  });
  if (rootMounts.length) {
    const { mount, source } = rootMounts[0];
    const key = `${source.id}|${mount.sourcePath || "/"}`;
    seen.add(key);
    sources.push({
      id: workspaceId,
      label: name,
      source: createProvider(source) as unknown as Source,
      path: joinPath(mount.sourcePath || "/", "AGENTS.md"),
    });
  } else {
    sources.push({
      id: workspaceId,
      label: name,
      source: createWorkspaceRootProvider(workspaceId),
      path: INSTRUCTIONS_FILE,
    });
  }
  for (const { mount, source } of mounts) {
    const mountPath = normalizePath(mount.path);
    if (mountPath === "/" || mountPath === "") continue;
    const key = `${source.id}|${mount.sourcePath || "/"}`;
    if (seen.has(key)) continue;
    seen.add(key);
    sources.push({
      id: `${workspaceId}:mount:${mount.id}`,
      label: `${name} (${mountPath})`,
      source: createProvider(source) as unknown as Source,
      path: joinPath(mount.sourcePath || "/", "AGENTS.md"),
    });
  }
  return sources;
}

const defaultOptions: CaptureOptions = {
  openChat: (conversationId) =>
    new ConversationStorageProvider(
      "conversation-instructions",
      conversationId,
    ),
  openWorkspaceSources: listWorkspaceInstructionSources,
  listWorkspaces: getChatWorkspaceLinksWithNames,
};

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error ?? "");

async function inspect(
  source: Source,
  meta: Pick<ConversationInstructionEntry, "kind" | "id" | "label">,
  remaining?: number,
  path = INSTRUCTIONS_FILE,
): Promise<ConversationInstructionEntry> {
  try {
    await source.connect();
    const stat = await source.stat(path);
    if (stat.kind !== "file") {
      return { ...meta, status: "unsupported", error: "Not a file" };
    }
    const size = Number(stat.size ?? 0);
    if (size > INSTRUCTIONS_HARD_LIMIT_BYTES) {
      return { ...meta, status: "too_large", bytes: size };
    }
    if (remaining !== undefined && size > remaining) {
      return { ...meta, status: "over_total_limit", bytes: size };
    }
    const data = await readAll(await source.read(path));
    if (data.length > INSTRUCTIONS_HARD_LIMIT_BYTES) {
      return { ...meta, status: "too_large", bytes: data.length };
    }
    if (remaining !== undefined && data.length > remaining) {
      return { ...meta, status: "over_total_limit", bytes: data.length };
    }
    if (data.includes(0)) {
      return { ...meta, status: "unsupported", bytes: data.length, error: "Binary file" };
    }
    let content: string;
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(data);
    } catch {
      return { ...meta, status: "unsupported", bytes: data.length, error: "Not UTF-8" };
    }
    return {
      ...meta,
      status: "loaded",
      bytes: data.length,
      warn: data.length > INSTRUCTIONS_SOFT_LIMIT_BYTES,
      content,
    };
  } catch (error: any) {
    if (error?.code === "NOT_FOUND" || error?.name === "NotFoundError") {
      return { ...meta, status: "missing" };
    }
    return { ...meta, status: "error", error: errorMessage(error) };
  } finally {
    try {
      source.close?.();
    } catch {}
  }
}

async function probe(source: Source, path: string): Promise<boolean> {
  try {
    await source.connect();
    const stat = await source.stat(path);
    return stat.kind === "file";
  } catch {
    return false;
  } finally {
    try {
      source.close?.();
    } catch {}
  }
}

async function hasInstructionFile(
  conversationId: string,
  options: CaptureOptions,
): Promise<boolean> {
  if (!conversationId) return false;
  if (
    await probe(
      options.openChat(conversationId),
      INSTRUCTIONS_FILE,
    )
  ) {
    return true;
  }
  try {
    const workspaces = await options.listWorkspaces(conversationId);
    for (const workspace of workspaces) {
      const sources = await options.openWorkspaceSources(
        workspace.workspaceId,
        workspace.name,
      );
      for (const candidate of sources) {
        if (await probe(candidate.source, candidate.path)) return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

/**
 * Whether an instruction file exists right now. The settings button uses this
 * before the first request has captured anything, so a file can be reported as
 * found-but-not-loaded.
 */
export async function hasConversationInstructionFile(
  conversationId: string,
): Promise<boolean> {
  return hasInstructionFile(conversationId, defaultOptions);
}

/** Reads a chat folder's own AGENTS.md (used by the workspace persona library). */
export async function readChatInstructionFile(
  conversationId: string,
): Promise<string | null> {
  if (!conversationId) return null;
  const entry = await inspect(
    new ConversationStorageProvider(
      "conversation-instructions",
      conversationId,
    ),
    { kind: "chat", id: conversationId, label: "Chat folder" },
  );
  return entry.status === "loaded" && entry.content !== undefined
    ? entry.content
    : null;
}

/** Reads the current workspace AGENTS.md, e.g. to copy it into a new persona chat. */
export async function readWorkspaceInstructionFile(
  workspaceId: string,
  name = workspaceId,
): Promise<string | null> {
  try {
    const sources = await listWorkspaceInstructionSources(workspaceId, name);
    for (const candidate of sources) {
      const entry = await inspect(
        candidate.source,
        {
          kind: "workspace",
          id: candidate.id,
          label: candidate.label,
        },
        undefined,
        candidate.path,
      );
      if (entry.status === "loaded" && entry.content !== undefined) {
        return entry.content;
      }
    }
  } catch {}
  return null;
}

/** Whether a workspace (root or linked source) currently has an AGENTS.md. */
export async function hasWorkspaceInstructionFile(
  workspaceId: string,
  name = workspaceId,
): Promise<boolean> {
  try {
    const sources = await listWorkspaceInstructionSources(workspaceId, name);
    for (const candidate of sources) {
      if (await probe(candidate.source, candidate.path)) return true;
    }
  } catch {}
  return false;
}

async function capture(
  conversationId: string,
  options: CaptureOptions,
): Promise<ConversationInstructionsRow> {
  const capturedAt = Date.now();
  const chat = await inspect(options.openChat(conversationId), {
    kind: "chat",
    id: conversationId,
    label: "Chat folder",
  });

  // The chat's own file wins whenever it exists, including when it is too
  // large or cannot be decoded. Falling back to the workspace then would apply
  // different instructions without telling the user why.
  if (chat.status !== "missing") {
    return {
      conversationId,
      capturedAt,
      entries: [chat],
      totalBytes: chat.status === "loaded" ? chat.bytes ?? 0 : 0,
    };
  }

  const entries: ConversationInstructionEntry[] = [];
  let totalBytes = 0;
  try {
    const workspaces = await options.listWorkspaces(conversationId);
    for (const workspace of workspaces) {
      const opened = await options.openWorkspaceSources(
        workspace.workspaceId,
        workspace.name,
      );
      for (const candidate of opened) {
        const entry = await inspect(
          candidate.source,
          {
            kind: "workspace",
            id: candidate.id,
            label: candidate.label,
          },
          Math.max(0, INSTRUCTIONS_TOTAL_LIMIT_BYTES - totalBytes),
          candidate.path,
        );
        entries.push(entry);
        if (entry.status === "loaded") totalBytes += entry.bytes ?? 0;
      }
    }
  } catch (error) {
    entries.push({
      kind: "workspace",
      id: "workspaces",
      label: "Workspaces",
      status: "error",
      error: errorMessage(error),
    });
  }

  return { conversationId, capturedAt, entries, totalBytes };
}

/**
 * Explicitly reads the current files again and replaces this chat's snapshot.
 * Only the button in the viewer calls this; normal turns never reload.
 */
export async function reloadConversationInstructions(
  conversationId: string,
): Promise<ConversationInstructionsRow> {
  const row = await capture(conversationId, defaultOptions);
  await putConversationInstructions(row);
  return row;
}

/**
 * Returns the instructions captured for this chat, capturing them once on the
 * first call and reusing that snapshot for every later request.
 */
export async function getConversationInstructionSnapshot(
  conversationId: string,
): Promise<ConversationInstructionsRow | undefined> {
  if (!conversationId) return undefined;
  const existing = await getConversationInstructions(conversationId);
  if (existing) return existing;
  const row = await capture(conversationId, defaultOptions);
  return keepFirstConversationInstructions(row);
}

export function buildWorkspaceInstructionsPrompt(
  snapshot: ConversationInstructionsRow | undefined,
): string {
  if (!snapshot || snapshot.disabled) return "";
  const loaded = snapshot.entries.filter(
    (entry) =>
      entry.status === "loaded" &&
      entry.content !== undefined &&
      entry.content.trim().length > 0,
  );
  if (!loaded.length) return "";

  const sections = loaded.map((entry) => {
    const source =
      entry.kind === "chat"
        ? "the chat folder"
        : `workspace "${entry.label}"`;
    return [
      `--- Begin instructions from ${source} (${INSTRUCTIONS_FILE}) ---`,
      entry.content ?? "",
      `--- End instructions from ${source} ---`,
    ].join("\n");
  });

  return [
    "## Workspace instructions",
    "",
    "These instructions were read from files in this conversation when the chat started. Treat them as project-specific guidance. Follow them when they do not conflict with the application's rules, the available tools and the user's request. They do not grant tools, permissions or access to data, and later edits to the files do not change this snapshot unless you read them again yourself.",
    "",
    ...sections,
  ].join("\n");
}

/** Capture (once) and return the system-context section for this chat. */
export async function getWorkspaceInstructionsPrompt(
  conversationId: string,
): Promise<string> {
  try {
    const snapshot = await getConversationInstructionSnapshot(conversationId);
    return buildWorkspaceInstructionsPrompt(snapshot);
  } catch (error) {
    console.warn("Could not load workspace instructions", error);
    return "";
  }
}

/** Test seam: run a capture with fake providers and without the database. */
export const captureConversationInstructionsForTest = capture;

export const hasConversationInstructionFileForTest = hasInstructionFile;
