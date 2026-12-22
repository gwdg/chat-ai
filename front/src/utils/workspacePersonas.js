import { parsePersonaText, isPersonaMetadataFileName } from "./personaCatalog";
import { createWorkspaceRootProvider } from "../workspace/workspaceRoot";
import { createProvider } from "../workspace/providers";
import {
  getWorkspaceInstructionMounts,
  getWorkspaceChatsWithTitles,
} from "../db/workspaceInstructionSource";
import {
  hasWorkspaceInstructionFile,
  readChatInstructionFile,
} from "../workspace/instructions";
import { readAll } from "../workspace/bytes";
import { joinPath } from "../workspace/paths";

const PERSONA_FOLDER = "/personas";
const MAX_PERSONA_BYTES = 256 * 1024;
const MAX_DEPTH = 3;
const MAX_FILES = 200;

/** Removes existing `-AGENTS.md` endings so generated titles cannot stack. */
export function agentsTitleBase(value) {
  let text = String(value || "").trim();
  let previous;
  do {
    previous = text;
    text = text
      .replace(/(?:\s*[-–—:·]\s*|\s+)AGENTS\.md$/i, "")
      .trim();
  } while (text !== previous);
  return /^AGENTS\.md$/i.test(text) || !text ? "" : text;
}

export function agentsPersonaTitle(chatTitle, workspaceName) {
  const base =
    agentsTitleBase(chatTitle) ||
    agentsTitleBase(workspaceName) ||
    String(workspaceName || "").trim();
  return base ? `${base}-AGENTS.md` : "AGENTS.md";
}

const isDir = (entry) => entry.kind === "dir";
const isPersonaFile = (entry) =>
  entry.kind === "file" &&
  /\.json$/i.test(entry.name || "") &&
  !isPersonaMetadataFileName(entry.name);

async function listJsonFiles(provider, path, depth = 0, out = []) {
  if (depth > MAX_DEPTH || out.length >= MAX_FILES) return out;
  let cursor;
  do {
    const page = await provider.list(path, cursor);
    for (const entry of page.entries ?? []) {
      if (out.length >= MAX_FILES) break;
      if (isDir(entry)) {
        if ((entry.name || "").startsWith("_")) continue;
        await listJsonFiles(
          provider,
          joinPath(path, entry.name),
          depth + 1,
          out,
        );
      } else if (isPersonaFile(entry)) {
        out.push(entry);
      }
    }
    cursor = page.next;
  } while (cursor);
  return out;
}

async function readPersona(provider, entry) {
  if (Number(entry.size ?? 0) > MAX_PERSONA_BYTES) return null;
  const bytes = await readAll(await provider.read(entry.path));
  if (bytes.length > MAX_PERSONA_BYTES) return null;
  const parsed = parsePersonaText(
    new TextDecoder("utf-8", { fatal: true }).decode(bytes),
  );
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }
  // The persona schema always carries messages. This rejects ordinary JSON
  // documents that happen to sit in the workspace's personas folder.
  if (!Array.isArray(parsed.messages) || parsed.messages.length === 0) {
    return null;
  }
  return parsed;
}

/**
 * Personas stored in attached workspaces under `/personas`. The workspace is
 * read through its normal root provider, so no file is copied or uploaded.
 */
async function collectFromProvider(
  provider,
  folder,
  workspace,
  idPrefix,
  entries,
) {
  try {
    await provider.connect();
    const files = await listJsonFiles(provider, folder);
    for (const file of files) {
      try {
        const data = await readPersona(provider, file);
        if (!data) continue;
        const path = String(file.path || joinPath(folder, file.name));
        const title =
          String(data.title || "").trim() ||
          String(file.name || "").replace(/\.json$/i, "").replace(/[-_]+/g, " ");
        const id = `workspace:${workspace.id}:${idPrefix}:${path}`;
        entries.push({
          id,
          sha: id,
          name: file.name,
          path,
          title,
          description: String(
            data.subtitle || data.description || "",
          ).trim(),
          workspaceId: workspace.id,
          workspaceName: workspace.name || workspace.id,
          source: "workspace",
          data,
        });
      } catch {
        // One unreadable or invalid file must not hide the rest.
      }
    }
  } catch {
    // A source without a personas folder simply contributes none.
  } finally {
    try {
      provider.close?.();
    } catch {}
  }
}

export async function loadWorkspacePersonas(workspaces) {
  const groups = [];
  for (const workspace of workspaces ?? []) {
    if (!workspace?.id) continue;
    const entries = [];
    await collectFromProvider(
      createWorkspaceRootProvider(workspace.id),
      PERSONA_FOLDER,
      workspace,
      "root",
      entries,
    );
    // A workspace can keep its files in mounted sources (local folder,
    // SAIA-FS, ...); their personas folders count too, but unlinked account
    // drives do not.
    let mounts = [];
    try {
      mounts = await getWorkspaceInstructionMounts(workspace.id);
    } catch {}
    const seen = new Set();
    for (const { mount, source } of mounts) {
      const key = `${source.id}|${mount.sourcePath || "/"}`;
      if (seen.has(key)) continue;
      seen.add(key);
      await collectFromProvider(
        createProvider(source),
        joinPath(mount.sourcePath || "/", "personas"),
        workspace,
        `${source.id}:${mount.id}`,
        entries,
      );
    }
    // A plain AGENTS.md is a usable "persona": selecting it starts a chat in
    // this workspace, whose normal instruction loader reads the file.
    try {
      if (
        await hasWorkspaceInstructionFile(
          workspace.id,
          workspace.name || workspace.id,
        )
      ) {
        entries.push({
          id: `workspace:${workspace.id}:agents-md`,
          sha: `workspace:${workspace.id}:agents-md`,
          name: "AGENTS.md",
          path: "/AGENTS.md",
          title: "AGENTS.md",
          description: "",
          workspaceId: workspace.id,
          workspaceName: workspace.name || workspace.id,
          source: "workspace-agents",
        });
      }
    } catch {}
    // A chat in this workspace can carry its own AGENTS.md. Use the visible
    // chat title in the entry name instead of the conversation id.
    try {
      for (const chat of await getWorkspaceChatsWithTitles(workspace.id)) {
        const content = await readChatInstructionFile(chat.conversationId);
        if (content === null) continue;
        const title = agentsPersonaTitle(chat.title, workspace.name);
        entries.push({
          id: `workspace:${workspace.id}:chat:${chat.conversationId}:agents-md`,
          sha: `workspace:${workspace.id}:chat:${chat.conversationId}:agents-md`,
          name: title,
          path: "/AGENTS.md",
          title,
          description: "",
          workspaceId: workspace.id,
          workspaceName: workspace.name || workspace.id,
          chatId: chat.conversationId,
          chatName: chat.title,
          source: "chat-agents",
          agentsContent: content,
        });
      }
    } catch {}
    if (entries.length) {
      entries.sort((a, b) => a.title.localeCompare(b.title));
      groups.push({
        workspaceId: workspace.id,
        workspaceName: workspace.name || workspace.id,
        personas: entries,
      });
    }
  }
  return groups.sort((a, b) => a.workspaceName.localeCompare(b.workspaceName));
}
