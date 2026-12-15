# Suggest replies for characters (toggle below output sharing)

- **Workspace toggle.** `teamSuggestReplies` (default on, synced with the workspace) appears as
  "Suggest replies for characters" / "Antwortvorschläge für Charaktere" directly under the
  share-team-output toggle. Off, rounds stop generating follow-up suggestions and the per-member
  lightbulb is hidden and ignored.
- **Character reply suggestions.** Each member row has a lightbulb action that asks that character
  for up to three short replies the user could send next; they are stored as
  `meta.teamSuggestions` on the latest assistant message and rendered as clickable prompt chips.
  The play button now sits left of the member's enable switch as requested.
- **Meta chat parity.** `list_team_members` reports reply suggestions and `TEAM_MEMBER` op `suggest`
  proposes toggling them through the confirm/revert card. Guide and docs updated.
