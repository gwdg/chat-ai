const unquote = (value) =>
  String(value || "")
    .trim()
    .replace(/^"(.*)"$/s, "$1")
    .replace(/^'(.*)'$/s, "$1");

function parseValue(raw) {
  const value = String(raw || "").trim();
  if (value.startsWith("[") && value.endsWith("]")) {
    return value
      .slice(1, -1)
      .split(",")
      .map(unquote)
      .filter(Boolean);
  }
  return unquote(value);
}

/** Small YAML-frontmatter reader for the SKILL.md fields we use. */
export function parseSkillFrontmatter(text) {
  const source = String(text || "").replace(/\r\n/g, "\n");
  if (!source.startsWith("---\n")) {
    return { meta: {}, body: source.trim() };
  }
  const end = source.indexOf("\n---", 4);
  if (end < 0) return { meta: {}, body: source.trim() };
  const header = source.slice(4, end);
  const body = source.slice(end + 4).replace(/^\s*\n/, "").trim();
  const meta = {};
  const lines = header.split("\n");
  let listKey = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const listMatch = line.match(/^\s*-\s+(.+)$/);
    if (listMatch && listKey) {
      meta[listKey] = [...(meta[listKey] || []), unquote(listMatch[1])];
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!match) {
      listKey = null;
      continue;
    }
    const [, key, raw] = match;
    const scalar = raw.trim();
    if (/^[>|][+-]?$/.test(scalar)) {
      const folded = scalar.startsWith(">");
      const block = [];
      let indent = null;
      while (i + 1 < lines.length) {
        const next = lines[i + 1];
        if (next.trim() && !/^\s+/.test(next)) break;
        if (next.trim()) {
          const currentIndent = next.match(/^\s*/)[0].length;
          if (indent === null) indent = currentIndent;
          block.push(next.slice(Math.min(indent, currentIndent)));
        } else {
          block.push("");
        }
        i += 1;
      }
      meta[key] = folded
        ? block.join(" ").replace(/\s+/g, " ").trim()
        : block.join("\n").trim();
      listKey = null;
    } else if (scalar === "") {
      meta[key] = [];
      listKey = key;
    } else {
      meta[key] = parseValue(raw);
      listKey = null;
    }
  }
  return { meta, body };
}

export function parseSkill(text, fallbackName = "") {
  const { meta, body } = parseSkillFrontmatter(text);
  const allowed = meta["allowed-tools"] ?? meta.allowed_tools ?? [];
  return {
    name: String(meta.name || fallbackName || "").trim(),
    description: String(meta.description || "").trim(),
    version: String(meta.version || "").trim(),
    author: String(meta.author || "").trim(),
    allowedTools: Array.isArray(allowed)
      ? allowed
      : String(allowed || "")
          .split(/[,\s]+/)
          .map((item) => item.trim())
          .filter(Boolean),
    content: body,
  };
}

