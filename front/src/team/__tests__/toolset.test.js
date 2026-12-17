import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createTools: vi.fn(),
  createWorkspaceTools: vi.fn(),
  createConnectedAgentTools: vi.fn(),
  createArcanaChatTools: vi.fn(),
  isArcanasEnabled: vi.fn(() => true),
  arcanaSharesFromSettings: vi.fn(() => [{ collection: "c", name: "C" }]),
}));

vi.mock("../../agent/tools", () => ({
  createTools: (...args) => mocks.createTools(...args),
}));
vi.mock("../../agent/workspaceTools", () => ({
  createWorkspaceTools: (...args) => mocks.createWorkspaceTools(...args),
}));
vi.mock("../../agent/connectedAgentTools", () => ({
  createConnectedAgentTools: (...args) => mocks.createConnectedAgentTools(...args),
}));
vi.mock("../../agent/arcanaChatTools", () => ({
  createArcanaChatTools: (...args) => mocks.createArcanaChatTools(...args),
}));
vi.mock("../../utils/modules", () => ({
  isArcanasEnabled: (...args) => mocks.isArcanasEnabled(...args),
}));
vi.mock("../../utils/arcanaShareLink", () => ({
  arcanaSharesFromSettings: (...args) => mocks.arcanaSharesFromSettings(...args),
}));

import { createTeamToolset } from "../toolset";

const fakeTool = (name, execute = async () => ({ content: [{ type: "text", text: `${name} ok` }] })) => ({
  name,
  label: name,
  description: `${name} tool`,
  parameters: { type: "object", properties: { path: { type: "string" } } },
  execute: vi.fn(execute),
});

const vfs = {
  readFile: async () => new Uint8Array(),
  writeFile: async () => {},
  readdir: async () => [],
  stat: async () => null,
};

describe("createTeamToolset", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createTools.mockReturnValue([fakeTool("read"), fakeTool("write")]);
    mocks.createWorkspaceTools.mockResolvedValue({
      tools: [fakeTool("workspace_list")],
      files: { enabled: true },
    });
    mocks.createConnectedAgentTools.mockResolvedValue({
      tools: [fakeTool("connected_agentic_coding_list_sessions")],
    });
    mocks.createArcanaChatTools.mockReturnValue({
      tools: [fakeTool("search_arcana")],
    });
  });

  it("gives a member the chat tools, workspace tools, connected/Arcana tools and the team helpers", async () => {
    const toolset = await createTeamToolset({
      conversationId: "c1",
      workspaceId: "w1",
      vfs,
      settings: {
        tools: { browser_storage: true, workspace_write_access: true },
      },
    });

    const names = toolset.definitions.map((entry) => entry.function.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "read",
        "write",
        "workspace_list",
        "connected_agentic_coding_list_sessions",
        "search_arcana",
        "list_files",
        "read_file",
        "search_files",
      ]),
    );
    expect(new Set(names).size).toBe(names.length);
    expect(
      toolset.definitions.find((entry) => entry.function.name === "read").function
        .parameters,
    ).toEqual({ type: "object", properties: { path: { type: "string" } } });
    expect(toolset.handles("write")).toBe(true);
    expect(toolset.handles("search_files")).toBe(false);

    expect(mocks.createWorkspaceTools).toHaveBeenCalledWith(
      "c1",
      vfs,
      "w1",
      { writable: true },
    );
    expect(mocks.createTools.mock.calls[0][1].files).toEqual({ enabled: true });

    await expect(toolset.execute("write", { path: "/r.md" })).resolves.toBe(
      "write ok",
    );
    await expect(toolset.execute("search_files", {})).rejects.toThrow(
      "Unknown tool",
    );
  });

  it("respects the chat's storage and write switches", async () => {
    const toolset = await createTeamToolset({
      conversationId: "c1",
      workspaceId: "w1",
      vfs,
      settings: {
        tools: { browser_storage: false, workspace_write_access: false },
      },
    });

    expect(mocks.createWorkspaceTools).not.toHaveBeenCalled();
    expect(mocks.createConnectedAgentTools).not.toHaveBeenCalled();
    expect(mocks.createArcanaChatTools).not.toHaveBeenCalled();
    expect(mocks.createTools).toHaveBeenCalledWith(
      vfs,
      expect.objectContaining({
        enabled: expect.objectContaining({
          browser_storage: false,
          write_access: false,
        }),
      }),
    );
    expect(toolset.definitions.map((entry) => entry.function.name)).toEqual(
      expect.arrayContaining(["read", "write", "list_files"]),
    );

    mocks.createWorkspaceTools.mockClear();
    await createTeamToolset({
      conversationId: "c1",
      workspaceId: "w1",
      vfs,
      settings: { tools: { browser_storage: true, workspace_write_access: false } },
    });
    expect(mocks.createWorkspaceTools).toHaveBeenCalledWith(
      "c1",
      vfs,
      "w1",
      { writable: false },
    );
  });
});
