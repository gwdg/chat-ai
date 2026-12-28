import { beforeEach, describe, expect, it, vi } from "vitest";

const { listTeamParticipants, saveTeamParticipant, deleteTeamParticipant } =
  vi.hoisted(() => ({
    listTeamParticipants: vi.fn(),
    saveTeamParticipant: vi.fn(async () => "member-id"),
    deleteTeamParticipant: vi.fn(async () => {}),
  }));

vi.mock("../../db/workspaceDb", () => ({
  listTeamParticipants,
  saveTeamParticipant,
  deleteTeamParticipant,
  DuplicateTeamMemberError: class DuplicateTeamMemberError extends Error {},
}));


import {
  addCatalogueEntries,
  addSuggestedTeam,
  removeTeamMember,
} from "../actions";

beforeEach(() => {
  saveTeamParticipant.mockReset();
  saveTeamParticipant.mockResolvedValue("member-id");
  deleteTeamParticipant.mockClear();
  listTeamParticipants.mockReset();
});

describe("addSuggestedTeam", () => {
  it("skips a suggestion the team already has, by name or by file", async () => {
    listTeamParticipants.mockResolvedValue([{ name: "Reviewer" }]);

    await expect(
      addSuggestedTeam("w1", [
        { name: "reviewer", prompt: "# Reviewer" },
        { name: "Note-taker", prompt: "# Note-taker" },
      ]),
    ).resolves.toEqual({ added: 1, skipped: 1 });

    expect(saveTeamParticipant).toHaveBeenCalledTimes(1);
    expect(saveTeamParticipant.mock.calls[0][0].name).toBe("Note-taker");
  });

  it("does not touch a file when every candidate is already there", async () => {
    listTeamParticipants.mockResolvedValue([{ name: "Reviewer" }]);

    await expect(
      addSuggestedTeam("w1", [{ name: "Reviewer", prompt: "# Reviewer" }]),
    ).resolves.toEqual({ added: 0, skipped: 1 });
    expect(saveTeamParticipant).not.toHaveBeenCalled();
  });
});

describe("addCatalogueEntries", () => {
  it("adds the catalogue entries the team does not have", async () => {
    listTeamParticipants.mockResolvedValue([{ slug: "timo", name: "Timo" }]);

    await expect(
      addCatalogueEntries("w1", [
        {
          id: "timo",
          name: "Timo",
          types: ["advisory"],
          role: "Reviews proposals.",
          tags: ["proposal"],
          prompt: "# Timo",
        },
        {
          id: "yoda",
          name: "Master Yoda",
          types: ["characters"],
          role: "Teaches.",
          tags: ["mentor"],
          prompt: "# Master Yoda",
        },
      ]),
    ).resolves.toEqual({ added: 1, skipped: 1 });
    expect(saveTeamParticipant.mock.calls[0][0].name).toBe("Master Yoda");
  });
});

describe("removeTeamMember", () => {
  it("deletes the row and nothing else", async () => {
    await removeTeamMember({ id: "p1", workspaceId: "w1" });

    expect(deleteTeamParticipant).toHaveBeenCalledWith("p1");
    expect(listTeamParticipants).not.toHaveBeenCalled();
  });
});
