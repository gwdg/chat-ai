import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAgents: vi.fn(),
  conversationWorkspaces: vi.fn(),
  agentLinks: vi.fn(),
  sessionLinks: vi.fn(),
  fetchSessions: vi.fn(),
  switchSession: vi.fn(),
  deleteSession: vi.fn(),
  messages: vi.fn(),
  info: vi.fn(),
  status: vi.fn(),
  files: vi.fn(),
  readFile: vi.fn(),
}));

vi.mock("../../agents/agentStore", () => ({
  getAgents: (...args) => mocks.getAgents(...args),
}));
vi.mock("../../db/workspaceDb", () => ({
  getConversationWorkspaceIds: (...args) => mocks.conversationWorkspaces(...args),
  getWorkspaceAgentLinks: (...args) => mocks.agentLinks(...args),
  getWorkspaceAgentSessionIds: (...args) => mocks.sessionLinks(...args),
}));
vi.mock("../../agents/agentSessions", async (importOriginal) => {
  const actual: any = await importOriginal();
  return {
    ...actual,
    fetchAgentSessions: (...args) => mocks.fetchSessions(...args),
    switchAgentSession: (...args) => mocks.switchSession(...args),
    deleteAgentSession: (...args) => mocks.deleteSession(...args),
  };
});
vi.mock("../../apis/opencodeAgents", () => ({
  listOpencodeMessages: (...args) => mocks.messages(...args),
  getOpencodeInfo: (...args) => mocks.info(...args),
  getOpencodeSessionStatus: (...args) => mocks.status(...args),
  listOpencodeFiles: (...args) => mocks.files(...args),
  readOpencodeFile: (...args) => mocks.readFile(...args),
}));

import {
  connectedAgentsPrompt,
  createConnectedAgentTools,
} from "../connectedAgentTools";

const session = (id: string, title: string, parentID?: string) => ({
  id,
  title,
  ...(parentID ? { parentID } : {}),
});

const treeOf = (sessions: any[]) => ({
  roots: sessions.filter((item) => !item.parentID),
  all: sessions,
  children: new Map(),
});

const agent = {
  id: "agent-1",
  name: "HPC agent",
  sessionId: "session-shared",
};

const tool = async (name: string, workspaceScoped = true) => {
  const { tools } = await createConnectedAgentTools(
    "chat-1",
    {} as any,
  );
  const found = tools.find((item) => item.name === name);
  if (!found) throw new Error(`missing tool ${name}`);
  return { run: (args: any) => found.execute("call", args), workspaceScoped };
};

const textOf = (result: any) => String(result?.content?.[0]?.text ?? "");

beforeEach(() => {
  mocks.getAgents.mockReset().mockReturnValue([agent]);
  mocks.conversationWorkspaces.mockReset().mockResolvedValue(["ws-1"]);
  mocks.agentLinks.mockReset().mockResolvedValue([
    { workspaceId: "ws-1", agentId: "agent-1" },
  ]);
  mocks.sessionLinks.mockReset().mockImplementation(async (workspaceId) =>
    workspaceId === "ws-1" ? ["session-shared"] : ["session-other-workspace"],
  );
  mocks.fetchSessions.mockReset().mockResolvedValue(
    treeOf([
      session("session-shared", "Shared work"),
      session("session-other-workspace", "Other workspace work"),
      session("session-unassigned", "Unrelated work"),
    ]),
  );
  mocks.messages.mockReset().mockResolvedValue([
    { id: "m1", type: "user", text: "Scoped question" },
  ]);
  mocks.info.mockResolvedValue({});
  mocks.status.mockResolvedValue({});
  mocks.files.mockReset().mockResolvedValue([]);
  mocks.readFile.mockReset();
});

