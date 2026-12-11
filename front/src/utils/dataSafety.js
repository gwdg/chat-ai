import { isAgentEnabled } from "../apis/agentEndpoints";
import { isDataClassificationConfidential } from "../config/dataClassification";
import { isExternalModel } from "./modelExternality";

/**
 * Whether the chat's settings keep data inside the trusted boundary.
 *
 * This is the same rule the header's data-safety indicator uses: an external
 * model, gateway web search while the toolset is active, or a user MCP server.
 * The browser agent does not use the gateway web search; it calls MCP servers
 * itself, so only `tools.mcp` matters there.
 */
export function isSafeSettings(localState) {
  const externalModel = isExternalModel(localState?.settings?.model);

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
export function isDataClassificationBlocked(localState) {
  return (
    isDataClassificationConfidential(localState) && !isSafeSettings(localState)
  );
}
