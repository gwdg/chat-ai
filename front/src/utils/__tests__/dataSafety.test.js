import { describe, expect, it } from "vitest";

import { isSafeSettings, teamHasExternalModel } from "../dataSafety";

const internalState = {
  settings: {
    model: { id: "internal", name: "Internal", external: false },
    tools: {},
  },
};

describe("data safety with team members", () => {
  it("treats an active teammate with an external model as unsafe", () => {
    const modelsData = [
      { id: "internal", name: "Internal", external: false },
      { id: "external-model", name: "External Model", external: true },
    ];
    const teamMembers = [
      { slug: "ada", enabled: true, model: "external-model" },
    ];
    expect(isSafeSettings(internalState)).toBe(true);
    expect(teamHasExternalModel(teamMembers, modelsData)).toBe(true);
    expect(
      isSafeSettings(internalState, { teamMembers, modelsData }),
    ).toBe(false);
  });

  it("ignores disabled members and members using the chat model", () => {
    const modelsData = [
      { id: "external-model", name: "External Model", external: true },
    ];
    expect(
      teamHasExternalModel(
        [
          { slug: "ada", enabled: false, model: "external-model" },
          { slug: "clara", enabled: true, model: "internal" },
        ],
        modelsData,
      ),
    ).toBe(false);
  });
});
