import { isBrandExternalAllowed, isBrandLocked } from "../config/brandPolicy.js";
import { courseRoleForBrand } from "../config/courseRoles.js";
import { brandThemes, currentBrand } from "../config/brands.js";
import { isFeatureEnabled } from "../config/deployment.js";
import { isDataClassificationEnabled } from "../config/dataClassification.js";
import {
  isAdvancedModeUseful,
  isArcanasEnabled,
  isSyncEnabled,
  isToolPanelAvailable,
} from "./modules";
import { isChatFeedbackEnabled } from "../apis/feedback.js";
import { parseArcanaShareRef } from "./arcanaShareLink";
import { normalizeMcpToolPolicies } from "../agent/mcp";
import { normalizeTeamDiscussionParadigm } from "../team/paradigm";
import {
  EXPERIENCE_LEVELS,
  EXPERIENCE_SWITCH_AREAS,
  EXPERIENCE_UI_PIECES,
} from "../config/experience.js";

const ACTION_TYPES =
  "CREATE_CHAT|RENAME_CHAT|MOVE_CHAT|PIN_CHAT|PIN_TOPIC|PIN_WORKSPACE|PIN_AGENT|SET_SETTING|SET_CONVERSATION_SETTING|SET_WORKSPACE_SETTING|SET_TOPIC_SETTING|WORKSPACE_LINK|AGENT_ACTION|AGENT_SESSION|MCP_SERVER|TEAM_MEMBER|MEMORY_GROUP|ADD_MEMORY|UPDATE_MEMORY|DELETE_MEMORY|CLEAR_MEMORIES|E2EE_ASSIGN";
const ACTION_SOURCE = `\\[\\[(${ACTION_TYPES}):\\s*(\\{[\\s\\S]*?\\})\\]\\]`;

const BARE_CLEAR_SOURCE =
  "\\[\\[(?:CLEAR_MEMORIES|CLEAR_ALL_MEMORIES|DELETE_ALL_MEMORIES)\\]\\]";

const SUPPORTED_SETTING_KEYS = new Set([
  "model",
  "memory_mode",
  "default_memory_group",
  "suggest_user_prompts",
  "html_render_mode",
  "html_load_external",
  "html_sanitization",
  "set_title_once",
  "render_typst",
  "render_latex",
  "render_graphviz",
  "render_vega",
  "render_chartjs",
  "collapse_reasoning_while_streaming",
  "document_conversion_mode",
  "conversation_summaries",
  "show_timestamps",
  "experience_level",
  "experience_manage",
  "experience_ui",
  "send_with_enter",
  "feedback_enabled",
  "feedback_send_transcripts",
  "mcp_tool_policy",
  "timeout",
  "sync_enabled",
  "sync_auto",
  "show_data_classification",
  // Interface settings (`interface_settings`), not `user_settings`. These are the
  // account-wide preferences; window state, counters, one-time flags and the
  // consent records stay out on purpose (see the read side in metaTools).
  "dark_mode",
  "theme",
  "conversation_sort",
  "conversation_grouping",
  "show_tour",
  "show_usage_in_sidebar",
  "warn_clear_history",
  "warn_close_chat",
  "warn_share_settings",
  "warn_regenerate",
  "warn_fork",
  "warn_workspace_delete",
  "warn_workspace_file_delete",
  "warn_restore_agent_sessions",
]);

/**
 * The interface settings a proposal may change, with the values they accept. They
 * live in a different Redux slice, so the apply path dispatches them separately
 * (see MetaActionCard); the parser still validates them here.
 */
export const INTERFACE_SETTING_KEYS = Object.freeze([
  "dark_mode",
  "theme",
  "conversation_sort",
  "conversation_grouping",
  "show_tour",
  "show_usage_in_sidebar",
  "warn_clear_history",
  "warn_close_chat",
  "warn_share_settings",
  "warn_regenerate",
  "warn_fork",
  "warn_workspace_delete",
  "warn_workspace_file_delete",
  "warn_restore_agent_sessions",
]);

export const isInterfaceSettingKey = (key) => INTERFACE_SETTING_KEYS.includes(key);

const INTERFACE_BOOLEAN_KEYS = new Set([
  "dark_mode",
  "show_tour",
  "show_usage_in_sidebar",
  "warn_clear_history",
  "warn_close_chat",
  "warn_share_settings",
  "warn_regenerate",
  "warn_fork",
  "warn_workspace_delete",
  "warn_workspace_file_delete",
  "warn_restore_agent_sessions",
]);

const CONVERSATION_SORT_ORDERS = new Set([
  "created_desc",
  "created_asc",
  "updated_desc",
  "title_asc",
  "title_desc",
  "size_desc",
]);

const CONVERSATION_GROUPINGS = new Set(["topic", "date", "created", "size"]);

