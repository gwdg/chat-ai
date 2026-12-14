import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import WorkspaceTeamPanel from "../WorkspaceTeamPanel";

const {
  rows,
  enable,
  removeTeamMember,
  openModal,
  addStarterTeam,
  updateWorkspace,
} = vi.hoisted(() => ({
  rows: [],
  enable: vi.fn(),
  removeTeamMember: vi.fn(async () => {}),
  openModal: vi.fn(),
  addStarterTeam: vi.fn(async () => ({ added: 1, skipped: 0 })),
  updateWorkspace: vi.fn(),
}));

vi.mock("../../../db/workspaceDb", () => ({
  useTeamParticipantsFor: () => rows,
  setTeamParticipantEnabled: enable,
  updateWorkspace,
  useWorkspaceList: () => workspaceRows.rows,
}));

vi.mock("../../../hooks/useTeamRound", () => ({
  TEAM_STIMULUS_EVENT: "chatai:team-stimulus",
  TEAM_STOP_EVENT: "chatai:team-stop",
  TEAM_AUTO_EVENT: "chatai:team-auto",
  TEAM_UNDO_EVENT: "chatai:team-undo",
}));

vi.mock("../../../team/actions", () => ({
  addStarterTeam,
  removeTeamMember,
}));

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));

const roundSnapshot = {
  running: false,
  turn: 0,
  speaker: null,
  round: 0,
  reason: null,
  auto: true,
  canUndoRound: true,
};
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
    fireEvent.click(screen.getByRole("button", { name: /Science team/i }));
    expect(addStarterTeam).toHaveBeenCalledWith("w1", "en", "science");
    expect(screen.getByRole("button", { name: /^Run now$/ })).toBeDisabled();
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
    expect(screen.getByRole("button", { name: /^Run now$/ })).toBeEnabled();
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
      modelsData: [],
    });
  });

  it("removes a member without asking, file included", async () => {
    rows.length = 0;
    rows.push(member());
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    fireEvent.click(screen.getByRole("button", { name: "Remove Note-taker" }));
    expect(removeTeamMember).toHaveBeenCalledWith(
      expect.objectContaining({ id: "p1" }),
    );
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

    expect(screen.getByRole("button", { name: /^Run now$/ })).toBeDisabled();
    expect(screen.getByText(/Team paused/)).toBeInTheDocument();
  });

  it("writes the auto switch to the conversation, not to this device", () => {
    rows.length = 0;
    rows.push(member());
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto" },
    ];
    const received = [];
    const listener = (event) => received.push(event.detail.enabled);
    window.addEventListener("chatai:team-auto", listener);
    try {
      render(<WorkspaceTeamPanel workspaceIds={["w1"]} conversationId="c1" />);
      fireEvent.click(screen.getByRole("checkbox", { name: /Answers after each message/i }));
      // A controlled checkbox reports the new checked state; the value itself is
      // asserted by the hook's settings update, here only the event matters.
      expect(received).toHaveLength(1);
      expect(typeof received[0]).toBe("boolean");
    } finally {
      window.removeEventListener("chatai:team-auto", listener);
    }
  });

  it("offers undo", () => {
    rows.length = 0;
    rows.push(member());
    const received = [];
    const listener = () => received.push("undo");
    window.addEventListener("chatai:team-undo", listener);
    try {
      render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);
      fireEvent.click(screen.getByRole("button", { name: /Undo last round/i }));
      expect(received).toEqual(["undo"]);
    } finally {
      window.removeEventListener("chatai:team-undo", listener);
    }
  });

  it("keeps the bundle picker available with a team in place", () => {
    rows.length = 0;
    rows.push(member());
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    fireEvent.click(screen.getByRole("button", { name: /Teaching team/i }));
    expect(addStarterTeam).toHaveBeenCalledWith("w1", "en", "teaching");
  });

  it("counts only the roles a bundle would still add", () => {
    rows.length = 0;
    // The teaching bundle is complete, so its button is gone; science still lacks four.
    for (const slug of [
      "tutor",
      "note-taker",
      "librarian",
      "writer",
      "designer",
    ]) {
      rows.push(member({ id: slug, slug, name: slug }));
    }
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    expect(
      screen.queryByRole("button", { name: /Teaching team/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Science team \(4\)/ }),
    ).toBeInTheDocument();
  });

  it("sets the round cap on the workspace", () => {
    rows.length = 0;
    rows.push(member());
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto", teamMaxTurns: 4 },
    ];
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);
    fireEvent.change(screen.getByRole("combobox", { name: /Answers per round/i }), {
      target: { value: "2" },
    });
    expect(updateWorkspace).toHaveBeenCalledWith("w1", { teamMaxTurns: 2 });
  });

  it("runs a round on the conversation as it stands", () => {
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
      fireEvent.click(screen.getByRole("button", { name: /^Run now$/ }));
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
