# Local OpenCode always connects directly, never through the tunnel

A local `opencode serve` was only reachable when Chat AI itself was opened from
`localhost`, and an agent that had ever been managed by the agent service kept
its `serviceAgentId` after being switched to a direct server. That left the
browser calling `/agents/<id>` through the `saia-agent` tunnel instead of the
local server.

`apis/agentAccess.js` now treats any agent whose own `serverUrl` is loopback as
direct, wherever Chat AI was served from, and `opencodeAgents#rawRequest`
allows and never tunnels it. `AddAgentModal` offers the direct option when the
configured default server is loopback, and switching a service agent to a direct
server now clears `serviceAgentId`/`serviceManaged`/`projectId` explicitly; the
agent store also repairs existing rows that were left with a stale service id.
When `agentServiceDevProxy` (or `AGENT_SERVICE_DEV_PROXY`) names a local agent
service, Vite forces the direct `/agents` path in development instead of the
tunnel, so the OpenCode it runs is reached directly.

Remote direct servers still need a locally opened Chat AI or
`allowDirectAgents: true`, and the tunnel remains the transport for a
service-managed agent on a deployment without an `/agents` route.
