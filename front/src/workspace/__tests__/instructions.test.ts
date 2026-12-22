import { beforeEach, describe, expect, it } from "vitest";
import {
  buildWorkspaceInstructionsPrompt,
  captureConversationInstructionsForTest,
  INSTRUCTIONS_HARD_LIMIT_BYTES,
  INSTRUCTIONS_SOFT_LIMIT_BYTES,
} from "../instructions";
import { db } from "../../db";
import { getConversationInstructions, keepFirstConversationInstructions, putConversationInstructions } from "../../db/conversationInstructions";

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

  it("records a missing chat file without injecting anything when there is no workspace", async () => {
    const row = await capture(undefined, {});
    expect(row.entries).toEqual([]);
    expect(buildWorkspaceInstructionsPrompt(row)).toBe("");
  });
});
