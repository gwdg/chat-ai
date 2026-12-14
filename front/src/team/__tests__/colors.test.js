import { describe, expect, it } from "vitest";

import { TEAM_COLORS, teamColor } from "../colors";

describe("team colours", () => {
  it("is stable for a slug and spread across the palette", () => {
    expect(teamColor("ada")).toBe(teamColor("ada"));
    expect(TEAM_COLORS).toContain(teamColor("ada"));
    const used = new Set(
      ["ada", "timo", "lena", "yoda", "gerald", "clara", "mira", "marco"].map(
        (slug) => teamColor(slug),
      ),
    );
    expect(used.size).toBeGreaterThan(3);
  });

  it("tolerates an empty id", () => {
    expect(TEAM_COLORS).toContain(teamColor(""));
  });
});
