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

  it("marks the people already in the team and adds the picked ones", async () => {
    render(
      <TeamPersonalitiesModal
        isOpen
        onClose={() => {}}
        workspaceId="w1"
        taken={["Timo"]}
      />,
    );

    expect(screen.getByText("Timo")).toBeInTheDocument();
    expect(screen.getAllByText("In team")).toHaveLength(1);

    fireEvent.click(screen.getByRole("checkbox", { name: /Aylin/ }));
    fireEvent.click(screen.getByRole("button", { name: /Add selected \(1\)/ }));

    await waitFor(() =>
      expect(addPersonalityTeam).toHaveBeenCalledWith("w1", [
        expect.objectContaining({ slug: "aylin", name: "Aylin" }),
      ]),
    );
    expect(notifySuccess).toHaveBeenCalled();
  });
});