const isInterfaceSettingValueValid = (key, value) => {
  if (INTERFACE_BOOLEAN_KEYS.has(key)) return typeof value === "boolean";
  if (key === "conversation_sort") return CONVERSATION_SORT_ORDERS.has(value);
  if (key === "conversation_grouping") return CONVERSATION_GROUPINGS.has(value);
  if (key === "theme") {
    return (
      typeof value === "string" &&
      (value === "default" ||
        brandThemes(currentBrand()).some((theme) => theme.id === value))
    );
  }
  return false;
};

const SUPPORTED_CONVERSATION_SETTING_KEYS = new Set([
  "model",
  "temperature",
  "top_p",
  "reasoning_effort",
  "memory_mode_override",
  "agentic_mode",
  "enable_tools",
  "enable_web_search",
  "web_search",
  "image_generation",
  "image_modification",
  "audio_generation",
  "image_analysis",
  "create_docx",
  "arcana",
  "arcana_tools",
  "mcp",
  "browser_storage",
  "workspace_write_access",
  "arcana_share",
  "arcana_shares",
  "data_classification",
]);

const LOCKED_RENDERING_SETTING_KEYS = new Set([
  "html_render_mode",
  "html_load_external",
  "html_sanitization",
]);
const LOCKED_CHAT_SETTING_KEYS = new Set([
  "temperature",
  "top_p",
  "reasoning_effort",
  "memory_mode_override",
  "memory_group_override",
]);
const LOCKED_TOOL_SETTING_KEYS = new Set([
  "enable_tools",
  "enable_web_search",
  "web_search",
  "image_generation",
  "image_modification",
  "audio_generation",
  "image_analysis",
  "create_docx",
  "arcana",
  "mcp",
  "browser_storage",
  "workspace_write_access",
  "arcana_tools",
]);

/**
 * A brand may fix the model, the chat settings or GWDG Tools. The Meta chat can
 * propose per-conversation settings and create a chat with overrides, so it must
 * not become the way around a control the brand removed from the interface.
 */
export const isConversationSettingLocked = (key) => {
  if (key === "model") return isBrandLocked("model");
  if (LOCKED_CHAT_SETTING_KEYS.has(key)) return isBrandLocked("chat_settings");
  if (LOCKED_TOOL_SETTING_KEYS.has(key)) return isBrandLocked("tools");
  return false;
};

function isValidConversationSetting(key, value) {
  if (key === "model") {
    return typeof value === "string" && value.trim().length > 0;
  }
  if (key === "temperature" || key === "top_p") {
    return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 2;
  }
  if (key === "reasoning_effort") {
    return value === null || (typeof value === "number" && Number.isFinite(value) && value >= 0);
  }
  if (key === "memory_mode_override") {
    return value === "default" || [0, 1, 2].includes(Number(value));
  }
  if (key === "data_classification") {
    // One-way: a confidential chat cannot be made public again, so the only
    // accepted change is the move to confidential.
    return value === "confidential";
  }
  if (key === "arcana_share") {
    if (value === null || value === "") return true;
    return Boolean(
      parseArcanaShareRef(
        typeof value === "string" ? value : value?.collection,
      ),
    );
  }
  if (key === "arcana_shares") {
    // `null` or an empty list clears the chat's collections; otherwise every
    // entry has to name a collection the tools can address.
    if (value === null) return true;
    if (!Array.isArray(value)) return false;
    if (value.length === 0) return true;
    return value.every((item) =>
      Boolean(
        parseArcanaShareRef(
          typeof item === "string" ? item : item?.collection,
        ),
      ),
    );
  }
  return typeof value === "boolean";
}

const CREATE_CHAT_TOOL_KEYS = new Set([
  "web_search",
  "image_generation",
  "image_modification",
  "audio_generation",
  "arcana_tools",
  "arcana",
  "mcp",
  "workspace_write_access",
  "browser_storage",
  "create_docx",
]);

const CREATE_CHAT_SETTING_KEYS = new Set([
  "model",
  "temperature",
  "top_p",
  "reasoning_effort",
  "memory_mode_override",
  "memory_group_override",
  "agentic_mode",
  "enable_tools",
  "enable_web_search",
  "tools",
  "mcp_local_server_ids",
  "data_classification",
]);

