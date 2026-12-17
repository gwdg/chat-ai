import {
  useChatWorkspaces,
  useTeamParticipantsFor,
  useWorkspaceList,
} from "../db/workspaceDb";

/**
 * Enabled members of the teams attached to a conversation, excluding members of
 * paused workspaces. Shared by the prompt's @mention list and the data-safety
 * indicators so an external team model marks the chat unsafe everywhere.
 */
export function useActiveTeamMembers(conversationId) {
  const chatWorkspaces = useChatWorkspaces(conversationId);
  const teamWorkspaceIds = [
    ...new Set(chatWorkspaces.map((link) => link?.workspaceId).filter(Boolean)),
  ];
  const teamParticipants = useTeamParticipantsFor(teamWorkspaceIds);
  const workspaceRows = useWorkspaceList() ?? [];
  const pausedTeams = new Set(
    workspaceRows
      .filter((row) => row.teamEnabled === false)
      .map((row) => row.id),
  );
  return teamParticipants.filter(
    (member) =>
      member.enabled !== false &&
      teamWorkspaceIds.includes(member.workspaceId) &&
      !pausedTeams.has(member.workspaceId),
  );
}
