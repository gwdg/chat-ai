import { fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { describe, expect, it, vi } from "vitest";

import interfaceSettingsReducer, {
  selectBrandTheme,
} from "../../../Redux/reducers/interfaceSettingsSlice";
import { getBrandProfile } from "../../../config/brands";

let brand = getBrandProfile("chat-ai");

vi.mock("../../../config/BrandProvider", () => ({
  useBrand: () => ({ brand }),
}));
vi.mock("../../../hooks/usePanelLayout", () => ({
  usePanelLayout: () => ({ isCompact: false }),
}));

import ThemeToggle from "../ThemeToggle";

const renderToggle = () => {
  const store = configureStore({
    reducer: { interface_settings: interfaceSettingsReducer },
  });
  render(
    <Provider store={store}>
      <ThemeToggle />
    </Provider>,
  );
  return store;
};

describe("ThemeToggle", () => {
  it("offers the high contrast themes on the Chat AI brand", () => {
    brand = getBrandProfile("chat-ai");
    renderToggle();

    expect(screen.getByRole("button", { name: "Switch theme" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "High contrast (dark)" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "High contrast (bright)" }),
    ).toBeInTheDocument();
  });

  it("selects and keeps the active high contrast theme in the interface setting", () => {
    brand = getBrandProfile("chat-ai");
    const store = renderToggle();

    fireEvent.click(
      screen.getByRole("button", { name: "High contrast (dark)" }),
    );
    expect(selectBrandTheme({ interface_settings: store.getState().interface_settings })).toBe(
      "high-contrast-dark",
    );
    expect(
      screen.getByRole("button", { name: "High contrast (dark)" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
