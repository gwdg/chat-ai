import { render, screen } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getBrandProfile, setCurrentBrand } from "../../../config/brands";
import userSettingsReducer from "../../../Redux/reducers/userSettingsReducer";
import PrivacySettings from "../PrivacySettings";

const brandState = vi.hoisted(() => ({ brand: null }));

vi.mock("../../../config/BrandProvider", () => ({
  useBrand: () => ({ brand: brandState.brand }),
}));

vi.mock("../BrandConsentSettings", () => ({
  default: () => <div>Consent switches</div>,
}));

const renderPrivacy = () =>
  render(
    <Provider
      store={configureStore({
        reducer: { user_settings: userSettingsReducer },
      })}
    >
      <PrivacySettings />
    </Provider>,
  );

beforeEach(() => {
  brandState.brand = getBrandProfile("chat-ai");
  setCurrentBrand(brandState.brand);
});

afterEach(() => {
  setCurrentBrand(null);
});

describe("PrivacySettings", () => {
  it("shows the data classification switch without consents", () => {
    renderPrivacy();

    expect(
      screen.getByRole("switch", {
        name: "Show the data classification switch",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Consent switches")).not.toBeInTheDocument();
  });

  it("shows the consents for a brand with a consent gate", () => {
    brandState.brand = getBrandProfile("gaia");
    setCurrentBrand(brandState.brand);

    renderPrivacy();

    expect(screen.getByText("Consent switches")).toBeInTheDocument();
    expect(
      screen.queryByRole("switch", {
        name: "Show the data classification switch",
      }),
    ).not.toBeInTheDocument();
  });
});
