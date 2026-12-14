import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import WorkspaceTeamPanel from "../WorkspaceTeamPanel";

const { rows, enable, remove, openModal, addStarterTeam, updateWorkspace } =
  vi.hoisted(() => ({
    rows: [],
    enable: vi.fn(),
    remove: vi.fn(),
    openModal: vi.fn(),
    addStarterTeam: vi.fn(),
    updateWorkspace: vi.fn(),
  }));

vi.mock("../../../db/workspaceDb", () => ({
  useTeamParticipantsFor: () => rows,
  setTeamParticipantEnabled: enable,
  deleteTeamParticipant: remove,
  updateWorkspace,
  useWorkspaceList: () => workspaceRows.rows,
}));

vi.mock("../../../hooks/useTeamRound", () => ({
  TEAM_RUN_EVENT: "chatai:team-run",
  TEAM_STIMULUS_EVENT: "chatai:team-stimulus",
  TEAM_STOP_EVENT: "chatai:team-stop",
  teamAutoEnabled: () => true,
  setTeamAutoEnabled: vi.fn(),
}));

vi.mock("../../../team/actions", () => ({
  addStarterTeam,
}));

const roundSnapshot = { running: false, turn: 0, speaker: null };
const workspaceRows = {
  rows: [{ id: "w1", name: "Workspace", teamLanguage: "auto" }],
};

vi.mock("../../../team/roundStore", () => ({
  getTeamRound: () => roundSnapshot,
  subscribeTeamRound: () => () => {},
}));

vi.mock("../../../modals/ModalContext", () => ({
  useModal: () => ({ openModal }),
}));

const member = (overrides = {}) => ({
  id: "p1",
  workspaceId: "w1",
  slug: "note-taker",
  name: "Note-taker",
  prompt: "# Note-taker\n\nKeeps the protocol.",
  sourcePath: "/agents/note-taker/AGENTS.md",
  enabled: true,
  createdAt: 0,
  lastModified: 0,
  ...overrides,
});

describe("WorkspaceTeamPanel", () => {
  it("offers the starter team when the workspace has none", () => {
    rows.length = 0;
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} conversationId="c1" />);

    expect(screen.getByText(/No team yet/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /starter team/i }));
    expect(addStarterTeam).toHaveBeenCalledWith("w1", "en");
    expect(screen.getByRole("button", { name: /^Run$/ })).toBeDisabled();
  });

  it("lists the members with their role and file", () => {
    rows.length = 0;
    rows.push(member());
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    expect(screen.getByText("Note-taker")).toBeInTheDocument();
    expect(screen.getByText("Keeps the protocol.")).toBeInTheDocument();
    expect(
      screen.getByText("/agents/note-taker/AGENTS.md"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Run$/ })).toBeEnabled();
  });

  it("toggles a member and opens the edit dialog", () => {
    rows.length = 0;
    rows.push(member());
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    fireEvent.click(
      screen.getByRole("switch", { name: "Enable Note-taker" }),
    );
    expect(enable).toHaveBeenCalledWith("p1", false);

    fireEvent.click(screen.getByRole("button", { name: "Edit Note-taker" }));
    expect(openModal).toHaveBeenCalledWith("teamMember", {
      workspaceId: "w1",
      participant: expect.objectContaining({ id: "p1" }),
    });
  });

  it("pauses the whole team without changing a member's own switch", () => {
    rows.length = 0;
    rows.push(member());
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto" },
    ];
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Team active" }));
    expect(updateWorkspace).toHaveBeenCalledWith("w1", {
      teamEnabled: false,
    });
    expect(enable).not.toHaveBeenCalled();
  });

  it("disables Run while the team is paused", () => {
    rows.length = 0;
    rows.push(member());
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamEnabled: false, teamLanguage: "auto" },
    ];
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    expect(screen.getByRole("button", { name: /^Run$/ })).toBeDisabled();
    expect(screen.getByText(/Team paused/)).toBeInTheDocument();
  });

  it("asks the team to react to the conversation as it stands", () => {
    rows.length = 0;
    rows.push(member());
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto" },
    ];
    const received = [];
    const listener = () => received.push("stimulus");
    window.addEventListener("chatai:team-stimulus", listener);
    try {
      render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);
      fireEvent.click(screen.getByRole("button", { name: /^React$/ }));
      expect(received).toHaveLength(1);
    } finally {
      window.removeEventListener("chatai:team-stimulus", listener);
    }
  });

  it("opens the suggestion dialog for the first workspace", () => {
    rows.length = 0;
    rows.push(member());
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} conversationId="c1" />);

    fireEvent.click(
      screen.getByRole("button", { name: /Suggest team members/i }),
    );
    expect(openModal).toHaveBeenCalledWith("teamSuggest", {
      workspaceId: "w1",
      conversationId: "c1",
    });
  });
});
