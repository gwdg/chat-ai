import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import MemoryModeContainer from "../MemoryModeContainer";

const features = vi.hoisted(() => ({
  memories: true,
  memoryGroups: [],
  memoriesList: [],
  workspaceLinks: [],
  workspaces: [],
  folders: [],
}));
vi.mock("../../../config/deployment", async (importOriginal) => ({
  ...(await importOriginal()),
  isFeatureEnabled: (name) =>
    name === "memories" ? features.memories : true,
}));

const openModal = vi.fn();
vi.mock("react-redux", () => ({
  useSelector: (selector) =>
    selector({
      user_settings: {
        memories: features.memoriesList,
        memory_groups: features.memoryGroups,
        default_memory_group: "default",
        memory_mode: 1,
      },
      interface_settings: {},
    }),
}));
vi.mock("../../../db/workspaceDb", () => ({
  useChatWorkspaces: () => features.workspaceLinks,
  useWorkspaceList: () => features.workspaces,
}));
vi.mock("../../../db", () => ({
  useFolderList: () => features.folders,
}));
vi.mock("../../../modals/ModalContext", () => ({
  useModal: () => ({ openModal }),
}));
vi.mock("../../../hooks/useExperience", () => ({
  useExperience: () => ({ level: "advanced" }),
}));

const localState = { settings: { memory_mode_override: "default" } };

afterEach(() => {
  features.memories = true;
  features.memoryGroups = [];
  features.memoriesList = [];
  features.workspaceLinks = [];
  features.workspaces = [];
  features.folders = [];
});

describe("MemoryModeContainer", () => {
  it("renders nothing when the deployment disables memories", () => {
    features.memories = false;
    const { container } = render(
      <MemoryModeContainer localState={localState} setLocalState={vi.fn()} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("updates the conversation memory override", () => {
    const setLocalState = vi.fn((updater) => updater(localState));
    render(
      <MemoryModeContainer localState={localState} setLocalState={setLocalState} />,
    );

    const recall = screen.getByRole("button", { name: /recall/i });
    fireEvent.click(recall);
    expect(setLocalState).toHaveBeenCalled();
    expect(setLocalState.mock.results[0].value.settings.memory_mode_override).toBe(1);
  });

  it("opens the memory help modal", () => {
    render(
      <MemoryModeContainer localState={localState} setLocalState={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /memory mode|conversation/i }));
    expect(openModal).toHaveBeenCalledWith("helpMemory");
  });

  it("preselects the memory group assigned to an attached workspace", () => {
    features.memoryGroups = [{ id: "work", name: "Work" }];
    features.memoriesList = [
      { text: "work note", groupId: "work" },
      { text: "other note", groupId: "other" },
    ];
    features.workspaceLinks = [{ workspaceId: "w1" }];
    features.workspaces = [
      { id: "w1", name: "Research", memoryGroupId: "work" },
    ];
    const state = {
      id: "chat-1",
      settings: { memory_mode_override: "default", memory_group_override: "default" },
    };
    render(
      <MemoryModeContainer localState={state} setLocalState={vi.fn()} />,
    );

    const select = screen.getByRole("combobox", { name: /memory group/i });
    expect(select).toHaveValue("default");
    expect(
      screen.getByRole("option", { name: /Workspace Research \(Work\) \(1\)/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/follows the memory group of workspace “Research” \(Work\)/),
    ).toBeInTheDocument();
  });

  it("preselects the memory group assigned to the chat's topic", () => {
    features.memoryGroups = [{ id: "work", name: "Work" }];
    features.memoriesList = [{ text: "work note", groupId: "work" }];
    features.folders = [
      { id: "f1", name: "Project", memoryGroupId: "work" },
    ];
    const state = {
      id: "chat-1",
      folderId: "f1",
      settings: { memory_mode_override: "default", memory_group_override: "default" },
    };
    render(
      <MemoryModeContainer localState={state} setLocalState={vi.fn()} />,
    );

    expect(
      screen.getByRole("option", { name: /Topic Project \(Work\) \(1\)/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/follows the memory group of topic “Project” \(Work\)/),
    ).toBeInTheDocument();
  });

  it("lets the chat override the workspace group", () => {
    features.memoryGroups = [
      { id: "work", name: "Work" },
      { id: "private", name: "Private" },
    ];
    features.workspaceLinks = [{ workspaceId: "w1" }];
    features.workspaces = [
      { id: "w1", name: "Research", memoryGroupId: "work" },
    ];
    const state = {
      id: "chat-1",
      settings: { memory_mode_override: "default", memory_group_override: "default" },
    };
    const setLocalState = vi.fn((updater) => updater(state));
    render(
      <MemoryModeContainer localState={state} setLocalState={setLocalState} />,
    );

    fireEvent.change(screen.getByRole("combobox", { name: /memory group/i }), {
      target: { value: "private" },
    });
    expect(setLocalState).toHaveBeenCalled();
    expect(
      setLocalState.mock.results[0].value.settings.memory_group_override,
    ).toBe("private");
  });
});
