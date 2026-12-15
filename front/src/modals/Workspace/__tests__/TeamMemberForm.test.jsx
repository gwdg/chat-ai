import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import userSettingsReducer from "../../../Redux/reducers/userSettingsReducer";

const { saveTeamParticipant } = vi.hoisted(() => ({
  saveTeamParticipant: vi.fn(async () => "member-1"),
}));

vi.mock("../../../db/workspaceDb", () => ({
  saveTeamParticipant,
}));

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifyError: vi.fn(), notifySuccess: vi.fn() }),
}));

import TeamMemberForm from "../TeamMemberForm";

const store = configureStore({
  reducer: { user_settings: userSettingsReducer },
});

const models = [
  {
    id: "internal-a",
    object: "model",
    name: "Alpha Internal",
    owned_by: "gwdg",
    input: ["text"],
    output: ["text"],
    demand: "low",
    status: "ready",
    created: 0,
    releaseDate: "2026-01-01",
    company: "GWDG",
    modelFamily: "test",
    contextLength: "128000",
    numParameters: "",
    description: "An internal model",
    external: false,
  },
  {
    id: "external-b",
    object: "model",
    name: "Beta External",
    owned_by: "other",
    input: ["text"],
    output: ["text"],
    demand: "low",
    status: "ready",
    created: 0,
    releaseDate: "2026-02-01",
    company: "Other",
    modelFamily: "test",
    contextLength: "64000",
    numParameters: "",
    description: "An external model",
    external: true,
  },
];

const renderForm = (props = {}) =>
  render(
    <Provider store={store}>
      <TeamMemberForm
        workspaceId="w1"
        modelsData={models}
        onSaved={vi.fn()}
        onCancel={vi.fn()}
        {...props}
      />
    </Provider>,
  );

const fillRequiredFields = (name = "Reviewer", prompt = "Review carefully.") => {
  fireEvent.change(screen.getByPlaceholderText("e.g. Data reviewer"), {
    target: { value: name },
  });
  fireEvent.change(
    screen.getByPlaceholderText(/What this member produces/),
    { target: { value: prompt } },
  );
};

const openModelPicker = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Change model" }));
  return screen.findByPlaceholderText("Search models…");
};

describe("TeamMemberForm model picker", () => {
  beforeEach(() => {
    saveTeamParticipant.mockReset();
    saveTeamParticipant.mockResolvedValue("member-1");
  });

  it("uses the shared model picker and stores the selected model id", async () => {
    renderForm();
    expect(
      screen.getByRole("button", { name: "Change model" }),
    ).toHaveTextContent("Same as the chat");

    const search = await openModelPicker();
    expect(screen.getByRole("tab", { name: "Grid" })).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "Alpha" } });
    fireEvent.click(screen.getByText("Alpha Internal"));

    expect(
      screen.getByRole("button", { name: "Change model" }),
    ).toHaveTextContent("Alpha Internal");

    fillRequiredFields();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(saveTeamParticipant).toHaveBeenCalledWith({
        id: undefined,
        workspaceId: "w1",
        name: "Reviewer",
        prompt: "Review carefully.",
        sourcePath: null,
        model: "internal-a",
      }),
    );
  });

  it("preserves an existing member's name, prompt and model", async () => {
    renderForm({
      participant: {
        id: "p1",
        name: "Existing",
        prompt: "Existing prompt.",
        model: "internal-a",
      },
    });

    expect(
      screen.getByRole("button", { name: "Change model" }),
    ).toHaveTextContent("Alpha Internal");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(saveTeamParticipant).toHaveBeenCalledWith({
        id: "p1",
        workspaceId: "w1",
        name: "Existing",
        prompt: "Existing prompt.",
        sourcePath: null,
        model: "internal-a",
      }),
    );
  });

  it("can clear the override back to same as the chat", async () => {
    renderForm({
      participant: {
        id: "p1",
        name: "Existing",
        prompt: "Existing prompt.",
        model: "internal-a",
      },
    });

    await openModelPicker();
    fireEvent.click(screen.getByRole("button", { name: "Same as the chat" }));
    expect(
      screen.getByRole("button", { name: "Change model" }),
    ).toHaveTextContent("Same as the chat");

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(saveTeamParticipant).toHaveBeenCalledWith(
        expect.objectContaining({ id: "p1", model: null }),
      ),
    );
  });

  it("shows the shared external-model warning for an external selection", async () => {
    renderForm();
    const search = await openModelPicker();
    fireEvent.change(search, { target: { value: "Beta" } });
    fireEvent.click(screen.getByText("Beta External"));

    expect(
      await screen.findByRole("button", {
        name: /You are using an external model/,
      }),
    ).toBeInTheDocument();
  });

  it("does not offer external models in a confidential chat", async () => {
    renderForm({
      localState: {
        id: "chat-1",
        settings: { data_classification: "confidential" },
      },
      participant: {
        id: "p1",
        name: "Existing",
        prompt: "Existing prompt.",
        model: "external-b",
      },
    });

    // An external stored model is treated as "same as the chat" here.
    expect(
      screen.getByRole("button", { name: "Change model" }),
    ).toHaveTextContent("Same as the chat");
    await openModelPicker();
    expect(screen.getByText("Alpha Internal")).toBeInTheDocument();
    expect(screen.queryByText("Beta External")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(saveTeamParticipant).toHaveBeenCalledWith(
        expect.objectContaining({ id: "p1", model: null }),
      ),
    );
  });

  it("reports a duplicate member error and keeps the form open", async () => {
    saveTeamParticipant.mockRejectedValue({ code: "DUPLICATE_MEMBER" });
    const onSaved = vi.fn();
    renderForm({ onSaved });
    fillRequiredFields("Existing");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("Existing is already in this team."),
    ).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
