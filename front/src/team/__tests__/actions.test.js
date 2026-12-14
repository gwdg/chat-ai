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
  addPersonalityTeam,
  addStarterTeam,
  addSuggestedTeam,
  removeTeamMember,
} from "../actions";
import { starterTeamFor } from "../starterTeam";

beforeEach(() => {
  write.mockClear();
  remove.mockClear();
  saveTeamParticipant.mockReset();
  saveTeamParticipant.mockResolvedValue("member-id");
  deleteTeamParticipant.mockClear();
  listTeamParticipants.mockReset();
});

describe("addStarterTeam", () => {
  it("adds only the roles the team does not have yet", async () => {
    listTeamParticipants.mockResolvedValue([
      { slug: "note-taker" },
      { slug: "librarian" },
    ]);

    await expect(addStarterTeam("w1", "en", "teaching")).resolves.toEqual({
      added: 3,
      skipped: 2,
    });
    expect(saveTeamParticipant.mock.calls.map(([row]) => row.name)).toEqual([
      "Tutor",
      "Writer",
      "Designer",
    ]);
  });

  it("skips a hand-added role by its name, not only its slug", async () => {
    listTeamParticipants.mockResolvedValue([
      { slug: "note-taker-2", name: "Note-taker" },
    ]);

    await expect(addStarterTeam("w1", "en", "science")).resolves.toEqual({
      added: 7,
      skipped: 1,
    });
  });

  it("keeps adding the rest when the database refuses one role", async () => {
    listTeamParticipants.mockResolvedValue([{ slug: "x", name: "Someone else" }]);
    saveTeamParticipant.mockImplementation(async (row) => {
      if (row.name === "Tutor") {
        const error = new Error("duplicate");
        error.code = "DUPLICATE_MEMBER";
        throw error;
      }
      return "member-id";
    });

    await expect(addStarterTeam("w1", "en", "teaching")).resolves.toEqual({
      added: 4,
      skipped: 1,
    });
  });

  it("leaves a complete bundle alone and touches no file", async () => {
    listTeamParticipants.mockResolvedValue(
      starterTeamFor("en", "data").map((member) => ({ slug: member.slug })),
    );

    await expect(addStarterTeam("w1", "en", "data")).resolves.toEqual({
      added: 0,
      skipped: 5,
    });
    expect(write).not.toHaveBeenCalled();
    expect(saveTeamParticipant).not.toHaveBeenCalled();
  });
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

describe("addPersonalityTeam", () => {
  it("adds the named teammates the team does not have", async () => {
    listTeamParticipants.mockResolvedValue([{ slug: "timo", name: "Timo" }]);

    await expect(
      addPersonalityTeam("w1", [
        {
          slug: "timo",
          name: "Timo",
          need: "research",
          role: "Reviews proposals.",
          prompt: "# Timo",
        },
        {
          slug: "lena",
          name: "Lena",
          need: "research",
          role: "Checks the data.",
          prompt: "# Lena",
        },
      ]),
    ).resolves.toEqual({ added: 1, skipped: 1 });
    expect(saveTeamParticipant.mock.calls[0][0].name).toBe("Lena");
    expect(write).toHaveBeenCalledWith(
      "/agents/lena/AGENTS.md",
      "# Lena",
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
