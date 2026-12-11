import { render } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";

import { getBrandProfile } from "../../../config/brands";
import userSettingsReducer from "../../../Redux/reducers/userSettingsReducer";
import ModelSelectorWrapper from "../ModelSelectorWrapper";

const captured = vi.hoisted(() => ({ models: null, selected: null }));

vi.mock("../ModelSelectorSimple", () => ({
  default: ({ modelsData, selectedModel }) => {
    captured.models = modelsData;
    captured.selected = selectedModel;
    return <div data-testid="model-list" />;
  },
}));

vi.mock("../ModelSelectorExtended", () => ({
  default: () => null,
}));

vi.mock("../../../modals/ModalContext", () => ({
  useModal: () => ({ openModal: vi.fn() }),
}));

vi.mock("../../../hooks/useToast", () => ({
  useToast: () => ({ notifyError: vi.fn() }),
}));

const brandState = vi.hoisted(() => ({ brand: null }));
vi.mock("../../../config/BrandProvider", () => ({
  useBrand: () => ({ brand: brandState.brand }),
}));

const models = [
  { id: "internal", name: "Internal", input: [] },
  { id: "external", name: "External", external: true, input: [] },
];

const renderSelector = (settings) => {
  const setLocalState = vi.fn();
  render(
    <Provider
      store={configureStore({
        reducer: { user_settings: userSettingsReducer },
      })}
    >
      <ModelSelectorWrapper
        modelsData={models}
        localState={{ id: "chat-1", settings }}
        setLocalState={setLocalState}
        inHeader={false}
      />
    </Provider>,
  );
  return setLocalState;
};

describe("ModelSelectorWrapper data classification", () => {
  it("keeps the picker but drops external models in a confidential chat", () => {
    brandState.brand = getBrandProfile("chat-ai");
    const setLocalState = renderSelector({
      model: models[1],
      data_classification: "confidential",
    });

    expect(captured.models.map((model) => model.id)).toEqual(["internal"]);
    expect(captured.selected.id).toBe("internal");
    expect(setLocalState).toHaveBeenCalled();
  });

  it("offers every model in a public chat", () => {
    brandState.brand = getBrandProfile("chat-ai");
    renderSelector({
      model: models[1],
      data_classification: "public",
    });

    expect(captured.models.map((model) => model.id)).toEqual([
      "internal",
      "external",
    ]);
    expect(captured.selected.id).toBe("external");
  });
});
