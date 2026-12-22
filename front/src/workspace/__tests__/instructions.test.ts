import { beforeEach, describe, expect, it } from "vitest";
import {
  buildWorkspaceInstructionsPrompt,
  captureConversationInstructionsForTest,
  hasConversationInstructionFileForTest,
  INSTRUCTIONS_HARD_LIMIT_BYTES,
  INSTRUCTIONS_SOFT_LIMIT_BYTES,
} from "../instructions";
import { db } from "../../db";
import { getWorkspaceInstructionMounts } from "../../db/workspaceInstructionSource";
import { defaultCapabilities } from "../capabilities";
import { joinPath } from "../paths";
import { getConversationInstructions, keepFirstConversationInstructions, putConversationInstructions, setConversationInstructionsDisabled } from "../../db/conversationInstructions";

const bytes = (text: string) => new TextEncoder().encode(text);

function source(file?: string) {
  const data = file === undefined ? undefined : bytes(file);
  return {
    async connect() {},
    async stat() {
      if (!data) throw { code: "NOT_FOUND" };
      return { kind: "file", size: data.length };
    },
    async read() {
      if (!data) throw { code: "NOT_FOUND" };
      return new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(data);
          controller.close();
        },
      });
    },
  };
}

const capture = (chat: string | undefined, workspaces: Record<string, string>) =>
  captureConversationInstructionsForTest("chat-1", {
    openChat: () => source(chat),
    openWorkspaceSources: async (id, name) => [
      { id, label: name, source: source(workspaces[id]), path: "/AGENTS.md" },
    ],
    listWorkspaces: async () =>
      Object.keys(workspaces).map((workspaceId) => ({ workspaceId, name: `Project ${workspaceId}` })),
  });

describe("conversation instructions", () => {
  beforeEach(async () => {
    await db.conversation_instructions.clear();
  });

  it("uses the chat folder file and ignores the workspace files", async () => {
    const row = await capture("Chat rules", { a: "Workspace rules" });
    expect(row.entries).toHaveLength(1);
    expect(row.entries[0]).toMatchObject({
      kind: "chat",
      status: "loaded",
      content: "Chat rules",
    });
    const prompt = buildWorkspaceInstructionsPrompt(row);
    expect(prompt).toContain("Chat rules");
    expect(prompt).not.toContain("Workspace rules");
  });

  it("falls back to workspace files in attachment order when the chat has none", async () => {
    const row = await capture(undefined, { a: "First", b: "Second" });
    expect(row.entries.map((entry) => entry.label)).toEqual(["Project a", "Project b"]);
    const prompt = buildWorkspaceInstructionsPrompt(row);
    expect(prompt.indexOf("First")).toBeLessThan(prompt.indexOf("Second"));
    expect(prompt).toContain('workspace "Project a"');
  });

  it("reads the instruction files of linked workspace sources as well", async () => {
    const row = await captureConversationInstructionsForTest("chat-1", {
      openChat: () => source(undefined),
      openWorkspaceSources: async (id, name) => [
        { id, label: name, source: source("Local root"), path: "/AGENTS.md" },
        {
          id: `${id}:mount:m1`,
          label: `${name} (/project)`,
          source: source("Linked project"),
          path: "/AGENTS.md",
        },
      ],
      listWorkspaces: async () => [{ workspaceId: "a", name: "Project a" }],
    });
    expect(row.entries.map((entry) => entry.content)).toEqual([
      "Local root",
      "Linked project",
    ]);
    const prompt = buildWorkspaceInstructionsPrompt(row);
    expect(prompt).toContain("Local root");
    expect(prompt).toContain("Linked project");
  });

  it("warns above the soft limit and skips above the hard limit", async () => {
    const warning = await capture("x".repeat(INSTRUCTIONS_SOFT_LIMIT_BYTES + 1), {});
    expect(warning.entries[0]).toMatchObject({ status: "loaded", warn: true });

    const tooLarge = await capture("x".repeat(INSTRUCTIONS_HARD_LIMIT_BYTES + 1), {
      a: "Should not be used",
    });
    expect(tooLarge.entries).toHaveLength(1);
    expect(tooLarge.entries[0]).toMatchObject({ kind: "chat", status: "too_large" });
    expect(buildWorkspaceInstructionsPrompt(tooLarge)).toBe("");
  });

  it("keeps the first snapshot when another capture arrives later", async () => {
    const first = await capture("First rules", {});
    await keepFirstConversationInstructions(first);
    const later = await capture("Edited rules", {});
    const winner = await keepFirstConversationInstructions(later);
    expect(winner.entries[0].content).toBe("First rules");
    expect((await getConversationInstructions("chat-1"))?.entries[0].content).toBe("First rules");
  });

  it("replaces the snapshot only through the explicit overwrite path", async () => {
    await keepFirstConversationInstructions(await capture("First rules", {}));
    await putConversationInstructions(await capture("Reloaded rules", {}));
    expect((await getConversationInstructions("chat-1"))?.entries[0].content).toBe("Reloaded rules");
  });

  it("keeps the snapshot but stops injecting it when unloaded", async () => {
    await keepFirstConversationInstructions(await capture("Rules", {}));
    await setConversationInstructionsDisabled("chat-1", true);
    const row = await getConversationInstructions("chat-1");
    expect(row?.entries[0].content).toBe("Rules");
    expect(buildWorkspaceInstructionsPrompt(row)).toBe("");
    await setConversationInstructionsDisabled("chat-1", false);
    expect(buildWorkspaceInstructionsPrompt(await getConversationInstructions("chat-1"))).toContain("Rules");
  });

  it("records a missing chat file without injecting anything when there is no workspace", async () => {
    const row = await capture(undefined, {});
    expect(row.entries).toEqual([]);
    expect(buildWorkspaceInstructionsPrompt(row)).toBe("");
  });
});

