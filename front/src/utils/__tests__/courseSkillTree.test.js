import { describe, expect, it } from "vitest";

import {
  buildSkillTree,
  skillTreeEdgePath,
  SKILL_NODE_WIDTH,
} from "../courseSkillTree";

const skill = (key, topicKey, prerequisites = []) => ({
  key,
  topicKey,
  name: key,
  concept: key,
  description: "",
  prerequisites,
});

const skills = [
  skill("a", "one"),
  skill("b", "one", ["a"]),
  skill("c", "one", ["b"]),
  skill("d", "two"),
];

describe("buildSkillTree", () => {
  it("puts every skill one layer after its deepest prerequisite", () => {
    const tree = buildSkillTree(skills);
    const byKey = new Map(tree.nodes.map((node) => [node.skill.key, node]));
    expect(byKey.get("a").depth).toBe(0);
    expect(byKey.get("b").depth).toBe(1);
    expect(byKey.get("c").depth).toBe(2);
    expect(byKey.get("d").depth).toBe(0);
    expect(tree.edges).toHaveLength(2);
    expect(tree.width).toBeGreaterThan(SKILL_NODE_WIDTH * 2);
  });

  it("keeps a topic and its transitive prerequisites", () => {
    const tree = buildSkillTree(skills, { topicKey: "one" });
    expect(tree.nodes.map((node) => node.skill.key).sort()).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(tree.edges).toHaveLength(2);
  });

  it("ignores an unknown prerequisite and survives a cycle", () => {
    const cyclic = [
      skill("a", "one", ["b"]),
      skill("b", "one", ["a"]),
      skill("c", "one", ["missing"]),
    ];
    const tree = buildSkillTree(cyclic);
    expect(tree.nodes).toHaveLength(3);
    expect(tree.edges).toHaveLength(2);
  });

  it("returns an empty layout for no skills", () => {
    const tree = buildSkillTree([]);
    expect(tree.nodes).toEqual([]);
    expect(tree.edges).toEqual([]);
    expect(tree.width).toBeGreaterThan(0);
  });
});

describe("skillTreeEdgePath", () => {
  it("draws from the prerequisite's right edge to the skill's left edge", () => {
    const tree = buildSkillTree(skills);
    const edge = tree.edges.find((item) => item.to.skill.key === "b");
    const path = skillTreeEdgePath(edge);
    expect(path).toMatch(
      new RegExp(`^M ${edge.from.x + edge.from.width} `),
    );
    expect(path).toContain(`C `);
    expect(path).toContain(`${edge.to.x} `);
  });
});
