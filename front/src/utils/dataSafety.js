import { isAgentEnabled } from "../apis/agentEndpoints";
import { isDataClassificationConfidential } from "../config/dataClassification";
import { isExternalModel } from "./modelExternality";

/**
 * True when an active team member overrides the chat model with an external
 * model, so the team can send prompts or files outside the trusted boundary.
 */
export function teamHasExternalModel(teamMembers = [], modelsData = []) {
  const byId = new Map(
    (Array.isArray(modelsData) ? modelsData : [])
      .filter((model) => model?.id)
      .map((model) => [model.id, model]),
  );
  return (Array.isArray(teamMembers) ? teamMembers : []).some((member) => {
    if (!member || member.enabled === false || !member.model) return false;
    return isExternalModel(byId.get(member.model));
  });
}

/**
 * Whether the chat's settings keep data inside the trusted boundary.
 *
 * This is the same rule the header's data-safety indicator uses: an external
 * model, web search, a user MCP server, or an active teammate whose own model
 * is external. Web search leaves the boundary in both workflows — the plain
 * path and the agent's own `web_search` tool — so the agent module does not
 * exempt it from the check.
 */
export function isSafeSettings(
  localState,
  { teamMembers = [], modelsData = [] } = {},
) {
  const externalModel =
    isExternalModel(localState?.settings?.model) ||
    teamHasExternalModel(teamMembers, modelsData);
  const settings = localState?.settings || {};
  const tools = settings.tools || {};

  // In the agent module the master `enable_tools` switch is not used: the
  // per-tool switches decide, in both the agentic and the plain browser path.
  const toolsActive = isAgentEnabled() || !!settings.enable_tools;
  const webSearchEnabled =
    toolsActive &&
    (settings.enable_web_search === true ||
      tools.web_search === true ||
      tools.fetch_url === true);

  const mcpEnabled = !!tools.mcp;

  return !(externalModel || webSearchEnabled || mcpEnabled);
}

/**
 * A confidential chat may only be sent while its settings are safe. A public
 * chat keeps the advisory warning instead of blocking the send.
 */
export function isDataClassificationBlocked(localState, safetyContext) {
  return (
    isDataClassificationConfidential(localState) &&
    !isSafeSettings(localState, safetyContext)
  );
}
