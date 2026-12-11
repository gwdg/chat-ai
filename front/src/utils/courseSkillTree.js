// Geometry for the course's skill tree.
//
// The skills document is a directed acyclic graph: every skill may name the
// skills that are its prerequisites. The page renders it as layers, where a
// skill's depth is one more than the deepest prerequisite, so every edge points
// from left to right and a chain reads in learning order. This module is pure
// so the layout can be tested without a DOM or a renderer.

export const SKILL_NODE_WIDTH = 224;
export const SKILL_NODE_HEIGHT = 68;
export const SKILL_TREE_COLUMN_GAP = 68;
export const SKILL_TREE_ROW_GAP = 16;
export const SKILL_TREE_PADDING = 24;

/**
 * Build the nodes and edges of the skill tree.
 *
 * @param {Array<object>} skills normalized skills from `parseSkillsDocument`
 * @param {{topicKey?: string}} [options] limit the tree to one topic and the
 *   transitive prerequisites that topic needs
 */
export function buildSkillTree(skills, { topicKey = "" } = {}) {
  const list = Array.isArray(skills) ? skills : [];
  const byKey = new Map();
  const order = new Map();
  list.forEach((skill, index) => {
    byKey.set(skill.key, skill);
    order.set(skill.key, index);
  });

  const wanted = new Set();
  if (topicKey) {
    const include = (key) => {
      if (wanted.has(key)) return;
      const skill = byKey.get(key);
      if (!skill) return;
      wanted.add(key);
      for (const prerequisite of skill.prerequisites || []) include(prerequisite);
    };
    for (const skill of list) {
      if (skill.topicKey === topicKey) include(skill.key);
    }
  }

  const included = topicKey
    ? list.filter((skill) => wanted.has(skill.key))
    : [...list];

  const depths = new Map();
  const visiting = new Set();
  const depthOf = (key) => {
    if (depths.has(key)) return depths.get(key);
    if (visiting.has(key)) return 0;
    visiting.add(key);
    const skill = byKey.get(key);
    const prerequisites = (skill?.prerequisites || []).filter((value) =>
      byKey.has(value),
    );
    const depth = prerequisites.length
      ? 1 + Math.max(...prerequisites.map(depthOf))
      : 0;
    visiting.delete(key);
    depths.set(key, depth);
    return depth;
  };

  const layers = [];
  for (const skill of included) {
    const depth = depthOf(skill.key);
    if (!layers[depth]) layers[depth] = [];
    layers[depth].push(skill);
  }
  for (const layer of layers) {
    layer?.sort((a, b) => (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0));
  }

  let tallest = 0;
  for (const layer of layers) {
    if (layer?.length) tallest = Math.max(tallest, layer.length);
  }

  const nodes = [];
  const nodeByKey = new Map();
  let maxDepth = 0;
  layers.forEach((layer, depth) => {
    for (const [index, skill] of (layer || []).entries()) {
      maxDepth = Math.max(maxDepth, depth);
      const node = {
        skill,
        depth,
        x: SKILL_TREE_PADDING + depth * (SKILL_NODE_WIDTH + SKILL_TREE_COLUMN_GAP),
        y: SKILL_TREE_PADDING + index * (SKILL_NODE_HEIGHT + SKILL_TREE_ROW_GAP),
        width: SKILL_NODE_WIDTH,
        height: SKILL_NODE_HEIGHT,
      };
      nodes.push(node);
      nodeByKey.set(skill.key, node);
    }
  });

  const edges = [];
  for (const skill of included) {
    for (const prerequisite of skill.prerequisites || []) {
      const from = nodeByKey.get(prerequisite);
      const to = nodeByKey.get(skill.key);
      if (from && to) edges.push({ from, to });
    }
  }

  const layerCount = layers.filter((layer) => layer?.length).length;
  const columns = nodes.length ? maxDepth + 1 : 1;
  const width =
    SKILL_TREE_PADDING * 2 +
    columns * (SKILL_NODE_WIDTH + SKILL_TREE_COLUMN_GAP) -
    SKILL_TREE_COLUMN_GAP;
  const height =
    SKILL_TREE_PADDING * 2 +
    Math.max(tallest, 1) * (SKILL_NODE_HEIGHT + SKILL_TREE_ROW_GAP) -
    SKILL_TREE_ROW_GAP;

  return { nodes, edges, width, height, layerCount };
}

/** The cubic path of one prerequisite edge, right edge to left edge. */
export function skillTreeEdgePath(edge) {
  const fromX = edge.from.x + edge.from.width;
  const fromY = edge.from.y + edge.from.height / 2;
  const toX = edge.to.x;
  const toY = edge.to.y + edge.to.height / 2;
  const middle = (fromX + toX) / 2;
  return `M ${fromX} ${fromY} C ${middle} ${fromY}, ${middle} ${toY}, ${toX} ${toY}`;
}
