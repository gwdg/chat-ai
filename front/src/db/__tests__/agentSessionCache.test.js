import { beforeEach, describe, expect, it } from "vitest";

import { db } from "../index";
import {
  loadAgentSessionMessages,
  loadAgentSessions,
  loadLastUserMessageAt,
  removeAgentSessionCache,
  removeAgentSessionCacheForAgent,
  saveAgentSessionMessages,
  saveAgentSessions,
} from "../agentSessionCache";

const userMessage = (id, text) => ({ id, type: "user", text });

beforeEach(async () => {
  await db.agent_session_messages.clear();
  await db.agent_sessions.clear();
});

describe("agent session cache", () => {
  it("stores and reads the newest user timestamp", async () => {
    await saveAgentSessionMessages(
      "agent-1",
      "session-1",
      [
        { ...userMessage("m1", "Old"), time: { created: 1000 } },
        { id: "m2", type: "assistant", text: "Reply", time: { created: 2000 } },
        { ...userMessage("m3", "New"), time: { created: 3000 } },
      ],
      { replace: true },
    );

    expect(await loadLastUserMessageAt("agent-1", "session-1")).toBe(3000);
  });

  it("stores a complete history and restores it in order", async () => {
    await saveAgentSessionMessages(
      "agent-1",
      "session-1",
      [userMessage("m1", "Hello"), userMessage("m2", "World")],
      { replace: true },
    );

    const cached = await loadAgentSessionMessages("agent-1", "session-1");
    expect(cached.messages.map((message) => message.id)).toEqual(["m1", "m2"]);
    expect(cached.lastMessageId).toBe("m2");
    expect(cached.syncedAt).toBeGreaterThan(0);
  });

  it("updates only the changed tail of a session", async () => {
    await saveAgentSessionMessages(
      "agent-1",
      "session-1",
      [userMessage("m1", "Hello"), userMessage("m2", "Wor")],
      { replace: true },
    );

    await saveAgentSessionMessages(
      "agent-1",
      "session-1",
      [userMessage("m2", "World"), userMessage("m3", "Again")],
      { startIndex: 1 },
    );

    const cached = await loadAgentSessionMessages("agent-1", "session-1");
    expect(cached.messages.map((message) => message.id)).toEqual([
      "m1",
      "m2",
      "m3",
    ]);
    expect(cached.messages[1].text).toBe("World");
    expect(cached.lastMessageId).toBe("m3");
    expect(
      await db.agent_session_messages
        .where("[agentId+sessionId]")
        .equals(["agent-1", "session-1"])
        .count(),
    ).toBe(3);
  });

  it("keeps sessions of different agents and workspaces apart", async () => {
    await saveAgentSessionMessages(
      "agent-1",
      "session-1",
      [userMessage("m1", "One")],
      { replace: true },
    );
    await saveAgentSessionMessages(
      "agent-2",
      "session-1",
      [userMessage("m1", "Two")],
      { replace: true },
    );

    expect(
      (await loadAgentSessionMessages("agent-1", "session-1")).messages[0].text,
    ).toBe("One");
    expect(
      (await loadAgentSessionMessages("agent-2", "session-1")).messages[0].text,
    ).toBe("Two");
  });

  it("clears the history when the server reports an empty session", async () => {
    await saveAgentSessionMessages(
      "agent-1",
      "session-1",
      [userMessage("m1", "Hello")],
      { replace: true },
    );
    await saveAgentSessionMessages("agent-1", "session-1", [], {
      replace: true,
    });

    const cached = await loadAgentSessionMessages("agent-1", "session-1");
    expect(cached.messages).toEqual([]);
    expect(cached.lastMessageId).toBeNull();
  });

  it("caches session metadata for the offline list", async () => {
    await saveAgentSessions("agent-1", [
      { id: "session-1", title: "First" },
      { id: "session-2", title: "Second" },
    ]);
    expect(
      (await loadAgentSessions("agent-1")).map((session) => session.title),
    ).toEqual(["First", "Second"]);

    await saveAgentSessions("agent-1", [
      { id: "session-1", title: "Renamed" },
    ]);
    expect(
      (await loadAgentSessions("agent-1"))
        .map((session) => session.title)
        .sort(),
    ).toEqual(["Renamed", "Second"]);
  });

  it("prunes sessions the server no longer reports", async () => {
    await saveAgentSessions("agent-1", [
      { id: "session-1", title: "First" },
      { id: "session-2", title: "Second" },
    ]);
    await saveAgentSessionMessages(
      "agent-1",
      "session-2",
      [userMessage("m1", "Gone")],
      { replace: true },
    );

    await saveAgentSessions(
      "agent-1",
      [{ id: "session-1", title: "First" }],
      { prune: true },
    );

    expect((await loadAgentSessions("agent-1")).map((s) => s.id)).toEqual([
      "session-1",
    ]);
    expect(await db.agent_session_messages.count()).toBe(0);

    await saveAgentSessions("agent-1", [], { prune: true });
    expect(await loadAgentSessions("agent-1")).toEqual([]);
  });

  it("keeps cached sessions when pruning is not requested", async () => {
    await saveAgentSessions("agent-1", [
      { id: "session-1", title: "First" },
      { id: "session-2", title: "Second" },
    ]);

    await saveAgentSessions("agent-1", [{ id: "session-1", title: "First" }]);

    expect(
      (await loadAgentSessions("agent-1"))
        .map((session) => session.id)
        .sort(),
    ).toEqual(["session-1", "session-2"]);
  });

  it("removes one session or every session of an agent", async () => {
    await saveAgentSessionMessages(
      "agent-1",
      "session-1",
      [userMessage("m1", "Hello")],
      { replace: true },
    );
    await saveAgentSessionMessages(
      "agent-1",
      "session-2",
      [userMessage("m2", "Hello")],
      { replace: true },
    );
    await saveAgentSessions("agent-1", [
      { id: "session-1", title: "First" },
      { id: "session-2", title: "Second" },
    ]);

    await removeAgentSessionCache("agent-1", "session-1");
    expect(
      (await loadAgentSessionMessages("agent-1", "session-1")).messages,
    ).toEqual([]);
    expect(
      (await loadAgentSessionMessages("agent-1", "session-2")).messages,
    ).toHaveLength(1);

    await removeAgentSessionCacheForAgent("agent-1");
    expect(await loadAgentSessions("agent-1")).toEqual([]);
    expect(await db.agent_session_messages.count()).toBe(0);
  });
});
