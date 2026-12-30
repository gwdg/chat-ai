import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import WorkspaceSettings from "../WorkspaceSettings";

const agentMocks = vi.hoisted(() => ({
  agent: true,
  memories: true,
  updateWorkspace: vi.fn(async () => {}),
  userSettings: {
    memories: [
      { text: "work note", groupId: "work" },
      { text: "other note", groupId: "default" },
    ],
    memory_groups: [{ id: "work", name: "Work" }],
    default_memory_group: "default",
  },
}));

vi.mock("../../../apis/agentEndpoints", () => ({
  isAgentEnabled: () => agentMocks.agent,
}));
vi.mock("../../../config/deployment", async (importOriginal) => ({
  ...(await importOriginal()),
  isFeatureEnabled: (name) =>
    name === "memories" ? agentMocks.memories : true,
}));
vi.mock("../../../db/workspaceDb", () => ({
  updateWorkspace: (...args) => agentMocks.updateWorkspace(...args),
}));
vi.mock("react-redux", () => ({
  useSelector: (selector) => selector({ user_settings: agentMocks.userSettings }),
}));

const localState = {
  settings: {
    tools: {},
    max_tool_calls: 10,
  },
};

beforeEach(() => {
  agentMocks.agent = true;
  agentMocks.memories = true;
  agentMocks.updateWorkspace.mockClear();
});

describe("WorkspaceSettings", () => {
  it("keeps only the tool limit in the Local agent section", () => {
    render(
      <WorkspaceSettings
        localState={localState}
        setLocalState={vi.fn()}
      />,
    );

    expect(screen.getByText("Local agent")).toBeInTheDocument();
    expect(
      screen.getByText("Limit tool calls per response"),
    ).toBeInTheDocument();
    // The Browser agent is the default workflow and writing lives under Access storage.
    expect(
      screen.queryByRole("button", { name: /browser agent/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /allow write/i }),
    ).not.toBeInTheDocument();
  });

  it("hides the tool limit without agent mode", () => {
    agentMocks.agent = false;
    render(
      <WorkspaceSettings
        localState={localState}
        setLocalState={vi.fn()}
      />,
    );

    expect(screen.getByText("Local agent")).toBeInTheDocument();
    expect(
      screen.queryByText("Limit tool calls per response"),
    ).not.toBeInTheDocument();
  });

  it("assigns a memory group to each attached workspace", async () => {
    render(
      <WorkspaceSettings
        localState={localState}
        setLocalState={vi.fn()}
        workspaces={[
          { id: "w1", name: "Research", memoryGroupId: "work" },
          { id: "w2", name: "Teaching" },
        ]}
      />,
    );

    const first = screen.getByRole("combobox", {
      name: "Memory group for Research",
    });
    const second = screen.getByRole("combobox", {
      name: "Memory group for Teaching",
    });
    expect(first).toHaveValue("work");
    expect(second).toHaveValue("default");
    expect(
      screen.getByText("New chats in this workspace inherit this memory group unless they choose their own group."),
    ).toBeInTheDocument();

    fireEvent.change(second, { target: { value: "work" } });
    await waitFor(() =>
      expect(agentMocks.updateWorkspace).toHaveBeenCalledWith("w2", {
        memoryGroupId: "work",
      }),
    );
  });

  it("hides the workspace memory group control when memories are disabled", () => {
    agentMocks.memories = false;
    render(
      <WorkspaceSettings
        localState={localState}
        setLocalState={vi.fn()}
        workspaces={[{ id: "w1", name: "Research" }]}
      />,
    );

    expect(screen.queryByText("Memory")).not.toBeInTheDocument();
  });
});
