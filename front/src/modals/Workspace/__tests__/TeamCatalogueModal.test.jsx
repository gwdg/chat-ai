import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import userSettingsReducer from "../../../Redux/reducers/userSettingsReducer";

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

const store = configureStore({
  reducer: { user_settings: userSettingsReducer },
});

const renderModal = (ui) => render(<Provider store={store}>{ui}</Provider>);

describe("TeamCatalogueModal", () => {
  beforeEach(() => {
    addCatalogueEntries.mockClear();
    notifySuccess.mockClear();
  });

  it("marks taken names and filters by type", () => {
    renderModal(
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
    expect(screen.getByText("Master YodAI")).toBeInTheDocument();
    expect(screen.queryByText("Timo")).not.toBeInTheDocument();
  });

  it("switches between named characters and plain roles", () => {
    renderModal(
      <TeamCatalogueModal isOpen onClose={() => {}} workspaceId="w1" />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Named" }));
    expect(screen.getByText("Master YodAI")).toBeInTheDocument();
    expect(screen.queryByText("Note-taker")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Roles" }));
    expect(screen.getByText("Note-taker")).toBeInTheDocument();
    expect(screen.queryByText("Master YodAI")).not.toBeInTheDocument();
  });

  it("searches names and tags, then adds the selection", async () => {
    renderModal(
      <TeamCatalogueModal isOpen onClose={() => {}} workspaceId="w1" />,
    );

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "yoda" },
    });
    expect(screen.getByText("Master YodAI")).toBeInTheDocument();
    expect(screen.queryByText("GerAId")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: /Master YodAI/ }));
    fireEvent.click(
      screen.getByRole("button", { name: /Add selected \(1\)/ }),
    );

    await waitFor(() =>
      expect(addCatalogueEntries).toHaveBeenCalledWith(
        "w1",
        [expect.objectContaining({ id: "yoda", name: "Master YodAI" })],
        "en",
      ),
    );
    expect(notifySuccess).toHaveBeenCalled();
  });

  it("switches between the catalogue, free-text form and suggestion tabs", () => {
    renderModal(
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

    fireEvent.click(screen.getByRole("tab", { name: "Famous character" }));
    expect(
      screen.getByPlaceholderText("e.g. Albert Einstein, Hypatia, Gandalf"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Catalogue" }));
    expect(screen.getByRole("searchbox")).toBeInTheDocument();
  });

  it("opens directly on a requested tab", () => {
    renderModal(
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
    renderModal(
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
