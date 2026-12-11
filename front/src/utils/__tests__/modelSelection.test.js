import { describe, expect, it } from "vitest";

import { resolveModelSelection } from "../modelSelection";

const MODELS = [
  { id: "bridge/external", name: "External", external: true },
  { id: "internal-a", name: "Internal A" },
  { id: "internal-b", name: "Internal B" },
];

const brandWith = (models) => ({ restrictions: { models } });

describe("resolveModelSelection", () => {
  it("keeps the stored model when the server offers it", () => {
    expect(
      resolveModelSelection({
        modelsData: MODELS,
        currentModelId: "internal-b",
        defaultModelId: "internal-a",
      }),
    ).toEqual({ model: MODELS[2], missing: false });
  });

  it("uses the first offered id of a brand's fixed list", () => {
    // The local gateway exposes the model under another name.
    expect(
      resolveModelSelection({
        modelsData: MODELS,
        currentModelId: "missing",
        defaultModelId: "internal-a",
        brand: brandWith({ fixed: ["missing", "internal-b", "internal-a"] }),
      }),
    ).toEqual({ model: MODELS[2], missing: false });
  });

  it("reports a missing model instead of falling back to an external one", () => {
    // A brand pin that the server does not offer must not be replaced by an
    // arbitrary (and possibly external) model.
    expect(
      resolveModelSelection({
        modelsData: [MODELS[0]],
        currentModelId: "missing",
        defaultModelId: "missing",
        brand: brandWith({ fixed: ["missing"] }),
      }),
    ).toEqual({ model: null, missing: true });
  });

  it("falls back to the user's default model without a brand pin", () => {
    expect(
      resolveModelSelection({
        modelsData: MODELS,
        currentModelId: "missing",
        defaultModelId: "internal-a",
      }),
    ).toEqual({ model: MODELS[1], missing: false });
  });

  it("prefers an internal model over an external first entry", () => {
    expect(
      resolveModelSelection({
        modelsData: MODELS,
        currentModelId: "missing",
        defaultModelId: "missing",
      }),
    ).toEqual({ model: MODELS[1], missing: false });
  });

  it("reports when only external models are available", () => {
    expect(
      resolveModelSelection({
        modelsData: [MODELS[0]],
        currentModelId: "missing",
        defaultModelId: "missing",
      }),
    ).toEqual({ model: null, missing: true });
  });

  it("does nothing before a model id or list is known", () => {
    expect(
      resolveModelSelection({ modelsData: [], currentModelId: "internal-a" }),
    ).toEqual({ model: null, missing: false });
    expect(resolveModelSelection({ modelsData: MODELS })).toEqual({
      model: null,
      missing: false,
    });
  });
});
