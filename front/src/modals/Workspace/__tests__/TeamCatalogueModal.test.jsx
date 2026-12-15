import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { addCatalogueEntries, notifySuccess } = vi.hoisted(() => ({
  addCatalogueEntries: vi.fn(async () => ({ added: 1, skipped: 0 })),
  notifySuccess: vi.fn(),
}));

vi.mock("../../../team/actions", () => ({
  addCatalogueEntries,
}));

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifySuccess, notifyError: vi.fn() }),
}));

vi.mock("../TeamSuggestPanel", () => ({
  default: () => <p>Suggest panel</p>,
}));

import TeamCatalogueModal from "../TeamCatalogueModal";

describe("TeamCatalogueModal", () => {
  beforeEach(() => {
    addCatalogueEntries.mockClear();
    notifySuccess.mockClear();
  });

  it("marks taken names and filters by type", () => {
    render(
      <TeamCatalogueModal
        isOpen
        onClose={() => {}}
        workspaceId="w1"
        taken={["Timo"]}
      />,
    );

    expect(screen.getAllByText("In team")).toHaveLength(1);
    expect(screen.getByRole("checkbox", { name: /Timo/ })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Characters" }));
    expect(screen.getByText("Master Yoda")).toBeInTheDocument();
    expect(screen.queryByText("Timo")).not.toBeInTheDocument();
  });

  it("switches between named characters and plain roles", () => {
    render(
      <TeamCatalogueModal isOpen onClose={() => {}} workspaceId="w1" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Named" }));
    expect(screen.getByText("Master Yoda")).toBeInTheDocument();
    expect(screen.queryByText("Note-taker")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Roles" }));
    expect(screen.getByText("Note-taker")).toBeInTheDocument();
    expect(screen.queryByText("Master Yoda")).not.toBeInTheDocument();
  });

  it("searches names and tags, then adds the selection", async () => {
    render(
      <TeamCatalogueModal isOpen onClose={() => {}} workspaceId="w1" />,
    );

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "yoda" },
    });
    expect(screen.getByText("Master Yoda")).toBeInTheDocument();
    expect(screen.queryByText("Gerald")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: /Master Yoda/ }));
    fireEvent.click(
      screen.getByRole("button", { name: /Add selected \(1\)/ }),
    );

    await waitFor(() =>
      expect(addCatalogueEntries).toHaveBeenCalledWith("w1", [
        expect.objectContaining({ id: "yoda", name: "Master Yoda" }),
      ]),
    );
    expect(notifySuccess).toHaveBeenCalled();
  });

  it("switches between the catalogue, free-text form and suggestion tabs", () => {
    render(
      <TeamCatalogueModal isOpen onClose={() => {}} workspaceId="w1" />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Free text" }));
    expect(
      screen.getByPlaceholderText("e.g. Data reviewer"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Suggestion" }));
    expect(screen.getByText("Suggest panel")).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Catalogue" }));
    expect(screen.getByRole("searchbox")).toBeInTheDocument();
  });

  it("opens directly on a requested tab", () => {
    render(
      <TeamCatalogueModal
        isOpen
        onClose={() => {}}
        workspaceId="w1"
        initialTab="free"
      />,
    );

    expect(screen.getByRole("tab", { name: "Free text" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByPlaceholderText("e.g. Data reviewer"),
    ).toBeInTheDocument();
  });

  it("ticks a preset's whole team at once", () => {
    render(
      <TeamCatalogueModal isOpen onClose={() => {}} workspaceId="w1" />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Science \(8\)/ }));
    expect(
      screen.getByRole("button", { name: /Add selected \(8\)/ }),
    ).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: /Science \(8\)/ }));
    expect(
      screen.getByRole("button", { name: /Add selected \(0\)/ }),
    ).toBeDisabled();
  });
});
