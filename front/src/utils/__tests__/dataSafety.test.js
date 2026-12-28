import { afterEach, describe, expect, it } from "vitest";

import {
  isDataClassificationBlocked,
  isSafeSettings,
  teamHasExternalModel,
} from "../dataSafety";

const originalAgent = import.meta.env.VITE_MODULE_AGENT;

afterEach(() => {
  if (originalAgent === undefined) delete import.meta.env.VITE_MODULE_AGENT;
  else import.meta.env.VITE_MODULE_AGENT = originalAgent;
});

const state = (settings = {}) => ({
  id: "chat-1",
  settings: {
    model: { id: "internal", name: "Internal" },
    tools: {},
    ...settings,
  },
});

describe("isSafeSettings", () => {
  it("treats web search as leaving the boundary with the agent module on", () => {
    // In the agent module the master enable_tools switch is not used: the
    // per-tool switches decide, so the indicator must follow them.
    expect(
      isSafeSettings(state({ enable_tools: false, tools: { web_search: true } })),
    ).toBe(false);
    expect(
      isSafeSettings(state({ tools: { fetch_url: true } })),
    ).toBe(false);
    expect(
      isSafeSettings(state({ enable_web_search: true })),
    ).toBe(false);
  });

  it("stays safe with the agent module on and every tool off", () => {
    expect(
      isSafeSettings(
        state({
          enable_tools: false,
          tools: { web_search: false, fetch_url: false, mcp: false },
        }),
      ),
    ).toBe(true);
  });

  it("still warns for MCP and for an external model", () => {
    expect(isSafeSettings(state({ tools: { mcp: true } }))).toBe(false);
    expect(
      isSafeSettings(state({ model: { id: "ext", name: "Ext", external: true } })),
    ).toBe(false);
  });

  it("ignores the tool switches until enable_tools is on when the agent module is off", () => {
    import.meta.env.VITE_MODULE_AGENT = "false";
    expect(
      isSafeSettings(state({ enable_tools: false, tools: { web_search: true } })),
    ).toBe(true);
    expect(
      isSafeSettings(state({ enable_tools: true, tools: { web_search: true } })),
    ).toBe(false);
  });
});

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

describe("isDataClassificationBlocked", () => {
  it("blocks a confidential chat whose web search is still on", () => {
    expect(
      isDataClassificationBlocked(
        state({
          data_classification: "confidential",
          tools: { web_search: true },
        }),
      ),
    ).toBe(true);
  });

  it("keeps a public chat advisory instead of blocking the send", () => {
    expect(
      isDataClassificationBlocked(
        state({ data_classification: "public", tools: { web_search: true } }),
      ),
    ).toBe(false);
  });

  it("does not block a confidential chat with no boundary-crossing option", () => {
    expect(
      isDataClassificationBlocked(
        state({
          data_classification: "confidential",
          tools: { web_search: false, fetch_url: false, mcp: false },
        }),
      ),
    ).toBe(false);
  });
});
