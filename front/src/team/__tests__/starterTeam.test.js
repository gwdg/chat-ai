import { describe, expect, it } from "vitest";

import {
  STARTER_TEAM,
  participantRole,
  starterPromptPath,
  starterTeamFor,
} from "../starterTeam";
import { TEAM_TOOLS } from "../prompt";

describe("starter team", () => {
  it("ships five distinct scientific roles", () => {
    expect(STARTER_TEAM).toHaveLength(5);
    expect(new Set(STARTER_TEAM.map((member) => member.slug)).size).toBe(5);
    for (const member of STARTER_TEAM) {
      expect(member.name.length).toBeGreaterThan(2);
      expect(member.prompt.startsWith(`# ${member.name}`)).toBe(true);
      // Each file states its output shape and its rules, not only a role name.
      expect(member.prompt).toContain("## ");
      expect(member.prompt.length).toBeGreaterThan(400);
    }
  });

  it("places every member under agents/<slug>/AGENTS.md", () => {
    expect(starterPromptPath("analyst")).toBe("agents/analyst/AGENTS.md");
  });

  it("takes the panel's role line from the first prose paragraph", () => {
    const role = participantRole(
      "# Note-taker\n\nYou keep the protocol.\n\n## Rules\n- one",
    );
    expect(role).toBe("You keep the protocol.");
    expect(participantRole("")).toBe("");
  });

  it("writes the starter files in the interface language", () => {
    const german = starterTeamFor("de");
    expect(german).toHaveLength(5);
    expect(german.map((member) => member.name)).toEqual([
      "Protokoll",
      "Analyse",
      "Review",
      "Bibliothek",
      "Synthese",
    ]);
    // Same slugs, so the two languages describe the same roles.
    expect(german.map((member) => member.slug)).toEqual(
      STARTER_TEAM.map((member) => member.slug),
    );
    expect(german[0].prompt).toContain("Du führst das Protokoll");
    expect(starterTeamFor("en")).toBe(STARTER_TEAM);
  });

  it("offers only read tools", () => {
    expect(TEAM_TOOLS.map((tool) => tool.function.name)).toEqual([
      "list_files",
      "read_file",
    ]);
  });
});
