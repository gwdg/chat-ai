/**
 * The live state of a team round, shared between the hook that runs it (mounted by
 * `ChatPage`) and the right panel's Team tab, which may be folded away and
 * remounted while the round continues.
 */
export type TeamRoundSnapshot = {
  running: boolean;
  turn: number;
  speaker: string | null;
  round: number;
  /** Why the chair picked the current speaker, when it said so. */
  reason: string | null;
  /** Whether the chat's auto-answer switch is on (from the conversation settings). */
  auto: boolean;
  /** The newest content is a team round, so "Undo last round" applies. */
  canUndoRound: boolean;
};

let snapshot: TeamRoundSnapshot = {
  running: false,
  turn: 0,
  speaker: null,
  round: 0,
  reason: null,
  auto: true,
  canUndoRound: false,
};

const listeners = new Set<() => void>();

export const getTeamRound = () => snapshot;

export function updateTeamRound(patch: Partial<TeamRoundSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  for (const listener of listeners) listener();
}

export function subscribeTeamRound(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
