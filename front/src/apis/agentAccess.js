// Which agent connections the browser is allowed to make itself.
//
// In a deployment every agent lives behind SAIA: the browser reaches the agent
// service through the gateway, and its per-agent OpenCode backends through the
// service proxy. A direct `opencode serve` connection is allowed from a Chat AI
// that is opened from the same machine (loopback) and, always, when the agent's
// own server URL is loopback: a local OpenCode is the browser user's own
// process, whichever origin served the app. `apis/opencodeAgents.js` enforces
// this for every request, and the add/edit dialog offers direct mode whenever
// the configured server is local.
//
// A deployment that deliberately runs a trusted test stack on another hostname
// can opt out of the loopback check with `allowDirectAgents: true` in its
// config. That is not a safe default: the OpenCode API runs commands in its
// project directory, so only use it where every visitor may reach that server.
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

/** True for a loopback hostname, with or without the IPv6 brackets. */
export const isLoopbackHost = (hostname) =>
  LOOPBACK_HOSTS.has(
    String(hostname ?? "")
      .trim()
      .toLowerCase()
      .replace(/^\[|\]$/g, ""),
  );

const appHostname = () =>
  typeof window === "undefined" ? "" : window.location.hostname;

/** The deployment config opted into direct OpenCode connections on any host. */
export const directAgentsForced = () =>
  String(import.meta.env.VITE_ALLOW_DIRECT_AGENTS ?? "").toLowerCase() === "true";

/** Direct OpenCode connections are allowed when the app runs locally or opted in. */
export const directAgentAccessAllowed = (hostname = appHostname()) =>
  directAgentsForced() || isLoopbackHost(hostname);

/**
 * True when the agent points at a loopback OpenCode server.
 *
 * A local `opencode serve` is reachable from the browser on that machine no
 * matter which origin served Chat AI: `127.0.0.1` is the user's own computer,
 * not the web server. Such an agent must always be able to connect directly.
 */
export const isLocalAgentServer = (agent) => {
  try {
    return isLoopbackHost(new URL(String(agent?.serverUrl ?? "")).hostname);
  } catch {
    // A relative/service proxy URL (`/agents/<id>/opencode`) is not loopback.
    return false;
  }
};

/**
 * The full direct-connection rule for one agent.
 *
 * A local OpenCode server is always allowed; any other direct server still
 * needs a locally opened Chat AI or `allowDirectAgents`. A service-managed
 * agent is unaffected (it never uses this check).
 */
export const directAgentAccessAllowedFor = (agent, hostname = appHostname()) =>
  directAgentAccessAllowed(hostname) || isLocalAgentServer(agent);

/** The agent is served by the agent service, which is reachable through SAIA. */
export const isServiceManagedAgent = (agent) =>
  Boolean(agent?.serviceAgentId);
