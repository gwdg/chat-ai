Workspace and topic pages keep their chat settings and system prompt, and new
chats created there inherit ALL of those settings; a memory group can also be
assigned to a workspace or topic so new chats inherit it unless the chat
chooses its own group.

- Workspace and topic rows keep `memoryGroupId`, full `settings` and
  `systemPrompt` (unindexed; no Dexie version bump). Changes made in the
  workspace/topic composer are persisted and restored on reload/switch.
- The Workspace menu picks a workspace's group; editing a topic picks its
  group. The new-chat `+` next to a workspace or topic says new chats inherit
  its settings.
- New chats in a workspace (including the workspace `+`, composer and sidebar
  new chat) or topic copy the inherited settings, system prompt and memory
  group into the new chat; explicit per-chat overrides still work. Sending/
  learning memories and Meta chat writes follow the same resolution.
- Workspace and topic sync carry the settings, system prompt and group;
  `list_workspaces`/`list_topics` report the group, and the Meta chat can
  propose `SET_WORKSPACE_SETTING` / `SET_TOPIC_SETTING` with key
  `memory_group` (accept and revert).
- Adds/updates the `workspace_memory_group` feature guide.
