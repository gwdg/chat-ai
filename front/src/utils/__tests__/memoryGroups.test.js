import { describe, expect, it } from "vitest";

import {
  memoryGroupExists,
  resolveMemoryGroup,
  workspaceMemoryGroup,
} from "../memoryGroups";

const groups = [
  { id: "work", name: "Work" },
  { id: "private", name: "Private" },
];

describe("memory group resolution", () => {
  it("prefers a valid per-chat override over the workspace and global default", () => {
    expect(
      resolveMemoryGroup({
        settings: { memory_group_override: "private" },
        memoryGroups: groups,
        defaultMemoryGroup: "work",
        workspaces: [{ id: "w1", name: "Research", memoryGroupId: "work" }],
      }),
    ).toEqual({
      groupId: "private",
      source: "conversation",
      workspaceId: null,
      workspaceName: "",
      folderId: null,
      folderName: "",
    });
  });

  it("uses the attached workspace memory group when the chat follows the default", () => {
    expect(
      resolveMemoryGroup({
        settings: { memory_group_override: "default" },
        memoryGroups: groups,
        defaultMemoryGroup: "private",
        workspaces: [
          { id: "w1", name: "No group", memoryGroupId: "default" },
          { id: "w2", name: "Research", memoryGroupId: "work" },
        ],
      }),
    ).toEqual({
      groupId: "work",
      source: "workspace",
      workspaceId: "w2",
      workspaceName: "Research",
      folderId: null,
      folderName: "",
    });
  });

  it("falls back to the global default when a workspace group was deleted", () => {
    expect(
      workspaceMemoryGroup(
        [{ id: "w1", name: "Research", memoryGroupId: "gone" }],
        groups,
      ),
    ).toBeNull();
    expect(
      resolveMemoryGroup({
        settings: {},
        memoryGroups: groups,
        defaultMemoryGroup: "private",
        workspaces: [{ id: "w1", name: "Research", memoryGroupId: "gone" }],
      }),
    ).toEqual({
      groupId: "private",
      source: "default",
      workspaceId: null,
      workspaceName: "",
      folderId: null,
      folderName: "",
    });
  });

  it("uses a topic memory group when no workspace group applies", () => {
    expect(
      resolveMemoryGroup({
        settings: { memory_group_override: "default" },
        memoryGroups: groups,
        defaultMemoryGroup: "default",
        folder: { id: "f1", name: "Project", memoryGroupId: "work" },
      }),
    ).toEqual({
      groupId: "work",
      source: "topic",
      workspaceId: null,
      workspaceName: "",
      folderId: "f1",
      folderName: "Project",
    });
  });

  it("validates implicit default and configured groups", () => {
    expect(memoryGroupExists(groups, "default")).toBe(true);
    expect(memoryGroupExists(groups, "work")).toBe(true);
    expect(memoryGroupExists(groups, "missing")).toBe(false);
  });
});
