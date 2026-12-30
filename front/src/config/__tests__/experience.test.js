import { describe, expect, it } from "vitest";

import {
  EXPERIENCE_AREAS,
  brandExperiencePolicy,
  experienceDefaults,
  experienceRank,
  experienceRoleCap,
  experienceShowsArea,
  minExperienceLevel,
  resolveAgenticMode,
  normalizeExperienceLevel,
  resolveExperience,
} from "../experience";

const advancedManage = { arcanas: true, mcp_servers: true, agents: true };

const stored = (level, manage = advancedManage) => ({
  experience: { level, manage },
});

const brand = (restrictions = {}) => ({ id: "test-brand", restrictions });

describe("experience levels", () => {
  it("orders the three levels and normalizes unknown values", () => {
    expect(experienceRank("beginner")).toBe(0);
    expect(experienceRank("intermediate")).toBe(1);
    expect(experienceRank("advanced")).toBe(2);
    expect(normalizeExperienceLevel("bogus")).toBe("beginner");
    expect(minExperienceLevel("advanced", "intermediate")).toBe(
      "intermediate",
    );
  });

  it("starts a new account at Beginner", () => {
    const resolved = resolveExperience({ stored: {}, brand: brand() });
    expect(resolved.level).toBe("beginner");
    expect(resolved.seesAdvancedAreas).toBe(false);
    expect(resolved.seesWorkspaces).toBe(false);
    expect(resolved.showsConfiguration).toBe(false);
    for (const area of EXPERIENCE_AREAS) {
      expect(resolved.manage[area]).toBe(false);
      expect(resolved.canManage(area)).toBe(false);
      expect(experienceShowsArea(resolved, area)).toBe(false);
    }
  });

  it("shows the integration areas from Intermediate but keeps edits off", () => {
    const resolved = resolveExperience({
      stored: stored("intermediate", {
        arcanas: false,
        mcp_servers: false,
        agents: false,
      }),
      brand: brand(),
    });
    expect(resolved.level).toBe("intermediate");
    expect(resolved.seesAdvancedAreas).toBe(true);
    expect(resolved.seesWorkspaces).toBe(true);
    expect(resolved.showsConfiguration).toBe(true);
    // Intermediate shows Arcanas and MCP servers; Agents are an Advanced area.
    expect(experienceShowsArea(resolved, "arcanas")).toBe(true);
    expect(experienceShowsArea(resolved, "mcp_servers")).toBe(true);
    expect(experienceShowsArea(resolved, "agents")).toBe(false);
    expect(resolved.seesAgents).toBe(false);
    // Editing advanced areas is an Advanced capability.
    for (const area of EXPERIENCE_AREAS) {
      expect(resolved.manage[area]).toBe(false);
    }
  });

  it("honors the per-area switches at Advanced only", () => {
    const resolved = resolveExperience({
      stored: stored("advanced", {
        arcanas: true,
        mcp_servers: false,
        agents: true,
      }),
      brand: brand(),
    });
    // MCP server management has no read-only switch: Advanced is the capability,
    // so a stored `false` does not take it away.
    expect(resolved.manage).toEqual({
      arcanas: true,
      mcp_servers: true,
      agents: true,
    });
    expect(resolved.seesAgents).toBe(true);

    const intermediate = resolveExperience({
      stored: stored("intermediate", {
        arcanas: true,
        mcp_servers: true,
        agents: true,
      }),
      brand: brand(),
    });
    expect(intermediate.manage).toEqual({
      arcanas: false,
      mcp_servers: false,
      agents: false,
    });
  });

  it("applies the Advanced interface choices only at Advanced", () => {
    const storedSettings = {
      experience: {
        level: "advanced",
        manage: {},
        ui: { tools: false, files: false },
      },
    };
    const advanced = resolveExperience({ stored: storedSettings, brand: brand() });
    expect(advanced.ui.tools).toBe(false);
    expect(advanced.ui.files).toBe(false);
    expect(advanced.ui.model_selector).toBe(true);

    const intermediate = resolveExperience({
      stored: { ...storedSettings, experience: { ...storedSettings.experience, level: "intermediate" } },
      brand: brand(),
    });
    // A lower level owns its preset; the stored Advanced choices come back when
    // the user returns to Advanced.
    expect(intermediate.ui.tools).toBe(true);
    expect(intermediate.ui.files).toBe(true);
  });

  it("exposes one level-defaults table", () => {
    expect(experienceDefaults("beginner")).toMatchObject({
      agenticMode: false,
      followUpSuggestions: true,
      messageTimestamps: true,
      memoryGroup: "default",
      autoSync: false,
      samplingControls: false,
      titleOnce: false,
    });
    expect(experienceDefaults("intermediate")).toMatchObject({
      agenticMode: true,
      followUpSuggestions: false,
      messageTimestamps: false,
      memoryGroup: null,
      autoSync: true,
      samplingControls: false,
      titleOnce: false,
    });
    expect(experienceDefaults("advanced")).toMatchObject({
      agenticMode: true,
      followUpSuggestions: false,
      messageTimestamps: false,
      memoryGroup: null,
      autoSync: true,
      samplingControls: true,
      titleOnce: true,
    });
  });

  it("resolves the effective Agentic mode by level", () => {
    expect(resolveAgenticMode("beginner", true)).toBe(false);
    expect(resolveAgenticMode("intermediate", false)).toBe(true);
    expect(resolveAgenticMode("advanced", undefined)).toBe(true);
    expect(resolveAgenticMode("advanced", false)).toBe(false);
  });
});

