import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { db } from "../index";
import {
  deleteTeamParticipant,
  getWorkspace,
  listEnabledTeamParticipants,
  listTeamParticipants,
  saveTeamParticipant,
  setTeamParticipantEnabled,
  updateWorkspace,
} from "../workspaceDb";

const reset = async () => {
  await db.workspace_participants.clear();
  await db.workspaces.clear();
};

beforeEach(reset);
afterEach(reset);

const add = (workspaceId, name, extra = {}) =>
  saveTeamParticipant({
    workspaceId,
    name,
    prompt: `# ${name}\n\nDoes ${name} things.`,
    ...extra,
  });

describe("team participants", () => {
  it("stores a member with a slug and returns it for its workspace", async () => {
    const id = await add("w1", "Note-taker");

    const [member] = await listTeamParticipants("w1");
    expect(member).toMatchObject({
      id,
      workspaceId: "w1",
      slug: "note-taker",
      name: "Note-taker",
      enabled: true,
    });
    expect(await listTeamParticipants("w2")).toEqual([]);
  });

  it("keeps slugs unique inside a workspace, not across workspaces", async () => {
    await add("w1", "Note taker");
    // A different name may still slugify to the same value; the row keeps a suffix.
    await add("w1", "Note-taker");
    await add("w2", "Note taker");

    const w1 = await listTeamParticipants("w1");
    const w2 = await listTeamParticipants("w2");
    expect(w1.map((member) => member.slug)).toEqual([
      "note-taker",
      "note-taker-2",
    ]);
    expect(w2.map((member) => member.slug)).toEqual(["note-taker"]);
  });

  it("requires a name and finds a member again by id", async () => {
    await expect(
      saveTeamParticipant({ workspaceId: "w1", name: "   ", prompt: "x" }),
    ).rejects.toThrow("needs a name");

    const id = await add("w1", "Reviewer");
    await saveTeamParticipant({
      id,
      workspaceId: "w1",
      name: "Methods reviewer",
      prompt: "# Methods reviewer\n\nAudits.",
    });
    const [member] = await listTeamParticipants("w1");
    expect(member.name).toBe("Methods reviewer");
    expect(member.slug).toBe("methods-reviewer");
  });

  it("lists only enabled members for a round and toggles them", async () => {
    const id = await add("w1", "Librarian");
    await add("w2", "Analyst");
    expect((await listEnabledTeamParticipants(["w1", "w2"])).length).toBe(2);

    await setTeamParticipantEnabled(id, false);
    const enabled = await listEnabledTeamParticipants(["w1", "w2"]);
    expect(enabled.map((member) => member.name)).toEqual(["Analyst"]);
  });

  it("stores a member's own model", async () => {
    await saveTeamParticipant({
      workspaceId: "w1",
      name: "Reviewer",
      prompt: "# Reviewer\n\nChecks.",
      model: "review-model",
    });
    const [member] = await listTeamParticipants("w1");
    expect(member.model).toBe("review-model");

    await saveTeamParticipant({
      id: member.id,
      workspaceId: "w1",
      name: member.name,
      prompt: member.prompt,
      model: null,
    });
    expect((await listTeamParticipants("w1"))[0].model).toBeNull();
  });

  it("clamps the workspace's round cap to 1-6", async () => {
    await db.workspaces.put({
      id: "w1",
      name: "Research",
      createdAt: 0,
      lastModified: 0,
    });

    await updateWorkspace("w1", { teamMaxTurns: 9 });
    expect((await getWorkspace("w1"))?.teamMaxTurns).toBe(6);
    await updateWorkspace("w1", { teamMaxTurns: 0 });
    expect((await getWorkspace("w1"))?.teamMaxTurns).toBe(1);
    await updateWorkspace("w1", { teamMaxTurns: 3 });
    expect((await getWorkspace("w1"))?.teamMaxTurns).toBe(3);
  });

  it("stores a valid team discussion paradigm and ignores unknown values", async () => {
    await db.workspaces.put({
      id: "w1",
      name: "Research",
      createdAt: 0,
      lastModified: 0,
    });

    await updateWorkspace("w1", { teamDiscussionParadigm: "debate" });
    expect((await getWorkspace("w1"))?.teamDiscussionParadigm).toBe("debate");

    await updateWorkspace("w1", { teamDiscussionParadigm: "relay" });
    expect((await getWorkspace("w1"))?.teamDiscussionParadigm).toBe("relay");

    await updateWorkspace("w1", { teamDiscussionParadigm: "invalid" });
    expect((await getWorkspace("w1"))?.teamDiscussionParadigm).toBe("relay");
  });

  it("refuses a second member with the same name", async () => {
    await saveTeamParticipant({
      workspaceId: "w1",
      name: "Reviewer",
      prompt: "# Reviewer\n\nChecks.",
      sourcePath: "/agents/reviewer/AGENTS.md",
    });

    await expect(
      saveTeamParticipant({
        workspaceId: "w1",
        name: "reviewer",
        prompt: "# Reviewer again",
      }),
    ).rejects.toMatchObject({ code: "DUPLICATE_MEMBER" });

    // Renaming onto a sibling's name is refused too, and keeps the row intact.
    const analyst = await saveTeamParticipant({
      workspaceId: "w1",
      name: "Analyst",
      prompt: "# Analyst",
    });
    await expect(
      saveTeamParticipant({
        id: analyst,
        workspaceId: "w1",
        name: "Reviewer",
        prompt: "# Analyst",
      }),
    ).rejects.toMatchObject({ code: "DUPLICATE_MEMBER" });
    expect(
      (await listTeamParticipants("w1")).map((row) => row.name).sort(),
    ).toEqual(["Analyst", "Reviewer"]);
  });

  it("removes a member", async () => {
    const id = await add("w1", "Synthesizer");
    await deleteTeamParticipant(id);
    expect(await listTeamParticipants("w1")).toEqual([]);
  });
});
