import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { addPersonalityTeam, notifySuccess } = vi.hoisted(() => ({
  addPersonalityTeam: vi.fn(async () => ({ added: 1, skipped: 0 })),
  notifySuccess: vi.fn(),
}));

vi.mock("../../../team/actions", () => ({
  addPersonalityTeam,
}));

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifySuccess, notifyError: vi.fn() }),
}));

import TeamPersonalitiesModal from "../TeamPersonalitiesModal";

describe("TeamPersonalitiesModal", () => {
  beforeEach(() => {
    addPersonalityTeam.mockClear();
    notifySuccess.mockClear();
  });

  it("marks the people already in the team", () => {
    render(
      <TeamPersonalitiesModal
        isOpen
        onClose={() => {}}
        workspaceId="w1"
        taken={["Timo"]}
      />,
    );

    expect(screen.getAllByText("In team")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /Timo/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Aylin/ })).toBeEnabled();
  });

  it("adds one person per click, like a bundle adds its preset", async () => {
    render(
      <TeamPersonalitiesModal
        isOpen
        onClose={() => {}}
        workspaceId="w1"
        taken={["Timo"]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Aylin/ }));

    await waitFor(() =>
      expect(addPersonalityTeam).toHaveBeenCalledWith("w1", [
        expect.objectContaining({ slug: "aylin", name: "Aylin" }),
      ]),
    );
    expect(notifySuccess).toHaveBeenCalled();
    // The dialog stays open and marks the new teammate.
    expect(await screen.findByText("Aylin")).toBeInTheDocument();
    expect(screen.getAllByText("In team")).toHaveLength(2);
  });
});
