Show the Slurm job expiry and keep agent session state current

`GET /engine/agents` rows carry the service status and `slurm_expires_at`; the
local store now refreshes those two fields on existing agents without touching
the agent's own timestamp, and the agent view shows "Slurm ends in …" refreshed
only while the tab is visible. Expiry is loaded even when the sidebar is not
rendered, and a hidden tab skips the poll entirely.

Session rows show a status dot, idle sessions are listed again, unnamed sessions
get a stable number, and the last user message time is cached per session so the
sidebar and the expiry poll stop re-reading every session's messages.
