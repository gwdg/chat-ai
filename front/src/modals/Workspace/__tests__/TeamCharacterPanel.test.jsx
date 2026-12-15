import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  generateFamousCharacter: vi.fn(),
  addCatalogueEntries: vi.fn(),
  getConversation: vi.fn(),
  notifySuccess: vi.fn(),
  notifyError: vi.fn(),
}));

vi.mock("../../../team/characterProfile", () => ({
  cleanCharacterName: (value) => String(value ?? "").replace(/\s+/g, " ").trim(),
  generateFamousCharacter: (...args) => mocks.generateFamousCharacter(...args),
}));

vi.mock("../../../team/actions", () => ({
  addCatalogueEntries: (...args) => mocks.addCatalogueEntries(...args),
}));

vi.mock("../../../db", () => ({
  getConversation: (...args) => mocks.getConversation(...args),
}));

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({
    notifySuccess: mocks.notifySuccess,
    notifyError: mocks.notifyError,
  }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, options) =>
      options?.count !== undefined || options?.name
        ? `${key}:${JSON.stringify(options)}`
        : key,
  }),
}));

import TeamCharacterPanel from "../TeamCharacterPanel";

const draft = {
  id: "hypatia",
  name: "Hypatia",
  kind: "named",
  types: ["characters"],
  role: "A mathematician and astronomer.",
  tags: ["famous"],
  prompt: "# Hypatia\n\nYou are Hypatia.",
  saying: { en: "Let us construct it:", de: "Konstruieren wir es:" },
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getConversation.mockResolvedValue({
    settings: { model: { id: "chat-model" } },
  });
  mocks.generateFamousCharacter.mockResolvedValue(draft);
  mocks.addCatalogueEntries.mockResolvedValue({ added: 1, skipped: 0 });
});

describe("TeamCharacterPanel", () => {
  it("generates a full character profile and adds it to the team", async () => {
    const onDone = vi.fn();
    render(
      <TeamCharacterPanel
        workspaceId="w1"
        conversationId="c1"
        language="en"
        onDone={onDone}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("team.famous_name_placeholder"), {
      target: { value: "  Hypatia " },
    });
    fireEvent.click(screen.getByRole("button", { name: "team.famous_generate" }));

    await waitFor(() =>
      expect(mocks.generateFamousCharacter).toHaveBeenCalledWith({
        name: "Hypatia",
        language: "en",
        model: "chat-model",
      }),
    );
    const prompt = await screen.findByRole("textbox", {
      name: /team.famous_preview_label/,
    });
    expect(prompt).toHaveValue(draft.prompt);

    fireEvent.click(screen.getByRole("button", { name: "team.famous_add" }));

    await waitFor(() =>
      expect(mocks.addCatalogueEntries).toHaveBeenCalledWith(
        "w1",
        [draft],
        "en",
      ),
    );
    expect(onDone).toHaveBeenCalled();
  });

  it("shows the duplicate error instead of closing when the name is taken", async () => {
    mocks.addCatalogueEntries.mockResolvedValue({ added: 0, skipped: 1 });
    const onDone = vi.fn();
    render(
      <TeamCharacterPanel
        workspaceId="w1"
        language="de"
        onDone={onDone}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("team.famous_name_placeholder"), {
      target: { value: "Hypatia" },
    });
    fireEvent.click(screen.getByRole("button", { name: "team.famous_generate" }));
    await screen.findByRole("textbox", { name: /team.famous_preview_label/ });
    fireEvent.click(screen.getByRole("button", { name: "team.famous_add" }));

    expect(await screen.findByText(/team.duplicate_member/)).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("surfaces a generation failure", async () => {
    mocks.generateFamousCharacter.mockRejectedValue(new Error("model failed"));
    render(<TeamCharacterPanel workspaceId="w1" />);

    fireEvent.change(screen.getByPlaceholderText("team.famous_name_placeholder"), {
      target: { value: "Hypatia" },
    });
    fireEvent.click(screen.getByRole("button", { name: "team.famous_generate" }));

    expect(await screen.findByText("model failed")).toBeInTheDocument();
  });
});
