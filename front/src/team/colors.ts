/**
 * A stable mild colour per teammate. It is derived from the slug, so the same
 * member keeps its colour in the panel and in the transcript without storing it.
 * The palette avoids the daisyUI semantic colours (error, warning, success) so a
 * name never reads as a status.
 */
export const TEAM_COLORS = [
  "#c2410c",
  "#0e7490",
  "#7c3aed",
  "#be185d",
  "#15803d",
  "#a16207",
  "#4f46e5",
  "#0f766e",
];

export function teamColor(key: string): string {
  const value = String(key || "");
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return TEAM_COLORS[hash % TEAM_COLORS.length];
}
