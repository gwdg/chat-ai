import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { db } from "../index";
import {
  deleteTeamParticipant,
  listEnabledTeamParticipants,
  listTeamParticipants,
  saveTeamParticipant,
  setTeamParticipantEnabled,
} from "../workspaceDb";

const reset = async () => {
  await db.workspace_participants.clear();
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
    await add("w1", "Analyst");
    await add("w1", "Analyst");
    await add("w2", "Analyst");

    const w1 = await listTeamParticipants("w1");
    const w2 = await listTeamParticipants("w2");
    expect(w1.map((member) => member.slug)).toEqual(["analyst", "analyst-2"]);
    expect(w2.map((member) => member.slug)).toEqual(["analyst"]);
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

  it("removes a member", async () => {
    const id = await add("w1", "Synthesizer");
    await deleteTeamParticipant(id);
    expect(await listTeamParticipants("w1")).toEqual([]);
  });
});
