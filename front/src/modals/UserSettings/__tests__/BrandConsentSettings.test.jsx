import { render, screen, fireEvent } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import BrandConsentSettings from "../BrandConsentSettings";
import interfaceSettingsReducer from "../../../Redux/reducers/interfaceSettingsSlice";
import { getBrandProfile } from "../../../config/brands";

const brandState = vi.hoisted(() => ({ brand: null }));

vi.mock("../../../config/BrandProvider", () => ({
  useBrand: () => ({
    brand: brandState.brand,
    brandId: brandState.brand?.id ?? "chat-ai",
  }),
}));

const setup = (preloaded = {}) => {
  const store = configureStore({
    reducer: { interface_settings: interfaceSettingsReducer },
    preloadedState: { interface_settings: preloaded },
  });
  render(
    <Provider store={store}>
      <BrandConsentSettings />
    </Provider>,
  );
  return store;
};

beforeEach(() => {
  brandState.brand = getBrandProfile("gaia");
});

describe("BrandConsentSettings", () => {
  it("renders the consent texts, declaration links and objection control", () => {
    setup();

    expect(
      screen.getByText("Contents of chats and documents"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/gates sending learning progress to saia-gaia/),
    ).toBeInTheDocument();
    const declarations = screen.getAllByRole("link", {
      name: "Read the declaration of consent",
    });
    expect(declarations).toHaveLength(4);
    expect(declarations[1]).toHaveAttribute(
      "href",
      "/legal/consent/advanced_logging",
    );
    expect(
      screen.getByRole("checkbox", {
        name: "I object to the analysis of my usage data.",
      }),
    ).not.toBeChecked();
  });

  it("stores purpose choices and the objection on the device", () => {
    const store = setup({
      consent_acceptance: {
        gaia: {
          version: "2026-10",
          answers: {
            surveys: false,
            advanced_logging: true,
            survey_linking: false,
            data_linking: false,
            usage_analysis: true,
          },
          acceptedAt: "2026-10-01T10:00:00.000Z",
        },
      },
    });

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "I object to the analysis of my usage data.",
      }),
    );

    const first = store.getState().interface_settings.consent_acceptance.gaia;
    expect(first.answers.usage_analysis).toBe(false);
    expect(first.answers.advanced_logging).toBe(true);
    expect(first.acceptedAt).toBe("2026-10-01T10:00:00.000Z");
    expect(screen.getByText("Objected on this device.")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("switch", { name: "Contents of chats and documents" }),
    );
    const second = store.getState().interface_settings.consent_acceptance.gaia;
    expect(second.answers.advanced_logging).toBe(false);
    expect(second.answers.usage_analysis).toBe(false);
  });
});