function normalizeCreateChat(payload, memoriesEnabled = true) {
  const title = String(payload?.title || "").trim().slice(0, 200);
  const folderId =
    payload?.folderId === null || payload?.folder_id === null
      ? null
      : String(payload?.folderId ?? payload?.folder_id ?? "").trim() || null;
  const folderName = String(
    payload?.folderName ?? payload?.folder_name ?? "",
  ).trim().slice(0, 120);

  const rawMessages = Array.isArray(payload?.messages) ? payload.messages : [];
  if (rawMessages.length > 200) return null;
  const messages = [];
  let totalChars = 0;
  for (const rawMessage of rawMessages) {
    const role = String(rawMessage?.role || "").trim().toLowerCase();
    if (!["system", "user", "assistant"].includes(role)) return null;
    let text = "";
    if (typeof rawMessage?.content === "string") {
      text = rawMessage.content;
    } else if (Array.isArray(rawMessage?.content)) {
      if (rawMessage.content.some((part) => part?.type !== "text")) return null;
      text = rawMessage.content
        .map((part) => (typeof part?.text === "string" ? part.text : ""))
        .join("\n");
    } else {
      return null;
    }
    text = text.trim();
    if (!text || text.length > 20000) return null;
    totalChars += text.length;
    if (totalChars > 100000) return null;
    messages.push({ role, text });
  }

  const rawSettings =
    payload?.settings && typeof payload.settings === "object"
      ? payload.settings
      : {};
  const settings = {};
  for (const [key, value] of Object.entries(rawSettings)) {
    if (!CREATE_CHAT_SETTING_KEYS.has(key)) continue;
    if (key === "model") {
      const id =
        typeof value === "string"
          ? value.trim()
          : String(value?.id || "").trim();
      if (id) settings.model = id;
    } else if (key === "temperature" || key === "top_p") {
      if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 2) {
        settings[key] = value;
      }
    } else if (key === "reasoning_effort") {
      if (value === null || (Number.isInteger(value) && value >= 0 && value <= 10)) {
        settings[key] = value;
      }
    } else if (key === "memory_mode_override") {
      if (
        memoriesEnabled &&
        (value === "default" || [0, 1, 2].includes(Number(value)))
      ) {
        settings[key] = value === "default" ? "default" : Number(value);
      }
    } else if (key === "memory_group_override") {
      if (memoriesEnabled) {
        const group = String(value || "").trim();
        if (group) settings.memory_group_override = group.slice(0, 120);
      }
    } else if (key === "data_classification") {
      if (
        isDataClassificationEnabled() &&
        (value === "confidential" || value === "public")
      ) {
        settings[key] = value;
      }
    } else if (
      key === "agentic_mode" ||
      key === "enable_tools" ||
      key === "enable_web_search"
    ) {
      if (typeof value === "boolean") settings[key] = value;
    } else if (key === "tools" && value && typeof value === "object" && !Array.isArray(value)) {
      const tools = {};
      for (const [name, enabled] of Object.entries(value)) {
        if (CREATE_CHAT_TOOL_KEYS.has(name) && typeof enabled === "boolean") {
          tools[name] = enabled;
        }
      }
      if (Object.keys(tools).length) settings.tools = tools;
    } else if (key === "mcp_local_server_ids" && Array.isArray(value)) {
      settings[key] = value
        .map((item) => String(item || "").trim())
        .filter(Boolean)
        .slice(0, 50);
    }
  }

  const pinned =
    typeof payload?.pinned === "boolean" ? payload.pinned : undefined;
  return {
    type: "create_chat",
    title,
    folderId,
    folderName,
    settings,
    messages,
    ...(pinned !== undefined ? { pinned } : {}),
  };
}

function normalizeFolderId(payload) {
  const hasFolderId =
    Object.prototype.hasOwnProperty.call(payload, "folderId") ||
    Object.prototype.hasOwnProperty.call(payload, "folder_id");
  const raw = payload.folderId ?? payload.folder_id ?? null;
  const folderId = raw === null ? null : String(raw).trim() || null;
  return { hasFolderId, folderId };
}

