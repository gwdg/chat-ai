### Preload the sidebar lists before the app renders

On a slow phone a fresh page load could show empty Topics and Chats sections for several seconds before the conversation and topic lists appeared: the sidebar's live queries only start after mount, and the previous-list snapshot is empty on a cold start. `DatabaseGate` now loads the conversation, topic and workspace snapshots while the startup spinner is visible, so the first real render already has the rows. Opening `/` also checks the previous chat's metadata instead of hydrating the whole conversation twice before navigating.
