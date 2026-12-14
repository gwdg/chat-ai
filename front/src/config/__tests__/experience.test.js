import { describe, expect, it } from "vitest";

import {
  EXPERIENCE_AREAS,
  brandExperiencePolicy,
  experienceRank,
  experienceRoleCap,
  experienceShowsArea,
  minExperienceLevel,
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
    // Intermediate is a reading level until the edit switches are turned on.
    for (const area of EXPERIENCE_AREAS) {
      expect(experienceShowsArea(resolved, area)).toBe(true);
      expect(resolved.manage[area]).toBe(false);
    }
  });

  it("honors the per-area switches at Intermediate and Advanced", () => {
    const resolved = resolveExperience({
      stored: stored("advanced", {
        arcanas: true,
        mcp_servers: false,
        agents: true,
      }),
      brand: brand(),
    });
    expect(resolved.manage).toEqual({
      arcanas: true,
      mcp_servers: false,
      agents: true,
    });
  });

  it("reads the deprecated advanced_mode alias when no level is stored", () => {
    expect(
      resolveExperience({ stored: { advanced_mode: true }, brand: brand() })
        .requestedLevel,
    ).toBe("advanced");
    expect(
      resolveExperience({ stored: { advanced_mode: false }, brand: brand() })
        .level,
    ).toBe("beginner");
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