export function getMetaActionProposals(text, userSettings = null) {
  const value = String(text || "");
  const pattern = new RegExp(ACTION_SOURCE, "gi");
  const proposals = new Map();
  const storedLevel = EXPERIENCE_LEVELS.includes(userSettings?.experience?.level)
    ? userSettings.experience.level
    : "beginner";
  const advancedLevel = storedLevel === "advanced";
  const intermediateLevel = storedLevel !== "beginner";
  // Settings whose surface is hidden below the level. The Meta chat must not
  // become the way around a hidden control.
  const intermediateSettingKeys = new Set([
    "render_typst",
    "render_latex",
    "render_graphviz",
    "render_vega",
    "render_chartjs",
    "collapse_reasoning_while_streaming",
    "html_render_mode",
    "html_load_external",
    "html_sanitization",
    "document_conversion_mode",
    "timeout",
    "mcp_tool_policy",
    "sync_enabled",
    "sync_auto",
  ]);
  const advancedSettingKeys = new Set(["set_title_once"]);
  const memoriesEnabled = isFeatureEnabled("memories");
  const workspacesEnabled = isFeatureEnabled("workspaces");
  const arcanasEnabled = isArcanasEnabled();
  const feedbackEnabled = isChatFeedbackEnabled();
  const mcpEnabled =
    isToolPanelAvailable() &&
    isFeatureEnabled("mcp_servers") &&
    isBrandExternalAllowed("mcp");
  let match;

  if (memoriesEnabled && new RegExp(BARE_CLEAR_SOURCE, "i").test(value)) {
    proposals.set("memory:clear", { type: "clear_memories" });
  }

  while ((match = pattern.exec(value)) !== null) {
    let payload;
    try {
      payload = JSON.parse(match[2]);
    } catch {
      continue;
    }
    if (!payload || typeof payload !== "object") continue;

    const type = match[1].toUpperCase();

    // Memory proposals are meaningless while the deployment has no memories.
    if (
      !memoriesEnabled &&
      ["ADD_MEMORY", "UPDATE_MEMORY", "DELETE_MEMORY", "CLEAR_MEMORIES"].includes(
        type,
      )
    ) {
      continue;
    }

    // Workspace links and pins have no meaning when the feature is absent.
    if (
      !workspacesEnabled &&
      ["WORKSPACE_LINK", "PIN_WORKSPACE", "SET_WORKSPACE_SETTING"].includes(
        type,
      )
    ) {
      continue;
    }

    if (type === "CREATE_CHAT") {
      const proposal = normalizeCreateChat(payload, memoriesEnabled);
      if (proposal) {
        proposals.set(
          `create-chat:${proposal.title}:${proposal.folderId || proposal.folderName}:${proposal.messages.length}`,
          proposal,
        );
      }
      continue;
    }

    if (type === "SET_SETTING") {
      const key = String(payload.key || "").trim();
      if (!SUPPORTED_SETTING_KEYS.has(key)) continue;
      if (key === "experience_level") {
        if (!["beginner", "intermediate", "advanced"].includes(payload.value)) {
          continue;
        }
        if (courseRoleForBrand(currentBrand()?.id) === "student" && payload.value === "advanced") {
          continue;
        }
      }
      if (key === "experience_manage") {
        const value = payload.value;
        if (
          !value ||
          typeof value !== "object" ||
          Array.isArray(value) ||
          !EXPERIENCE_SWITCH_AREAS.includes(value.area) ||
          typeof value.enabled !== "boolean"
        ) {
          continue;
        }
        if (!advancedLevel) continue;
        if (courseRoleForBrand(currentBrand()?.id) === "student") continue;
      }
      if (key === "experience_ui") {
        const value = payload.value;
        if (
          !value ||
          typeof value !== "object" ||
          Array.isArray(value) ||
          !EXPERIENCE_UI_PIECES.includes(value.piece) ||
          typeof value.visible !== "boolean"
        ) {
          continue;
        }
        if (!advancedLevel) continue;
      }
      // A brand may fix the HTML rendering preferences (GAIA does); the Meta
      // chat must not become the way around a removed control.
      if (
        LOCKED_RENDERING_SETTING_KEYS.has(key) &&
        isBrandLocked("html_rendering")
      ) {
        continue;
      }
      if (key === "show_data_classification" && !isDataClassificationEnabled()) {
        continue;
      }
      if (key === "memory_mode" && !memoriesEnabled) continue;
      // The default model is a plain choice, but a brand may pin it.
      if (key === "model") {
        if (typeof payload.value !== "string" || !payload.value.trim()) continue;
        if (isBrandLocked("model")) continue;
      }
      // The memory-group controls are hidden at Beginner, and the effective
      // group is the standard one there; the choice is stored and applies again
      // from Intermediate (§4.23).
      if (key === "default_memory_group") {
        if (!memoriesEnabled || !intermediateLevel) continue;
        const value = payload.value;
        if (typeof value !== "string" || !value.trim()) continue;
        if (value === "default") {
          // The standard group always exists.
        } else {
          const groups = Array.isArray(userSettings?.memory_groups)
            ? userSettings.memory_groups
            : [];
          const group =
            groups.find((item) => item.id === value) ||
            groups.find(
              (item) => item.name.toLowerCase() === value.trim().toLowerCase(),
            );
          if (!group) continue;
        }
      }
      if (isInterfaceSettingKey(key) && !isInterfaceSettingValueValid(key, payload.value)) {
        continue;
      }
      // The feedback preferences only exist while the module is on and the
      // deployment has a receiver (apis/feedback.js#isChatFeedbackEnabled).
      if (
        (key === "feedback_enabled" ||
          key === "feedback_send_transcripts") &&
        !feedbackEnabled
      ) {
        continue;
      }
      // Server synchronization is an opt-in module; without it the Data tab has
      // no section and the two settings do nothing.
      if (
        (key === "sync_enabled" || key === "sync_auto") &&
        !isSyncEnabled()
      ) {
        continue;
      }
      if (key === "mcp_tool_policy" && !mcpEnabled) continue;
      if (
        key === "mcp_tool_policy" &&
        !["ask", "always", "never"].includes(payload.value)
      ) {
        continue;
      }
      if (
        (key === "sync_enabled" ||
          key === "sync_auto" ||
          key === "feedback_enabled" ||
          key === "feedback_send_transcripts") &&
        typeof payload.value !== "boolean"
      ) {
        continue;
      }
      if (
        (key === "experience_level" || key === "experience_manage" || key === "experience_ui") &&
        !isAdvancedModeUseful()
      ) {
        continue;
      }
      if (!intermediateLevel && intermediateSettingKeys.has(key)) continue;
      if (!advancedLevel && advancedSettingKeys.has(key)) continue;
      if (!Object.prototype.hasOwnProperty.call(payload, "value")) continue;
      const groups = Array.isArray(userSettings?.memory_groups)
        ? userSettings.memory_groups
        : [];
      let value = payload.value;
      // The model may name a group; the stored setting is its id.
      if (key === "default_memory_group" && payload.value !== "default") {
        const group =
          groups.find((item) => item.id === payload.value) ||
          groups.find(
            (item) =>
              item.name.toLowerCase() ===
              String(payload.value).trim().toLowerCase(),
          );
        value = group?.id ?? payload.value;
      }
      proposals.set(`setting:${key}`, {
        type: "setting",
        key,
        value,
      });
      continue;
    }

    if (type === "E2EE_ASSIGN") {
      // The Encryption tab and the sealed transport only exist with the feature,
      // and the tab appears from Intermediate.
      if (!isFeatureEnabled("e2ee") || !intermediateLevel) continue;
      const modelId = String(payload.modelId || payload.model || "").trim();
      if (!modelId) continue;
      const keyField = ["keyId", "key", "keyName"].find((field) =>
        Object.prototype.hasOwnProperty.call(payload, field),
      );
      // Without a key field the marker is incomplete; `null` or "" clears it.
      if (!keyField) continue;
      const rawKey = payload[keyField];
      const key =
        rawKey === null || rawKey === undefined || !String(rawKey).trim()
          ? null
          : String(rawKey).trim();
      proposals.set(`e2ee:${modelId}`, {
        type: "e2ee_assign",
        modelId,
        key,
      });
      continue;
    }

    if (type === "SET_CONVERSATION_SETTING") {
      const key = String(payload.key || "").trim();
      if (!SUPPORTED_CONVERSATION_SETTING_KEYS.has(key)) continue;
      if (key === "data_classification" && !isDataClassificationEnabled()) continue;
      if (key === "memory_mode_override" && !memoriesEnabled) continue;
      if (key === "workspace_write_access" && !workspacesEnabled) continue;
      if (
        ["arcana", "arcana_tools", "arcana_share", "arcana_shares"].includes(
          key,
        ) &&
        !arcanasEnabled
      ) {
        continue;
      }
      if (key === "mcp" && !mcpEnabled) continue;
      // Agentic mode is fixed on below Advanced; only Profi may switch it off.
      if (key === "agentic_mode" && !advancedLevel) continue;
      // Sampling controls and the title-once switch are Advanced-only.
      if (["temperature", "top_p"].includes(key) && !advancedLevel) continue;
      // The memory group chooser is hidden at Beginner.
      if (key === "memory_group_override" && !intermediateLevel) continue;
      // The tools entry point is hidden at Beginner.
      if (key === "enable_tools" && !intermediateLevel) continue;
      if (!Object.prototype.hasOwnProperty.call(payload, "value")) continue;
      if (!isValidConversationSetting(key, payload.value)) continue;
      // A locked setting keeps the deployment's value; the proposal is dropped
      // rather than offered and then silently ignored.
      if (isConversationSettingLocked(key)) continue;

      const targetAll =
        payload.target === "all" || payload.scope === "all" || payload.all === true;
      const conversationId = String(
        payload.id || payload.conversationId || payload.conversation_id || "",
      ).trim();
      if (!targetAll && !conversationId) continue;

      const scope = targetAll ? "all" : "conversation";
      proposals.set(
        `conversation-setting:${scope}:${conversationId || "all"}:${key}`,
        {
          type: "conversation_setting",
          scope,
          conversationId: targetAll ? null : conversationId,
          key,
          value: payload.value,
        },
      );
      continue;
    }

    if (type === "AGENT_ACTION") {
      const op = String(payload.op || "").trim().toLowerCase();
      if (!["prompt", "interrupt"].includes(op)) continue;
      const agentId = String(payload.agent ?? payload.agentId ?? "").trim();
      if (!agentId) continue;
      const text = String(payload.text ?? payload.prompt ?? "").trim();
      if (op === "prompt" && (!text || text.length > 20000)) continue;
      proposals.set(`agent-action:${op}:${agentId}:${text.slice(0, 40)}`, {
        type: "agent_action",
        op,
        agentId,
        ...(op === "prompt" ? { text } : {}),
      });
      continue;
    }

    if (type === "AGENT_SESSION") {
      const op = String(payload.op || "").trim().toLowerCase();
      if (!["create", "switch", "delete"].includes(op)) continue;
      const agentId = String(payload.agent ?? payload.agentId ?? "").trim();
      if (!agentId) continue;
      const sessionId = String(
        payload.sessionId ?? payload.session_id ?? "",
      ).trim();
      const title = String(payload.title || "").trim().slice(0, 200);
      if ((op === "switch" || op === "delete") && !sessionId) continue;
      proposals.set(`agent-session:${op}:${agentId}:${sessionId || title}`, {
        type: "agent_session",
        op,
        agentId,
        ...(sessionId ? { sessionId } : {}),
        ...(title ? { title } : {}),
      });
      continue;
    }

    if (type === "SET_WORKSPACE_SETTING") {
      if (!memoriesEnabled) continue;
      const key = String(payload.key || "").trim();
      if (key !== "memory_group") continue;
      const workspaceId = String(
        payload.workspaceId ?? payload.workspace_id ?? payload.id ?? "",
      ).trim();
      if (!workspaceId) continue;
      if (!Object.prototype.hasOwnProperty.call(payload, "value")) continue;
      const raw = payload.value;
      const value =
        raw === null || raw === undefined || String(raw).trim() === ""
          ? "default"
          : String(raw).trim().slice(0, 120);
      proposals.set(`workspace-setting:${workspaceId}:${key}`, {
        type: "workspace_setting",
        workspaceId,
        key,
        value,
      });
      continue;
    }

    if (type === "SET_TOPIC_SETTING") {
      if (!memoriesEnabled) continue;
      const key = String(payload.key || "").trim();
      if (key !== "memory_group") continue;
      const topicId = String(
        payload.topicId ?? payload.topic_id ?? payload.folderId ?? payload.id ?? "",
      ).trim();
      if (!topicId) continue;
      if (!Object.prototype.hasOwnProperty.call(payload, "value")) continue;
      const raw = payload.value;
      const value =
        raw === null || raw === undefined || String(raw).trim() === ""
          ? "default"
          : String(raw).trim().slice(0, 120);
      proposals.set(`topic-setting:${topicId}:${key}`, {
        type: "topic_setting",
        topicId,
        key,
        value,
      });
      continue;
    }

    if (type === "WORKSPACE_LINK") {
      const op = String(payload.op || "").trim().toLowerCase();
      if (!["attach", "detach"].includes(op)) continue;
      const workspaceId = String(
        payload.workspaceId ?? payload.workspace_id ?? "",
      ).trim();
      const agentId = String(payload.agentId ?? payload.agent_id ?? "").trim();
      const conversationId = String(
        payload.conversationId ?? payload.conversation_id ?? "",
      ).trim();
      if (!workspaceId || Boolean(agentId) === Boolean(conversationId)) {
        continue;
      }
      const targetKind = agentId ? "agent" : "conversation";
      const targetId = agentId || conversationId;
      proposals.set(
        `workspace-link:${op}:${workspaceId}:${targetKind}:${targetId}`,
        {
          type: "workspace_link",
          op,
          workspaceId,
          targetKind,
          targetId,
        },
      );
      continue;
    }

    if (type === "MCP_SERVER") {
      const op = String(payload.op || "").trim().toLowerCase();
      if (!["add", "remove", "update"].includes(op)) continue;
      const serverScope = String(payload.server || "local").trim().toLowerCase();
      // Only browser-connected servers exist; a legacy "remote" proposal is dropped.
      if (serverScope !== "local") continue;

      const rawTarget =
        payload.target ?? payload.conversationId ?? payload.conversation_id;
      const targetGlobal = rawTarget === "global";
      const targetAll =
        !targetGlobal &&
        (rawTarget === "all" || rawTarget === undefined ||
          rawTarget === null || rawTarget === "");
      const conversationId = String(rawTarget ?? "").trim();
      if (!targetGlobal && !targetAll && !conversationId) continue;

      const url = String(payload.url || "").trim();
      const entryId = String(
        payload.entryId ?? payload.entry_id ?? "",
      ).trim();
      const name = String(payload.name || "").trim();
      const scope = targetGlobal
        ? "global"
        : targetAll
          ? "all"
          : "conversation";
      if (!url && !(scope === "global" && entryId)) {
        continue;
      }

      const enabled =
        typeof payload.enabled === "boolean" ? payload.enabled : undefined;
      const authorization =
        typeof payload.authorization === "string"
          ? payload.authorization
          : undefined;
      const authMode =
        payload.authMode === "oauth" ||
        payload.auth_mode === "oauth" ||
        payload.oauth === true
          ? "oauth"
          : undefined;
      const disabled =
        typeof payload.disabled === "boolean" ? payload.disabled : undefined;
      const trusted =
        typeof payload.trusted === "boolean" ? payload.trusted : undefined;
      const rawToolPolicies = payload.toolPolicies ?? payload.tool_policies;
      const toolPolicies =
        rawToolPolicies && typeof rawToolPolicies === "object"
          ? (normalizeMcpToolPolicies(rawToolPolicies) ?? {})
          : undefined;
      if (
        scope !== "global" &&
        op === "update" &&
        enabled === undefined &&
        authorization === undefined &&
        authMode === undefined
      ) {
        continue;
      }
      if (scope === "global" && op === "update" && !entryId && !url) {
        continue;
      }

      proposals.set(
        `mcp:${scope}:${conversationId || "all"}:${op}:${entryId || url}`,
        {
          type: "mcp_server",
          op,
          scope,
          conversationId: targetGlobal || targetAll ? null : conversationId,
          entryId,
          name,
          url,
          enabled,
          authorization,
          ...(authMode ? { authMode } : {}),
          ...(disabled !== undefined ? { disabled } : {}),
          ...(trusted !== undefined ? { trusted } : {}),
          ...(toolPolicies !== undefined ? { toolPolicies } : {}),
        },
      );
      continue;
    }

    if (type === "TEAM_MEMBER") {
      // The team belongs to a workspace, which is an Intermediate surface, so the
      // Meta chat may not reach it below that level.
      if (!isFeatureEnabled("workspaces") || !intermediateLevel) continue;
      const op = String(payload.op || "").trim().toLowerCase();
      const workspace = String(
        payload.workspace ?? payload.workspaceId ?? payload.workspace_id ?? "",
      ).trim();
      if (!workspace) continue;
      if (op === "active") {
        if (typeof payload.enabled !== "boolean") continue;
        proposals.set(`team:active:${workspace}`, {
          type: "team_member",
          op,
          workspace,
          enabled: payload.enabled,
        });
        continue;
      }
      if (op === "language") {
        const language = String(payload.language || "").trim().toLowerCase();
        if (!["auto", "en", "de"].includes(language)) continue;
        proposals.set(`team:language:${workspace}`, {
          type: "team_member",
          op,
          workspace,
          language,
        });
        continue;
      }
      if (op === "paradigm" || op === "discussion" || op === "discussion_paradigm") {
        const raw = String(
          payload.paradigm ??
            payload.discussion_paradigm ??
            payload.value ??
            "",
        )
          .trim()
          .toLowerCase();
        const valid = ["memory", "relay", "report", "debate"];
        if (!valid.includes(raw)) continue;
        proposals.set(`team:paradigm:${workspace}`, {
          type: "team_member",
          op: "paradigm",
          workspace,
          paradigm: normalizeTeamDiscussionParadigm(raw),
        });
        continue;
      }
      if (op === "share" || op === "output") {
        if (typeof payload.enabled !== "boolean") continue;
        proposals.set(`team:share:${workspace}`, {
          type: "team_member",
          op: "share",
          workspace,
          enabled: payload.enabled,
        });
        continue;
      }
      if (op === "suggest" || op === "suggest_replies") {
        if (typeof payload.enabled !== "boolean") continue;
        proposals.set(`team:suggest:${workspace}`, {
          type: "team_member",
          op: "suggest",
          workspace,
          enabled: payload.enabled,
        });
        continue;
      }
      if (!["add", "update", "remove"].includes(op)) continue;
      const member = String(
        payload.member ?? payload.id ?? payload.slug ?? payload.member_name ?? "",
      ).trim();
      const name = String(payload.name || "").trim();
      const prompt = String(payload.prompt || "").trim();
      if (op === "add" && (!name || !prompt)) continue;
      if (op !== "add" && !member) continue;
      if (
        op === "update" &&
        !name &&
        !prompt &&
        typeof payload.enabled !== "boolean"
      ) {
        continue;
      }
      proposals.set(`team:${op}:${workspace}:${member || name}`, {
        type: "team_member",
        op,
        workspace,
        ...(member ? { member } : {}),
        ...(name ? { name } : {}),
        ...(prompt ? { prompt } : {}),
        ...(typeof payload.enabled === "boolean"
          ? { enabled: payload.enabled }
          : {}),
      });
      continue;
    }

    if (type === "MEMORY_GROUP") {
      const op = String(payload.op || "").trim().toLowerCase();
      if (!["add", "rename", "delete"].includes(op)) continue;
      // Groups are invisible at Beginner, where every chat uses the standard
      // group, so the control only exists from Intermediate (§4.23).
      if (!memoriesEnabled || !intermediateLevel) continue;
      const groups = Array.isArray(userSettings?.memory_groups)
        ? userSettings.memory_groups
        : [];
      const rawTarget = String(payload.id ?? payload.group ?? "").trim();
      const name = String(payload.name || "").trim();
      if (op === "add") {
        if (!name) continue;
        const taken = groups.some(
          (group) => group.name.toLowerCase() === name.toLowerCase(),
        );
        if (taken) continue;
        proposals.set(`memory-group:add:${name.toLowerCase()}`, {
          type: "memory_group",
          op,
          name,
        });
        continue;
      }
      const group =
        groups.find((item) => item.id === rawTarget) ||
        groups.find(
          (item) => item.name.toLowerCase() === rawTarget.toLowerCase(),
        );
      // "default" is the implicit standard group: it can never be renamed or
      // removed, and an unknown target is a stale reference.
      if (!group) continue;
      if (op === "rename") {
        if (!name) continue;
        if (
          groups.some(
            (item) =>
              item.id !== group.id &&
              item.name.toLowerCase() === name.toLowerCase(),
          )
        ) {
          continue;
        }
        proposals.set(`memory-group:rename:${group.id}`, {
          type: "memory_group",
          op,
          id: group.id,
          name,
        });
        continue;
      }
      proposals.set(`memory-group:delete:${group.id}`, {
        type: "memory_group",
        op,
        id: group.id,
        name: group.name,
      });
      continue;
    }

    if (type === "ADD_MEMORY") {
      const text = String(payload.text || "").trim();
      if (!text) continue;
      const group = String(
        payload.group ?? payload.groupId ?? payload.group_id ?? "",
      ).trim();
      proposals.set(`memory:add:${group}:${text}`, {
        type: "add_memory",
        text,
        ...(group ? { group } : {}),
      });
      continue;
    }

    if (type === "UPDATE_MEMORY") {
      const index = Number(payload.index);
      const text = String(payload.text || "").trim();
      if (!Number.isInteger(index) || index < 0 || !text) continue;
      const group = String(
        payload.group ?? payload.groupId ?? payload.group_id ?? "",
      ).trim();
      proposals.set(`memory:update:${index}`, {
        type: "update_memory",
        index,
        text,
        ...(group ? { group } : {}),
      });
      continue;
    }

    if (type === "DELETE_MEMORY") {
      const index = Number(payload.index);
      if (!Number.isInteger(index) || index < 0) continue;
      proposals.set(`memory:delete:${index}`, {
        type: "delete_memory",
        index,
      });
      continue;
    }

    if (type === "CLEAR_MEMORIES") {
      proposals.set("memory:clear", { type: "clear_memories" });
      continue;
    }

    if (type === "PIN_TOPIC") {
      const topicId = String(
        payload.id || payload.topicId || payload.topic_id || "",
      ).trim();
      if (!topicId) continue;
      const hasPinned = Object.prototype.hasOwnProperty.call(payload, "pinned");
      const hasValue = Object.prototype.hasOwnProperty.call(payload, "value");
      const raw = hasPinned ? payload.pinned : payload.value;
      if ((!hasPinned && !hasValue) || typeof raw !== "boolean") continue;
      proposals.set(`pin-topic:${topicId}`, {
        type: "pin_topic",
        topicId,
        pinned: raw,
      });
      continue;
    }

    if (type === "PIN_WORKSPACE") {
      const workspaceId = String(
        payload.id || payload.workspaceId || payload.workspace_id || "",
      ).trim();
      if (!workspaceId) continue;
      const hasPinned = Object.prototype.hasOwnProperty.call(payload, "pinned");
      const hasValue = Object.prototype.hasOwnProperty.call(payload, "value");
      const raw = hasPinned ? payload.pinned : payload.value;
      if ((!hasPinned && !hasValue) || typeof raw !== "boolean") continue;
      proposals.set(`pin-workspace:${workspaceId}`, {
        type: "pin_workspace",
        workspaceId,
        pinned: raw,
      });
      continue;
    }

    if (type === "PIN_AGENT") {
      const agentId = String(
        payload.id || payload.agentId || payload.agent_id || "",
      ).trim();
      if (!agentId) continue;
      const hasPinned = Object.prototype.hasOwnProperty.call(payload, "pinned");
      const hasValue = Object.prototype.hasOwnProperty.call(payload, "value");
      const raw = hasPinned ? payload.pinned : payload.value;
      if ((!hasPinned && !hasValue) || typeof raw !== "boolean") continue;
      proposals.set(`pin-agent:${agentId}`, {
        type: "pin_agent",
        agentId,
        pinned: raw,
      });
      continue;
    }

    const conversationId = String(
      payload.id || payload.conversationId || payload.conversation_id || "",
    ).trim();
    if (!conversationId) continue;

    if (type === "RENAME_CHAT") {
      const title = String(payload.title || "").trim();
      if (!title) continue;
      proposals.set(`rename:${conversationId}`, {
        type: "rename",
        conversationId,
        title,
      });
      continue;
    }

    if (type === "PIN_CHAT") {
      const hasPinned = Object.prototype.hasOwnProperty.call(payload, "pinned");
      const hasValue = Object.prototype.hasOwnProperty.call(payload, "value");
      const raw = hasPinned ? payload.pinned : payload.value;
      if ((!hasPinned && !hasValue) || typeof raw !== "boolean") continue;
      proposals.set(`pin:${conversationId}`, {
        type: "pin",
        conversationId,
        pinned: raw,
      });
      continue;
    }

    const { hasFolderId, folderId } = normalizeFolderId(payload);
    const folderName = String(
      payload.folderName ?? payload.folder_name ?? "",
    ).trim();
    if (!folderId && !folderName && !hasFolderId) continue;
    proposals.set(`move:${conversationId}`, {
      type: "move",
      conversationId,
      folderId,
      folderName,
    });
  }

  return [...proposals.values()];
}

export function stripMetaActionMarkers(text) {
  return String(text || "")
    .replace(new RegExp(ACTION_SOURCE, "gi"), "")
    .replace(new RegExp(BARE_CLEAR_SOURCE, "gi"), "")
    .replace(
      /\[\[(?:RENAME_CHAT|MOVE_CHAT|PIN_CHAT|PIN_TOPIC|PIN_WORKSPACE|PIN_AGENT|SET_SETTING|SET_CONVERSATION_SETTING|SET_WORKSPACE_SETTING|SET_TOPIC_SETTING|MCP_SERVER|ADD_MEMORY|UPDATE_MEMORY|DELETE_MEMORY|CLEAR_MEMORIES|CLEAR_ALL_MEMORIES|DELETE_ALL_MEMORIES):[\s\S]*$/i,
      "",
    )
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
}
