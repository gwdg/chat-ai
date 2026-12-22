import { fireEvent, render, screen } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getBrandProfile } from "../../../config/brands";
import userSettingsReducer from "../../../Redux/reducers/userSettingsReducer";
import DataClassificationToggle from "../DataClassificationToggle";

const brandState = vi.hoisted(() => ({ brand: null }));
const toast = vi.hoisted(() => ({ notifyError: vi.fn() }));

vi.mock("../../../config/BrandProvider", () => ({
  useBrand: () => ({ brand: brandState.brand }),
}));

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => toast,
}));

const mpg = () => getBrandProfile("mpg-test");

const state = (settings = {}) => ({
  id: "chat-1",
  settings: {
    data_classification: "confidential",
    model: { id: "internal", name: "Internal", input: [] },
    tools: {},
    ...settings,
  },
});

const publicState = (settings = {}) =>
  state({ data_classification: "public", ...settings });

const userSettingsState = (overrides = {}) => ({
  ...userSettingsReducer(undefined, { type: "@@INIT" }),
  ...overrides,
});

const renderToggle = (localState = state(), modelsData = [], userSettings = {}) => {
  const setLocalState = vi.fn();
  const view = render(
    <Provider
      store={configureStore({
        reducer: { user_settings: userSettingsReducer },
        preloadedState: { user_settings: userSettingsState(userSettings) },
      })}
    >
      <DataClassificationToggle
        localState={localState}
        setLocalState={setLocalState}
        modelsData={modelsData}
      />
    </Provider>,
  );
  return { ...view, setLocalState };
};

beforeEach(() => {
  brandState.brand = mpg();
  toast.notifyError.mockReset();
});

describe("DataClassificationToggle", () => {
  it("switches a public chat to confidential", () => {
    const start = publicState();
    const { setLocalState } = renderToggle(start);
    expect(screen.getByText("Data classification")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Public data/i }),
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: /Confidential data/i }));
    expect(setLocalState).toHaveBeenCalledTimes(1);
    const update = setLocalState.mock.calls[0][0];
    expect(update(start).settings.data_classification).toBe("confidential");
  });

  it("clears web search and MCP when switching a public chat to confidential", () => {
    const start = publicState({
      enable_web_search: true,
      tools: { web_search: true, fetch_url: true, mcp: true, image_generation: true },
    });
    const { setLocalState } = renderToggle(start);

    fireEvent.click(screen.getByRole("button", { name: /Confidential data/i }));
    const next = setLocalState.mock.calls[0][0](start);

    expect(next.settings.data_classification).toBe("confidential");
    expect(next.settings.enable_web_search).toBe(false);
    expect(next.settings.tools).toMatchObject({
      web_search: false,
      fetch_url: false,
      mcp: false,
      image_generation: true,
    });
  });

  it("never switches a confidential chat back to public", () => {
    const start = state();
    const { setLocalState } = renderToggle(start);
    const publicButton = screen.getByRole("button", { name: /Public data/i });

    expect(publicButton).toBeDisabled();
    expect(publicButton).toHaveAttribute(
      "title",
      expect.stringMatching(/stays confidential/i),
    );

    fireEvent.click(publicButton);
    expect(setLocalState).not.toHaveBeenCalled();
  });

  it("keeps a confidential chat visible when the show preference is off", () => {
    renderToggle(state(), [], { show_data_classification: false });
    expect(screen.getByText("Data classification")).toBeInTheDocument();
  });

  it("hides a public chat when the show preference is off", () => {
    const { container } = renderToggle(publicState(), [], {
      show_data_classification: false,
    });
    expect(container).toBeEmptyDOMElement();
  });

  it("offers one reset that makes an unsafe confidential chat safe", () => {
    const external = { id: "external", name: "External", external: true };
    const internal = { id: "internal", name: "Internal", input: [] };
    const unsafe = state({
      model: external,
      enable_web_search: true,
      tools: { web_search: true, fetch_url: true, mcp: true },
    });
    const { setLocalState } = renderToggle(unsafe, [external, internal]);

    fireEvent.click(
      screen.getByRole("button", { name: /Set safe settings/i }),
    );
    const update = setLocalState.mock.calls[0][0];
    const next = update(unsafe);

    expect(next.settings.data_classification).toBe("confidential");
    expect(next.settings.model).toBe(internal);
    expect(next.settings.enable_web_search).toBe(false);
    expect(next.settings.tools).toMatchObject({
      web_search: false,
      fetch_url: false,
      mcp: false,
    });
  });

  it("does not render for a brand that has not enabled it", () => {
    brandState.brand = getBrandProfile("gaia");
    const { container } = renderToggle();
    expect(container).toBeEmptyDOMElement();
  });
});
