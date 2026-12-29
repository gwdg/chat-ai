import { describe, expect, it } from "vitest";
import { parseSkill } from "../skillFrontmatter";
import { addActiveSkill, buildSkillsPrompt, removeActiveSkill } from "../skills";

describe("skills", () => {
  it("parses skill frontmatter and allowed tools", () => {
    const skill = parseSkill(`---
name: report-writer
description: Draft a monthly report
allowed-tools: [read_file, web_search]
---
# Steps
1. Read the template.`, "fallback");
    expect(skill.name).toBe("report-writer");
    expect(skill.description).toBe("Draft a monthly report");
    expect(skill.allowedTools).toEqual(["read_file", "web_search"]);
    expect(skill.content).toContain("Read the template");
  });

  it("parses folded multi-line descriptions", () => {
    const skill = parseSkill(`---
name: brand-voice-enforcement
description: >
  Apply brand voice to content.
  Use it for emails and proposals.
---
Body`, "fallback");
    expect(skill.description).toBe(
      "Apply brand voice to content. Use it for emails and proposals.",
    );
  });

  it("activates, injects and removes a skill snapshot", () => {
    const snapshot = {
      id: "report",
      name: "Report",
      description: "Draft reports",
      content: "Read the template first.",
      source: "chat",
      resources: [{ path: "template.md", content: "Template body" }],
    };
    const settings = addActiveSkill({}, snapshot);
    const prompt = buildSkillsPrompt(settings.active_skills);
    expect(prompt).toContain("Read the template first.");
    expect(prompt).toContain("Template body");
    expect(removeActiveSkill(settings, "report").active_skills).toEqual([]);
  });
});