describe("instruction file presence", () => {
  it("reports a file before it has been captured and follows chat precedence", async () => {
    const options = (chat?: string, workspace?: string) => ({
      openChat: () => source(chat),
      openWorkspaceSources: async (id: string, name: string) => [
        { id, label: name, source: source(workspace), path: "/AGENTS.md" },
      ],
      listWorkspaces: async () => [{ workspaceId: "a", name: "Project a" }],
    });
    expect(await hasConversationInstructionFileForTest("chat-1", options("Chat", "Workspace"))).toBe(true);
    expect(await hasConversationInstructionFileForTest("chat-1", options(undefined, "Workspace"))).toBe(true);
    expect(await hasConversationInstructionFileForTest("chat-1", options(undefined, undefined))).toBe(false);
  });
});

describe("linked workspace instruction sources", () => {
  it("includes SAIA-FS and SAIA-RAG mounts but not derived chat or agent folders", async () => {
    await db.workspace_sources.clear();
    await db.workspace_mounts.clear();
    const base = {
      workspaceId: "w1",
      config: {},
      capabilities: defaultCapabilities("browser"),
      status: "connected",
      createdAt: 1,
      lastModified: 1,
    };
    await db.workspace_sources.bulkAdd([
      { ...base, id: "fs", kind: "saia-fs", label: "SAIA FS" },
      { ...base, id: "rag", kind: "saia-rag", label: "SAIA RAG", capabilities: defaultCapabilities("saia-rag") },
      { ...base, id: "chat", kind: "chat", label: "Chat" },
      { ...base, id: "agent", kind: "agent", label: "Agent" },
    ]);
    await db.workspace_mounts.bulkAdd([
      { id: "m3", workspaceId: "w1", sourceId: "fs", sourcePath: "/project", path: "/project", createdAt: 1, lastModified: 1 },
      { id: "m1", workspaceId: "w1", sourceId: "rag", sourcePath: "/docs", path: "/docs", createdAt: 1, lastModified: 1 },
      { id: "m2", workspaceId: "w1", sourceId: "chat", sourcePath: "/", path: "/chats/c", createdAt: 1, lastModified: 1 },
      { id: "m4", workspaceId: "w1", sourceId: "agent", sourcePath: "/", path: "/agent", createdAt: 1, lastModified: 1 },
    ]);
    const mounts = await getWorkspaceInstructionMounts("w1");
    expect(mounts.map(({ mount }) => mount.sourceId)).toEqual(["rag", "fs"]);
    expect(mounts.map(({ mount }) => joinPath(mount.sourcePath, "AGENTS.md"))).toEqual([
      "/docs/AGENTS.md",
      "/project/AGENTS.md",
    ]);
  });
});