describe("experience ceilings", () => {
  it("lets the user choose lower than the brand ceiling", () => {
    const resolved = resolveExperience({
      stored: stored("beginner"),
      brand: brand({ experience: { maxLevel: "advanced" } }),
    });
    expect(resolved.level).toBe("beginner");
    expect(resolved.ceiling).toBe("advanced");
  });

  it("caps the level at the brand maximum", () => {
    const resolved = resolveExperience({
      stored: stored("advanced"),
      brand: brand({ experience: { maxLevel: "intermediate" } }),
    });
    expect(resolved.requestedLevel).toBe("advanced");
    expect(resolved.level).toBe("intermediate");
    expect(resolved.ceiling).toBe("intermediate");
  });

  it("pins the level when the brand locks it", () => {
    const resolved = resolveExperience({
      stored: stored("beginner"),
      brand: brand({
        experience: { maxLevel: "intermediate", lock: true },
      }),
    });
    expect(resolved.level).toBe("intermediate");
    expect(resolved.requestedLevel).toBe("beginner");
  });

  it("caps a GAIA student at Intermediate and leaves no edit switch", () => {
    const resolved = resolveExperience({
      stored: stored("advanced"),
      brand: { id: "gaia" },
    });
    expect(resolved.role).toBe("student");
    expect(resolved.level).toBe("intermediate");
    expect(resolved.ceiling).toBe("intermediate");
    for (const area of EXPERIENCE_AREAS) {
      expect(resolved.manage[area]).toBe(false);
    }
  });

  it("leaves a trainer at Advanced, without forcing the level up", () => {
    expect(experienceRoleCap({}, { id: "gaia-tutor" })).toBe("advanced");
    const resolved = resolveExperience({
      stored: stored("beginner"),
      brand: { id: "gaia-tutor" },
    });
    expect(resolved.role).toBe("trainer");
    expect(resolved.level).toBe("beginner");
    expect(resolved.ceiling).toBe("advanced");
  });

  it("uses a gateway course role over the brand mapping", () => {
    const resolved = resolveExperience({
      stored: stored("advanced"),
      brand: { id: "gaia" },
      userData: { course_role: "trainer" },
    });
    expect(resolved.role).toBe("trainer");
    expect(resolved.level).toBe("advanced");
  });

  it("accepts only narrowing brand manage flags", () => {
    const policy = brandExperiencePolicy(
      brand({
        experience: {
          manage: { arcanas: false, mcp_servers: true, agents: "yes" },
        },
      }),
    );
    expect(policy.manage).toEqual({
      arcanas: false,
      mcp_servers: true,
      agents: true,
    });

    const resolved = resolveExperience({
      stored: stored("advanced"),
      brand: brand({ experience: { manage: { arcanas: false } } }),
    });
    expect(resolved.manage.arcanas).toBe(false);
    expect(resolved.manage.mcp_servers).toBe(true);
  });
});
