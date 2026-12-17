import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ProjectFilesPanel from "../ProjectFilesPanel";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  raw: vi.fn(),
  save: vi.fn(),
  transfer: vi.fn(),
  openModal: vi.fn(),
  confirmAction: vi.fn(),
}));

vi.mock("../../../modals/ModalContext", () => ({
  useModal: () => ({
    openModal: mocks.openModal,
    confirmAction: mocks.confirmAction,
  }),
}));

vi.mock("../../../apis/projectFiles", () => ({
  listProjectFiles: (...args) => mocks.list(...args),
  downloadProjectFileRaw: (...args) => mocks.raw(...args),
  saveProjectFileRaw: (...args) => mocks.save(...args),
  uploadProjectFile: vi.fn(),
  deleteProjectEntry: vi.fn(),
  createProjectFolder: vi.fn(),
  moveProjectEntry: vi.fn(),
  projectQuota: vi.fn(async () => null),
  projectTransfer: (...args) => mocks.transfer(...args),
}));

beforeEach(() => {
  mocks.list.mockReset();
  mocks.openModal.mockReset();
  mocks.confirmAction.mockReset();
  mocks.list.mockResolvedValue({
    entries: [
      { name: ".env", type: "file", size: 1 },
      { name: "README.md", type: "file", size: 1 },
    ],
  });
});

describe("ProjectFilesPanel", () => {
  it("shows a loading status while the listing is pending", () => {
    mocks.list.mockReturnValue(new Promise(() => {}));
    render(
      <ProjectFilesPanel agent={{ id: "a1", projectId: "project-1", workspaceRoot: "" }} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });

  it("hides dotfiles by default and exposes the toggle", async () => {
    render(
      <ProjectFilesPanel agent={{ id: "a1", projectId: "project-1", workspaceRoot: "" }} />,
    );

    await waitFor(() =>
      expect(mocks.list).toHaveBeenCalledWith("project-1", "", {
        hidden: false,
        limit: 201,
      }),
    );
    const toggle = screen.getByRole("checkbox", { name: "Hide dotfiles" });
    expect(toggle).toBeChecked();
    expect(await screen.findByText("README.md")).toBeInTheDocument();
    expect(screen.queryByText(".env")).not.toBeInTheDocument();

    fireEvent.click(toggle);

    expect(toggle).not.toBeChecked();
    expect(await screen.findByText(".env")).toBeInTheDocument();
    expect(mocks.list).toHaveBeenCalledTimes(1);
  });

  it("does not append a stale page after opening another folder", async () => {
    let resolveStale;
    const stale = new Promise((resolve) => {
      resolveStale = resolve;
    });
    mocks.list.mockImplementation(async (_project, path, options) => {
      if (path === "") {
        if (options.limit === 201) {
          return { entries: [{ name: "Folder", type: "dir" }], next: "cursor-1" };
        }
        if (options.cursor === "cursor-1") return stale;
        return { entries: [{ name: "Folder", type: "dir" }], next: "cursor-1" };
      }
      return { entries: [{ name: "Fresh file", type: "file", size: 1 }] };
    });

    const { container } = render(
      <ProjectFilesPanel agent={{ id: "a1", projectId: "project-1", workspaceRoot: "" }} />,
    );
    expect(await screen.findByRole("button", { name: "Folder" })).toBeInTheDocument();

    const scroller = container.querySelector(".min-h-0.flex-1.overflow-auto");
    fireEvent.scroll(scroller);
    await waitFor(() =>
      expect(mocks.list).toHaveBeenCalledWith("project-1", "", {
        hidden: true,
        limit: 200,
        cursor: "cursor-1",
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Folder" }));
    expect(await screen.findByText("Fresh file")).toBeInTheDocument();
    resolveStale({ entries: [{ name: "Stale file", type: "file", size: 1 }] });

    await waitFor(() => expect(screen.queryByText("Stale file")).toBeNull());
  });

  it("opens the shared entry modal for folders and moves", async () => {
    render(
      <ProjectFilesPanel agent={{ id: "a1", projectId: "project-1", workspaceRoot: "" }} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "New folder" }));
    expect(mocks.openModal).toHaveBeenCalledWith(
      "workspaceCreateEntry",
      expect.objectContaining({ kind: "dir" }),
    );

    fireEvent.click(await screen.findByRole("button", { name: "Move file" }));
    expect(mocks.openModal).toHaveBeenCalledWith(
      "workspaceCreateEntry",
      expect.objectContaining({
        allowPath: true,
        initialName: "README.md",
      }),
    );
  });

  it("shows transfer commands when a file is too large", async () => {
    mocks.raw.mockRejectedValue({ body: { code: "too_large" } });
    mocks.transfer.mockResolvedValue({ rsync: "rsync-file", scp: "scp-file" });
    render(
      <ProjectFilesPanel agent={{ id: "a1", projectId: "project-1", workspaceRoot: "" }} />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Preview file" }));

    expect(await screen.findByText(/rsync-file/)).toBeInTheDocument();
    expect(screen.getByText(/scp-file/)).toBeInTheDocument();
  });
});
