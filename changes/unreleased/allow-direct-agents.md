# Opt-in direct OpenCode agents on non-loopback origins

A direct `opencode serve` connection was only offered when Chat AI itself was
opened from `localhost`/`127.0.0.1`/`::1`. A trusted test stack reached through
another hostname therefore could not create or use a direct agent at all, even
with the `agents` module on.

`allowDirectAgents: true` in `front.json` (`VITE_ALLOW_DIRECT_AGENTS`, mapped in
`vite.config.js`) now skips the loopback check in `apis/agentAccess.js`:
`AddAgentModal` offers the "OpenCode server" tab from any hostname and
`opencodeAgents#rawRequest` lets the calls through. It is off by default.

This hands the OpenCode shell and project files to every visitor of that origin,
so it is for a test stack only, never a student or public deployment. There,
agents stay on the SAIA agent service (`/agents` or the `saia-agent` tunnel).
