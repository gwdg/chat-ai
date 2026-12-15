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
 * model, gateway web search while the toolset is active, a user MCP server, or
 * an active teammate whose own model is external. The browser agent does not
 * use the gateway web search; it calls MCP servers itself, so only `tools.mcp`
 * matters there.
 */
export function isSafeSettings(
  localState,
  { teamMembers = [], modelsData = [] } = {},
) {
  const externalModel =
    isExternalModel(localState?.settings?.model) ||
    teamHasExternalModel(teamMembers, modelsData);

  const toolsEnabled = !!localState?.settings?.enable_tools && !isAgentEnabled();
  const tools = localState?.settings?.tools || {};

  const webSearchEnabled =
    toolsEnabled &&
    (localState?.settings?.enable_web_search ||
      !!tools.web_search ||
      !!tools.fetch_url);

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
