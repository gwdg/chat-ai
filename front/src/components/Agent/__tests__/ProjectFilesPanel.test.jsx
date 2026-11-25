import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ProjectFilesPanel from "../ProjectFilesPanel";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
}));

vi.mock("../../../apis/projectFiles", () => ({
  listProjectFiles: (...args) => mocks.list(...args),
  readProjectFile: vi.fn(),
  uploadProjectFile: vi.fn(),
  deleteProjectEntry: vi.fn(),
  createProjectFolder: vi.fn(),
}));

beforeEach(() => {
  mocks.list.mockReset();
  mocks.list.mockResolvedValue({
    entries: [{ name: "README.md", type: "file", size: 1 }],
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
      expect(mocks.list).toHaveBeenCalledWith("project-1", "", { hidden: true }),
    );
    const toggle = screen.getByRole("checkbox", { name: "Hide dotfiles" });
    expect(toggle).toBeChecked();
    expect(await screen.findByText("README.md")).toBeInTheDocument();

    fireEvent.click(toggle);

    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith("project-1", "", { hidden: false }),
    );
    expect(toggle).not.toBeChecked();
  });
});
