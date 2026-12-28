# Share team output with the chat model (default on)

- **Toggle in the Team tab.** A new workspace setting `teamShareOutput` (default on) appears as
  "Share team output with the chat model" / "Team-Ausgaben für das Chat-Modell freigeben" under
  Team active. It travels with the synced workspace record.
- **Core LLM sees team answers.** When on, both plain chat (`buildConversationForAPI`) and browser
  agent (`toAgentMessages`) include team messages as labeled `[Team member: Name]` assistant
  context, and the plain path adds a system note saying they are teammates' notes, not the model's
  own words. When off, team messages are filtered from the core model exactly as before.
- **Meta chat parity.** `list_team_members` reports the sharing state, and `TEAM_MEMBER` op `share`
  proposes toggling it through the confirm/revert card. Team messages now carry their `workspaceId`
  so the setting resolves per workspace.
