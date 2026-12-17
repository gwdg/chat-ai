/**
 * How a team round shares information between its members and picks speakers.
 * The names follow MALLM's discussion paradigms (Becker et al., 2025), adapted
 * to a chat: `memory` is the original chair-led shared transcript, `relay`
 * hides everything except the previous answer, `report` lets members answer
 * independently without a chair and `debate` alternates critical replies.
 */
export const TEAM_DISCUSSION_PARADIGMS = [
  "memory",
  "relay",
  "report",
  "debate",
] as const;

export type TeamDiscussionParadigm = (typeof TEAM_DISCUSSION_PARADIGMS)[number];

export function normalizeTeamDiscussionParadigm(value: unknown): TeamDiscussionParadigm {
  return TEAM_DISCUSSION_PARADIGMS.includes(value as TeamDiscussionParadigm)
    ? (value as TeamDiscussionParadigm)
    : "memory";
}
