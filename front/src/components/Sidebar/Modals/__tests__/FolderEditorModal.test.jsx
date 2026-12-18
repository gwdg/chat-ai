import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import FolderEditorModal from "../FolderEditorModal";

const mocks = vi.hoisted(() => ({
  createFolder: vi.fn(async () => "folder-new"),
  renameFolder: vi.fn(async () => {}),
  setFolderColor: vi.fn(async () => {}),
  setFolderIcon: vi.fn(async () => {}),
  setFolderMemoryGroup: vi.fn(async () => {}),
  memories: true,
  userSettings: {
    memories: [
      { text: "work note", groupId: "work" },
      { text: "plain note", groupId: "default" },
    ],
    memory_groups: [{ id: "work", name: "Work" }],
    default_memory_group: "default",
  },
}));

vi.mock("../../../../db", () => ({
  createFolder: mocks.createFolder,
  renameFolder: mocks.renameFolder,
  setFolderColor: mocks.setFolderColor,
  setFolderIcon: mocks.setFolderIcon,
  setFolderMemoryGroup: mocks.setFolderMemoryGroup,
}));
vi.mock("../../../../config/deployment", async (importOriginal) => ({
  ...(await importOriginal()),
  isFeatureEnabled: (name) => (name === "memories" ? mocks.memories : true),
}));
vi.mock("react-redux", () => ({
  useSelector: (selector) => selector({ user_settings: mocks.userSettings }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.memories = true;
});

describe("FolderEditorModal memory group", () => {
  it("creates a topic with the chosen memory group", async () => {
    render(
      <FolderEditorModal
        isOpen
        onClose={vi.fn()}
        mode="create"
      />,
    );

    fireEvent.change(screen.getByPlaceholderText(/topic|thema/i), {
      target: { value: "Project" },
    });
    const group = screen.getByRole("combobox", {
      name: /memory group|erinnerungsgruppe/i,
    });
    expect(
      screen.getByText(
        /New chats in this topic inherit this memory group|Neue Chats in diesem Thema erben/i,
      ),
    ).toBeInTheDocument();
    fireEvent.change(group, { target: { value: "work" } });
    fireEvent.click(screen.getByRole("button", { name: /create|erstellen/i }));

    await waitFor(() =>
      expect(mocks.createFolder).toHaveBeenCalledWith(
        "Project",
        expect.objectContaining({ memoryGroupId: "work" }),
      ),
    );
  });

  it("updates the stored memory group when editing a topic", async () => {
    render(
      <FolderEditorModal
        isOpen
        onClose={vi.fn()}
        mode="rename"
        folderId="folder-1"
        initialName="Project"
        initialMemoryGroupId="work"
      />,
    );

    const group = screen.getByRole("combobox", {
      name: /memory group|erinnerungsgruppe/i,
    });
    expect(group).toHaveValue("work");
    fireEvent.change(group, { target: { value: "default" } });
    fireEvent.click(screen.getByRole("button", { name: /save|speichern/i }));

    await waitFor(() =>
      expect(mocks.setFolderMemoryGroup).toHaveBeenCalledWith(
        "folder-1",
        "default",
      ),
    );
  });

  it("hides the control when memories are disabled", () => {
    mocks.memories = false;
    render(
      <FolderEditorModal isOpen onClose={vi.fn()} mode="create" />,
    );
    expect(
      screen.queryByRole("combobox", {
        name: /memory group|erinnerungsgruppe/i,
      }),
    ).not.toBeInTheDocument();
  });
});