describe("connected agent tools workspace scope", () => {
  it("lists only the sessions attached to the chat's workspace", async () => {
    const sessions = await tool("connected_agentic_coding_list_sessions");
    const output = textOf(await sessions.run({ agent: "agent-1" }));

    expect(output).toContain("session-shared");
    expect(output).toContain("Shared work");
    expect(output).not.toContain("session-other-workspace");
    expect(output).not.toContain("session-unassigned");
    expect(output).toContain("Only sessions attached to this chat's workspace");
  });

  it("reads the history of an attached session but not of another one", async () => {
    const history = await tool("connected_agentic_coding_history");

    const allowed = await history.run({
      agent: "agent-1",
      session: "session-shared",
    });
    expect(mocks.messages).toHaveBeenCalledWith(agent, "session-shared");
    expect(textOf(allowed)).toContain("Scoped question");

    mocks.messages.mockClear();
    const blocked = await history.run({
      agent: "agent-1",
      session: "session-other-workspace",
    });
    expect(mocks.messages).not.toHaveBeenCalled();
    expect(textOf(blocked)).toContain("Session not found");
  });

  it("refuses to read the active session when it belongs to another workspace", async () => {
    mocks.getAgents.mockReturnValue([
      { ...agent, sessionId: "session-other-workspace" },
    ]);
    const history = await tool("connected_agentic_coding_history");

    const result = await history.run({ agent: "agent-1" });

    expect(mocks.messages).not.toHaveBeenCalled();
    expect(textOf(result)).toContain("not attached to this chat's workspace");
  });

  it("refuses to switch to a session of another workspace", async () => {
    const switchTo = await tool("connected_agentic_coding_switch_session");

    const result = await switchTo.run({
      agent: "agent-1",
      session: "session-other-workspace",
    });

    expect(mocks.switchSession).not.toHaveBeenCalled();
    expect(textOf(result)).toContain("Session not found");
    expect(textOf(result)).toContain("session-shared");
  });

  it("switches to an attached session", async () => {
    const switchTo = await tool("connected_agentic_coding_switch_session");

    const result = await switchTo.run({
      agent: "agent-1",
      session: "session-shared",
    });

    expect(mocks.switchSession).toHaveBeenCalledWith(agent, "session-shared");
    expect(textOf(result)).toContain("Switched HPC agent");
  });

  it("keeps every session for an agent bridged to the whole workspace", async () => {
    mocks.agentLinks.mockResolvedValue([]);
    mocks.getAgents.mockReturnValue([
      { ...agent, sessionId: "", bridgeWorkspaceId: "ws-1" },
    ]);
    const sessions = await tool("connected_agentic_coding_list_sessions");

    const output = textOf(await sessions.run({ agent: "agent-1" }));

    expect(output).toContain("session-other-workspace");
    expect(output).toContain("session-unassigned");
    expect(output).not.toContain("Only sessions attached");
  });

  it("offers no connected agent tools without a workspace link", async () => {
    mocks.conversationWorkspaces.mockResolvedValue([]);

    const { tools } = await createConnectedAgentTools("chat-1", {} as any);

    expect(tools).toHaveLength(0);
  });

  it("offers the tools in a workspace chat even without an attached agent", async () => {
    mocks.getAgents.mockReturnValue([]);
    mocks.agentLinks.mockResolvedValue([]);

    const { tools, context } = await createConnectedAgentTools(
      "chat-1",
      {} as any,
    );

    expect(tools.map((item) => item.name)).toContain(
      "connected_agentic_coding_status",
    );
    expect(context.workspaceIds).toEqual(["ws-1"]);
    expect(context.agents).toHaveLength(0);

    const status = tools.find(
      (item) => item.name === "connected_agentic_coding_status",
    );
    expect(textOf(await status!.execute("call", {}))).toBe(
      "No agentic coding agents are attached to this chat's workspace.",
    );
  });

  it("finds an attached agent without bridgeWorkspaceId", async () => {
    mocks.getAgents.mockReturnValue([agent]);

    const { context } = await createConnectedAgentTools("chat-1", {} as any);

    expect(context.agents.map(({ agent }) => agent.id)).toEqual(["agent-1"]);
  });

  it("lists remote agent files without a bridge or session", async () => {
    mocks.getAgents.mockReturnValue([{ id: "agent-1", name: "HPC agent" }]);
    mocks.files.mockResolvedValue([
      { type: "file", path: "notes.txt", size: 5 },
    ]);

    const files = await tool("connected_agentic_coding_files");
    const output = textOf(await files.run({ agent: "agent-1" }));

    expect(mocks.files).toHaveBeenCalledWith(
      expect.objectContaining({ id: "agent-1" }),
      "",
    );
    expect(output).toContain("notes.txt");
  });

  it("reads a remote agent file without a bridge", async () => {
    mocks.readFile.mockResolvedValue({
      blob: { size: 5, text: async () => "hello" },
      type: "text/plain",
    });

    const read = await tool("connected_agentic_coding_read_file");
    const output = textOf(await read.run({ agent: "agent-1", path: "notes.txt" }));

    expect(mocks.readFile).toHaveBeenCalledWith(agent, "notes.txt");
    expect(output).toBe("hello");
  });

  it("fetches a remote agent file into the chat without a bridge", async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    mocks.readFile.mockResolvedValue({
      blob: {
        size: bytes.length,
        text: async () => "",
        arrayBuffer: async () => bytes.buffer,
      },
      type: "application/octet-stream",
    });
    const workspace = {
      mkdir: vi.fn(async () => {}),
      writeFile: vi.fn(async () => {}),
    };
    const { tools } = await createConnectedAgentTools(
      "chat-1",
      workspace as any,
    );
    const fetch = tools.find(
      (item) => item.name === "connected_agentic_coding_fetch_file",
    )!;

    const output = textOf(
      await fetch.execute("call", { agent: "agent-1", path: "img.png" }),
    );

    expect(workspace.mkdir).toHaveBeenCalledWith("/connected-agents/HPC-agent");
    expect(workspace.writeFile).toHaveBeenCalledWith(
      "/connected-agents/HPC-agent/img.png",
      expect.any(Uint8Array),
    );
    expect(output).toContain("Attached /connected-agents/HPC-agent/img.png");
  });
});

describe("connectedAgentsPrompt", () => {
  it("says nothing when no agent is attached", () => {
    // A "no agents attached" line made models greet with that observation instead
    // of answering; the status tool is what answers the question.
    expect(connectedAgentsPrompt([])).toBe("");
  });

  it("names the agents that are attached", () => {
    const prompt = connectedAgentsPrompt([
      { agent: { id: "agent-1", name: "Alpha" } },
      { agent: { id: "agent-2" } },
    ]);

    expect(prompt).toContain("Alpha (agent-1)");
    expect(prompt).toContain("agent-2 (agent-2)");
    expect(prompt).toContain("connected_agentic_coding_status");
  });
});
