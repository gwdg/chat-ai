import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: vi.fn() }),
}));
vi.mock("../SyncStatusButton", () => ({
  default: () => <button type="button">Sync now</button>,
}));

import SidebarUserCard from "../SidebarUserCard";

describe("SidebarUserCard", () => {
  it("names the profile button with the visible user details", () => {
    render(
      <SidebarUserCard
        localState={{}}
        setLocalState={vi.fn()}
        modelsData={[]}
        userData={{ username: "e2e.user", firstname: "E2E", lastname: "User", organization: "GWDG" }}
      />,
    );

    expect(
      screen.getByRole("button", {
        name: "User Profile Settings: EU E2E User GWDG",
      }),
    ).toBeInTheDocument();
  });

  it("keeps the sync button a sibling of the profile button", () => {
    render(
      <SidebarUserCard
        localState={{}}
        setLocalState={vi.fn()}
        modelsData={[]}
        userData={{ username: "e2e.user", firstname: "E2E", lastname: "User" }}
      />,
    );

    const profile = screen.getByRole("button", {
      name: /User Profile Settings/,
    });
    const sync = screen.getByRole("button", { name: "Sync now" });
    expect(profile.contains(sync)).toBe(false);
  });
});
