import { modelSupportsTools } from "../apis/agentEndpoints";
import { brandChatTool } from "../config/brandFeatures";

/**
 * The app-side function tools a brand feature contributes to this chat, or null
 * when there is nothing to offer.
 *
 * A model without tool support never gets one. The request may also use the
 * tool gateway for server-side tools (web search, image generation, ...); the
 * function tools are carried alongside the gateway's tool list.
 */
export function brandChatToolsFor({ model, persona } = {}) {
  if (!modelSupportsTools(model)) return null;
  return brandChatTool({ model, persona });
}
