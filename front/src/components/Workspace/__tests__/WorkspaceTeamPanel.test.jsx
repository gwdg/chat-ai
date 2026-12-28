import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import WorkspaceTeamPanel from "../WorkspaceTeamPanel";

const {
  rows,
  enable,
  removeTeamMember,
  openModal,
  updateWorkspace,
} = vi.hoisted(() => ({
  rows: [],
  enable: vi.fn(),
  removeTeamMember: vi.fn(async () => {}),
  openModal: vi.fn(),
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
  TEAM_MEMBER_RUN_EVENT: "chatai:team-member-run",
  TEAM_MEMBER_SUGGEST_EVENT: "chatai:team-member-suggest",
  TEAM_CONSULTATION_EVENT: "chatai:team-consultation",
  TEAM_STOP_EVENT: "chatai:team-stop",
}));

vi.mock("../../../team/actions", () => ({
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
  it("offers the catalogue when the workspace has none", () => {
    rows.length = 0;
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto" },
    ];
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} conversationId="c1" />);

    expect(screen.getByText(/No team yet/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add teammates/i }));
    expect(openModal).toHaveBeenCalledWith("teamCatalogue", {
      workspaceId: "w1",
      conversationId: "c1",
      modelsData: [],
      taken: [],
      initialTab: "catalogue",
    });
    expect(screen.getByRole("button", { name: /^Run now$/ })).toBeDisabled();
  });

  it("lists the members with their role", () => {
    rows.length = 0;
    rows.push(member());
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    expect(screen.getByText("Note-taker")).toBeInTheDocument();
    expect(screen.getByText("Keeps the protocol.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Run now$/ })).toBeEnabled();
  });

  it("marks a member that uses an external model with a warning triangle", () => {
    rows.length = 0;
    rows.push(member({ model: "external-model" }));
    render(
      <WorkspaceTeamPanel
        workspaceIds={["w1"]}
        modelsData={[
          { id: "external-model", name: "External Model", external: true },
        ]}
      />,
    );

    expect(
      screen.getByLabelText(/uses an external model/i),
    ).toBeInTheDocument();
    expect(
      document.querySelector('[data-guide="team-member-external-note-taker"]'),
    ).toBeInTheDocument();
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

  it("asks one member to reply from its play button", () => {
    rows.length = 0;
    rows.push(member());
    const received = [];
    const listener = (event) => received.push(event.detail.slug);
    window.addEventListener("chatai:team-member-run", listener);
    try {
      render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);
      const button = screen.getByRole("button", { name: "Ask Note-taker to reply" });
      expect(button.className).toContain("text-info");
      const suggest = screen.getByRole("button", {
        name: "Ask Note-taker to suggest a reply",
      });
      const toggle = screen.getByRole("switch", { name: "Enable Note-taker" });
      expect(
        button.compareDocumentPosition(suggest) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        suggest.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      const row = document.querySelector('[data-guide="team-member-note-taker"]');
      expect(row.style.backgroundColor).not.toBe("");
      fireEvent.click(button);
      expect(received).toEqual(["note-taker"]);
    } finally {
      window.removeEventListener("chatai:team-member-run", listener);
    }
  });

  it("asks a character to suggest a reply from its lightbulb button", () => {
    rows.length = 0;
    rows.push(member());
    const received = [];
    const listener = (event) => received.push(event.detail.slug);
    window.addEventListener("chatai:team-member-suggest", listener);
    try {
      render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);
      fireEvent.click(
        screen.getByRole("button", {
          name: "Ask Note-taker to suggest a reply",
        }),
      );
      expect(received).toEqual(["note-taker"]);
    } finally {
      window.removeEventListener("chatai:team-member-suggest", listener);
    }
  });

  it("requests on-demand consultation modes from the team panel", () => {
    rows.length = 0;
    rows.push(member());
    const received = [];
    const listener = (event) => received.push(event.detail.mode);
    window.addEventListener("chatai:team-consultation", listener);
    try {
      render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);
      fireEvent.click(screen.getByRole("button", { name: /Challenge/i }));
      fireEvent.click(screen.getByRole("button", { name: /Second opinion/i }));
      fireEvent.click(screen.getByRole("button", { name: /Decision brief/i }));
      expect(received).toEqual(["dissent", "second-opinion", "brief"]);
    } finally {
      window.removeEventListener("chatai:team-consultation", listener);
    }
  });

  it("keeps the manual lightbulb even when automatic suggestions are off", () => {
    rows.length = 0;
    rows.push(member());
    workspaceRows.rows = [
      {
        id: "w1",
        name: "Workspace",
        teamLanguage: "auto",
        teamSuggestReplies: false,
      },
    ];
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);
    expect(
      screen.getByRole("button", {
        name: "Ask Note-taker to suggest a reply",
      }),
    ).toBeInTheDocument();
    workspaceRows.rows = [{ id: "w1", name: "Workspace", teamLanguage: "auto" }];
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

  it("shares team output with the chat model by default and can turn it off", () => {
    rows.length = 0;
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto" },
    ];
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} conversationId="c1" />);

    const share = screen.getByRole("checkbox", {
      name: /Share team output with the chat model/i,
    });
    expect(share).toBeChecked();
    fireEvent.click(share);
    expect(updateWorkspace).toHaveBeenCalledWith("w1", {
      teamShareOutput: false,
    });

    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto", teamShareOutput: false },
    ];
    const { unmount } = render(
      <WorkspaceTeamPanel workspaceIds={["w1"]} conversationId="c1" />,
    );
    expect(
      screen.getAllByRole("checkbox", {
        name: /Share team output with the chat model/i,
      }).at(-1),
    ).not.toBeChecked();
    unmount();
  });

  it("puts the suggest-replies toggle below sharing and can turn it off", () => {
    rows.length = 0;
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto" },
    ];
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} conversationId="c1" />);

    const share = screen.getByRole("checkbox", {
      name: /Share team output with the chat model/i,
    });
    const suggest = screen.getByRole("checkbox", {
      name: /Suggest replies for characters/i,
    });
    expect(suggest).toBeChecked();
    expect(
      share.compareDocumentPosition(suggest) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(suggest);
    expect(updateWorkspace).toHaveBeenCalledWith("w1", {
      teamSuggestReplies: false,
    });
  });

  it("uses Team active as the only switch and has no per-chat auto toggle", () => {
    rows.length = 0;
    rows.push(member());
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto" },
    ];
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} conversationId="c1" />);

    expect(screen.getByRole("checkbox", { name: "Team active" })).toBeChecked();
    expect(
      screen.queryByRole("checkbox", { name: /Answers after each message/i }),
    ).not.toBeInTheDocument();
  });

  it("opens the catalogue with the names already taken", () => {
    rows.length = 0;
    rows.push(member());
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    fireEvent.click(screen.getByRole("button", { name: /Add teammates/i }));
    expect(openModal).toHaveBeenCalledWith("teamCatalogue", {
      workspaceId: "w1",
      conversationId: undefined,
      modelsData: [],
      taken: expect.arrayContaining(["note-taker", "Note-taker".toLowerCase()]),
      initialTab: "catalogue",
    });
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

  it("sets the discussion paradigm on the workspace and shows its hint", () => {
    rows.length = 0;
    rows.push(member());
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto" },
    ];
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);

    const paradigm = screen.getByRole("combobox", {
      name: /Discussion paradigm/i,
    });
    expect(paradigm).toHaveValue("memory");
    expect(
      screen.getByText(/chair picks who speaks next/i),
    ).toBeInTheDocument();

    fireEvent.change(paradigm, { target: { value: "report" } });
    expect(updateWorkspace).toHaveBeenCalledWith("w1", {
      teamDiscussionParadigm: "report",
    });

    workspaceRows.rows = [
      {
        id: "w1",
        name: "Workspace",
        teamLanguage: "auto",
        teamDiscussionParadigm: "report",
      },
    ];
    const { unmount } = render(<WorkspaceTeamPanel workspaceIds={["w1"]} />);
    expect(
      screen.getAllByRole("combobox", { name: /Discussion paradigm/i }).at(-1),
    ).toHaveValue("report");
    expect(
      screen.getAllByText(/without chair calls/i).length,
    ).toBeGreaterThan(0);
    unmount();
    workspaceRows.rows = [
      { id: "w1", name: "Workspace", teamLanguage: "auto" },
    ];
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

  it("keeps Add teammates as the only entry point to the add dialog", () => {
    rows.length = 0;
    rows.push(member());
    render(<WorkspaceTeamPanel workspaceIds={["w1"]} conversationId="c1" />);

    expect(
      screen.queryByRole("button", { name: /Suggest team members/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Add a team member/i }),
    ).not.toBeInTheDocument();
    expect(document.querySelector('[data-guide="team-suggest"]')).toBeNull();
    expect(document.querySelector('[data-guide="team-add"]')).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Add teammates/i }));
    expect(openModal).toHaveBeenCalledWith("teamCatalogue", {
      workspaceId: "w1",
      conversationId: "c1",
      modelsData: [],
      taken: expect.arrayContaining(["note-taker", "Note-taker".toLowerCase()]),
      initialTab: "catalogue",
    });
  });
});
