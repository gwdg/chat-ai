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
vi.mock("../../Header/UserContainer", () => ({
  default: () => <div data-testid="avatar" />,
}));
vi.mock("../SyncStatusButton", () => ({
  default: () => null,
}));

import SidebarUserCard from "../SidebarUserCard";

const renderCard = (level = "advanced") => {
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
        userData={{ firstname: "Ada", lastname: "Lovelace" }}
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
});
