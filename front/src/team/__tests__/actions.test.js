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

const write = vi.fn(async () => {});
const remove = vi.fn(async () => {});

vi.mock("../../workspace/workspaceRoot", () => ({
  createWorkspaceRootProvider: () => ({
    connect: async () => {},
    close: () => {},
    write,
    remove,
  }),
}));

vi.mock("../../workspace/bytes", () => ({
  streamOf: (text) => text,
}));

import {
  addCatalogueEntries,
  addSuggestedTeam,
  removeTeamMember,
} from "../actions";

beforeEach(() => {
  write.mockClear();
  remove.mockClear();
  saveTeamParticipant.mockReset();
  saveTeamParticipant.mockResolvedValue("member-id");
  deleteTeamParticipant.mockClear();
  listTeamParticipants.mockReset();
});

describe("addSuggestedTeam", () => {
  it("skips a suggestion the team already has, by name or by file", async () => {
    listTeamParticipants.mockResolvedValue([
      { name: "Reviewer", sourcePath: "/agents/reviewer/AGENTS.md" },
    ]);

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
    listTeamParticipants.mockResolvedValue([
      { name: "Reviewer", sourcePath: "/agents/reviewer/AGENTS.md" },
    ]);

    await expect(
      addSuggestedTeam("w1", [{ name: "Reviewer", prompt: "# Reviewer" }]),
    ).resolves.toEqual({ added: 0, skipped: 1 });
    expect(write).not.toHaveBeenCalled();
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
    expect(write).toHaveBeenCalledWith(
      "/agents/yoda/AGENTS.md",
      "# Master Yoda",
      { overwrite: true },
    );
  });
});

describe("removeTeamMember", () => {
  it("removes the row and the AGENTS.md file", async () => {
    listTeamParticipants.mockResolvedValue([]);

    await removeTeamMember({
      id: "p1",
      workspaceId: "w1",
      sourcePath: "/agents/reviewer/AGENTS.md",
    });

    expect(deleteTeamParticipant).toHaveBeenCalledWith("p1");
    expect(remove).toHaveBeenCalledWith("/agents/reviewer/AGENTS.md", {
      recursive: false,
    });
  });

  it("keeps a file another member still points at", async () => {
    listTeamParticipants.mockResolvedValue([
      { id: "p2", sourcePath: "/agents/reviewer/AGENTS.md" },
    ]);

    await removeTeamMember({
      id: "p1",
      workspaceId: "w1",
      sourcePath: "/agents/reviewer/AGENTS.md",
    });

    expect(deleteTeamParticipant).toHaveBeenCalledWith("p1");
    expect(remove).not.toHaveBeenCalled();
  });

  it("deletes no file for an inline member", async () => {
    await removeTeamMember({ id: "p1", workspaceId: "w1", sourcePath: null });

    expect(deleteTeamParticipant).toHaveBeenCalledWith("p1");
    expect(listTeamParticipants).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });
});
