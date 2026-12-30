import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { describe, expect, it, vi } from "vitest";

import userSettingsReducer, {
  setExperienceLevel,
} from "../../../Redux/reducers/userSettingsReducer";
import interfaceSettingsReducer from "../../../Redux/reducers/interfaceSettingsSlice";

const mocks = vi.hoisted(() => ({ openModal: vi.fn() }));

vi.mock("../../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: mocks.openModal }),
}));
vi.mock("../../Header/UserContainer", async (importOriginal) => ({
  ...(await importOriginal()),
  default: () => <div data-testid="avatar" />,
}));
vi.mock("../SyncStatusButton", () => ({
  default: () => <button type="button">Sync now</button>,
}));

import SidebarUserCard from "../SidebarUserCard";

const renderCard = (
  level = "advanced",
  userData = { firstname: "Ada", lastname: "Lovelace" },
) => {
  const store = configureStore({
    reducer: {
      user_settings: userSettingsReducer,
      interface_settings: interfaceSettingsReducer,
    },
  });
  store.dispatch(setExperienceLevel(level));
  render(
    <Provider store={store}>
      <SidebarUserCard
        localState={{}}
        userData={userData}
        modelsData={[]}
      />
    </Provider>,
  );
  return store;
};

describe("SidebarUserCard", () => {
  it("shows the level icon and opens the Experience tab from it", () => {
    renderCard("advanced");

    // The bottom card keeps the icon shortcut but does not print the level name.
    expect(screen.queryByText("Advanced")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Open experience level" }),
    );

    expect(mocks.openModal).toHaveBeenCalledWith(
      "userSettings",
      expect.objectContaining({ initialTab: "advanced" }),
    );
  });

  it("keeps the click on the level icon out of the profile card", () => {
    mocks.openModal.mockClear();
    renderCard("beginner");
    fireEvent.click(
      screen.getByRole("button", { name: "Open experience level" }),
    );

    expect(mocks.openModal).toHaveBeenCalledTimes(1);
    expect(mocks.openModal).toHaveBeenCalledWith(
      "userSettings",
      expect.objectContaining({ initialTab: "advanced" }),
    );
  });

  it("names the profile button with the visible user details", () => {
    renderCard("advanced", {
      username: "e2e.user",
      firstname: "E2E",
      lastname: "User",
      organization: "GWDG",
    });

    expect(
      screen.getByRole("button", {
        name: "User Profile Settings: EU E2E User GWDG",
      }),
    ).toBeInTheDocument();
  });

  it("keeps the sync button a sibling of the profile button", () => {
    renderCard("advanced", {
      username: "e2e.user",
      firstname: "E2E",
      lastname: "User",
    });

    const profile = screen.getByRole("button", {
      name: /User Profile Settings/,
    });
    const sync = screen.getByRole("button", { name: "Sync now" });
    expect(profile.contains(sync)).toBe(false);
  });
});
