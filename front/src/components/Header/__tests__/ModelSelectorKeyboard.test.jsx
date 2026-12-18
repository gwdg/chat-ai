import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { describe, expect, it, vi } from "vitest";
import ModelSelectorSimple from "../ModelSelectorSimple";
import ModelSelectorExtended from "../ModelSelectorExtended";

const store = configureStore({
  reducer: (state = { user_settings: { e2ee_keys: [], e2ee_models: {} } }) =>
    state,
});

const alpha = {
  id: "alpha",
  name: "Alpha Mock Model",
  input: [],
  output: [],
  company: "GWDG",
  contextLength: "128000",
  releaseDate: "2026-01-01",
  demand: "low",
  status: "online",
};

const beta = {
  ...alpha,
  id: "beta",
  name: "Beta Mock Model",
};

const renderSelector = (Component, onChange, props = {}) =>
  render(
    <Provider store={store}>
      <Component
        selectedModel={alpha}
        modelsData={[alpha, beta]}
        inHeader={false}
        onChange={onChange}
        {...props}
      />
    </Provider>,
  );

describe.each([
  ["simple", ModelSelectorSimple],
  ["extended", ModelSelectorExtended],
])("%s model selector keyboard navigation", (_name, Component) => {
  it("moves through models with the arrow keys and selects with Enter", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderSelector(Component, onChange);

    await user.click(screen.getAllByRole("button", { name: /Alpha Mock Model/ })[0]);

    const search = screen.getByRole("textbox", { name: "Search models" });
    expect(search).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("button", { name: "Alpha Mock Model, GWDG" }),
    ).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    const betaOption = screen.getByRole("button", { name: "Beta Mock Model, GWDG" });
    expect(betaOption).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onChange).toHaveBeenCalledWith(beta);
  });

  it("selects a search result with Enter and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderSelector(Component, onChange);

    const trigger = screen.getAllByRole("button", { name: /Alpha Mock Model/ })[0];
    await user.click(trigger);

    const search = screen.getByRole("textbox", { name: "Search models" });
    await user.type(search, "Beta");
    await user.keyboard("{Enter}");

    expect(onChange).toHaveBeenCalledWith(beta);
    expect(trigger).toHaveFocus();
  });

  it("focuses the search field when the picker opens in a popover", async () => {
    const user = userEvent.setup();
    renderSelector(Component, vi.fn(), {
      listOnly: true,
      autoFocusSearch: true,
    });

    const search = screen.getByRole("textbox", { name: "Search models" });
    expect(search).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    expect(
      screen.getByRole("button", { name: "Alpha Mock Model, GWDG" }),
    ).toHaveFocus();
  });

  it("closes with Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    renderSelector(Component, vi.fn());

    const trigger = screen.getAllByRole("button", { name: /Alpha Mock Model/ })[0];
    await user.click(trigger);
    await user.keyboard("{ArrowDown}");
    await user.keyboard("{Escape}");

    expect(trigger).toHaveFocus();
  });
});
