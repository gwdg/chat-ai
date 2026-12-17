import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import ApprovalCard from "./ApprovalCard";
import {
  Brain,
  Folder,
  PencilLine,
  Pin,
  Server,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import {
  normalizeMcpAuthorization,
  normalizeMcpToolPolicies,
  normalizeMcpUrl,
} from "../../../agent/mcp";
import {
  getAgents,
  setAgentPinned,
  useAgents,
} from "../../../agents/agentStore";
import {
  deleteOpencodeSession,
  interruptOpencodeSession,
  sendOpencodePrompt,
} from "../../../apis/opencodeAgents";
import {
  createAgentSession,
  deleteAgentSession,
  switchAgentSession,
} from "../../../agents/agentSessions";

import {
  assignConversationToFolder,
  createConversation,
  deleteConversation,
  ensureFolder,
  getConversation,
  getConversationMeta,
  getFolder,
  newId,
  setConversationPinned,
  setFolderMemoryGroup,
  setFolderPinned,
  updateConversationMeta,
  useConversationList,
  useFolderList,
} from "../../../db";
import {
  attachWorkspaceAgent,
  attachWorkspaceChat,
  detachWorkspaceAgent,
  detachWorkspaceChat,
  getTeamParticipant,
  getWorkspace,
  hasWorkspaceAgentLink,
  hasWorkspaceChatLink,
  listTeamParticipants,
  restoreTeamParticipant,
  saveTeamParticipant,
  setWorkspacePinned,
  updateWorkspace,
  useWorkspaceList,
} from "../../../db/workspaceDb";
import {
  addTeamMemberFromPrompt,
  removeTeamMember,
} from "../../../team/actions";
import { normalizeTeamDiscussionParadigm } from "../../../team/paradigm";
import { getDefaultSettings } from "../../../utils/conversationUtils";
import { isConversationSettingLocked, isInterfaceSettingKey } from "../../../utils/metaActions";
import { parseArcanaShareRef } from "../../../utils/arcanaShareLink";
import { useToast } from "../../../hooks/useToast";
import {
  importUserSettings,
  selectAllMemories,
  selectUserSettings,
} from "../../../Redux/reducers/userSettingsReducer";
import {
  importInterfaceSettings,
  setBrandTheme,
} from "../../../Redux/reducers/interfaceSettingsSlice";

const cloneMcpServers = (servers) => JSON.parse(JSON.stringify(servers ?? []));

const CONVERSATION_TOOL_SETTING_KEYS = new Set([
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

const readConversationSetting = (settings, key) =>
  CONVERSATION_TOOL_SETTING_KEYS.has(key)
    ? settings?.tools?.[key]
    : settings?.[key];

/** `user_settings` values a Meta proposal can read and write. */
const readUserSetting = (settings, key) => {
  if (key === "sync_enabled") return settings?.sync?.enabled === true;
  if (key === "sync_auto") return settings?.sync?.auto !== false;
  if (key === "experience") return settings?.experience;
  return settings?.[key];
};

/** The matching read for the `interface_settings` slice. */
const readInterfaceSetting = (settings, key) =>
  key === "theme" ? (settings?.theme ?? "default") : settings?.[key];

const readMcpServers = (settings) => {
  const raw = settings?.mcp_servers;
  if (Array.isArray(raw)) {
    return raw
      .filter((server) => server && typeof server.url === "string")
      .map((server) => ({ ...server }));
  }
  return [];
};

const mcpServerMatches = (server, action) => {
  if (!server || typeof server !== "object") return false;
  if (typeof server.url !== "string") return false;
  const url = normalizeMcpUrl(action.url);
  return !!url && normalizeMcpUrl(server.url) === url;
};

const withAuthorization = (entry, authorization) => {
  const { Authorization, ...rest } = entry.headers ?? {};
  const normalized = normalizeMcpAuthorization(authorization);
  const headers = normalized ? { ...rest, Authorization: normalized } : rest;
  if (Object.keys(headers).length) entry.headers = headers;
  else delete entry.headers;
  return entry;
};

const applyMcpAction = (servers, action) => {
  if (!normalizeMcpUrl(action.url)) {
    throw new Error("Invalid MCP server URL");
  }
  const next = servers.map((server) => ({ ...server }));
  const index = next.findIndex((server) => mcpServerMatches(server, action));

  if (action.op === "remove") {
    if (index < 0) throw new Error("MCP server not found");
    next.splice(index, 1);
    return next;
  }

  if (action.op === "add") {
    if (index >= 0) {
      const entry = { ...next[index] };
      if (action.name) entry.name = action.name;
      if (action.enabled !== undefined) entry.enabled = action.enabled;
      if (action.authorization !== undefined) withAuthorization(entry, action.authorization);
      next[index] = entry;
      return next;
    }
    const entry = { url: action.url, enabled: action.enabled !== false };
    const authorization = normalizeMcpAuthorization(action.authorization);
    if (authorization) entry.headers = { Authorization: authorization };
    next.push(entry);
    return next;
  }

  if (index < 0) throw new Error("MCP server not found");
  const entry = { ...next[index] };
  if (action.enabled !== undefined) entry.enabled = action.enabled;
  if (action.authorization !== undefined) withAuthorization(entry, action.authorization);
  next[index] = entry;
  return next;
};

const globalMcpMatches = (server, action, forAdd = false) => {
  if (action.entryId && server.id === action.entryId) return true;
  const url = normalizeMcpUrl(action.url);
  const sameUrl = !!url && normalizeMcpUrl(server.url) === url;
  if (!sameUrl) return false;
  if (forAdd && action.name) {
    return (server.name || "").trim() === action.name.trim();
  }
  return true;
};

const applyGlobalMcpAction = (servers, action) => {
  if ((action.op === "add" || action.url) && !normalizeMcpUrl(action.url)) {
    throw new Error("Invalid MCP server URL");
  }
  const next = cloneMcpServers(servers);
  const index = next.findIndex((server) =>
    globalMcpMatches(server, action, action.op === "add"),
  );

  if (action.op === "remove") {
    if (index < 0) throw new Error("MCP server not found");
    next.splice(index, 1);
    return next;
  }

  const entry = index >= 0 ? { ...next[index] } : { id: newId() };
  if (action.name) entry.name = action.name;
  if (action.url) entry.url = action.url;
  if (action.authorization !== undefined) {
    withAuthorization(entry, action.authorization);
    delete entry.authMode;
  }
  if (action.authMode === "oauth") {
    entry.authMode = "oauth";
    delete entry.headers;
  }
  if (action.disabled !== undefined) {
    if (action.disabled === true) entry.disabled = true;
    else delete entry.disabled;
  }
  if (action.trusted !== undefined) {
    if (action.trusted === true) entry.trusted = true;
    else delete entry.trusted;
  }
  if (action.toolPolicies !== undefined) {
    const policies = normalizeMcpToolPolicies(action.toolPolicies);
    if (policies) entry.toolPolicies = policies;
    else delete entry.toolPolicies;
  }
  if (index >= 0) next[index] = entry;
  else next.push(entry);
  return next;
};

const normalizeCreatedMessage = (message) => ({
  role: message?.role,
  text: Array.isArray(message?.content)
    ? message.content
        .filter((part) => part?.type === "text")
        .map((part) => part.text || "")
        .join("\n")
    : String(message?.content ?? ""),
});

const buildCreateChatPayload = (
  action,
  userSettings,
  modelsData,
  folderId = null,
) => {
  const base = getDefaultSettings(userSettings);
  const settings = {
    ...base,
    tools: { ...(base.tools || {}) },
    audio: { ...(base.audio || {}) },
    arcana: { ...(base.arcana || {}) },
  };
  const overrides = action.settings || {};

  if (overrides.model && !isConversationSettingLocked("model")) {
    const model = (modelsData || []).find(
      (item) => item.id === overrides.model || item.name === overrides.model,
    );
    if (!model) throw new Error("Model not found");
    settings.model = model;
  }
  if (
    overrides.temperature !== undefined &&
    !isConversationSettingLocked("temperature")
  ) {
    settings.temperature = overrides.temperature;
  }
  if (overrides.top_p !== undefined && !isConversationSettingLocked("top_p")) {
    settings.top_p = overrides.top_p;
  }
  if (
    overrides.reasoning_effort !== undefined &&
    !isConversationSettingLocked("reasoning_effort")
  ) {
    settings.reasoning_effort = overrides.reasoning_effort;
  }
  if (
    overrides.memory_mode_override !== undefined &&
    !isConversationSettingLocked("memory_mode_override")
  ) {
    settings.memory_mode_override = overrides.memory_mode_override;
  }
  if (
    overrides.memory_group_override !== undefined &&
    !isConversationSettingLocked("memory_group_override")
  ) {
    const groups = new Set([
      "default",
      ...(userSettings.memory_groups || []).map((group) => group.id),
    ]);
    if (!groups.has(overrides.memory_group_override)) {
      throw new Error("Memory group not found");
    }
    settings.memory_group_override = overrides.memory_group_override;
  }
  if (overrides.agentic_mode !== undefined) {
    settings.agentic_mode = overrides.agentic_mode;
  }
  if (
    overrides.enable_tools !== undefined &&
    !isConversationSettingLocked("enable_tools")
  ) {
    settings.enable_tools = overrides.enable_tools;
  }
  if (
    overrides.enable_web_search !== undefined &&
    !isConversationSettingLocked("enable_web_search")
  ) {
    settings.enable_web_search = overrides.enable_web_search;
  }
  if (overrides.tools && !isConversationSettingLocked("enable_tools")) {
    settings.tools = { ...settings.tools, ...overrides.tools };
  }

  const globalServers = userSettings.mcp_servers || [];
  const localIds = new Set(
    globalServers
      .filter((server) => typeof server?.url === "string")
      .map((server) => server.id),
  );
  if (
    Array.isArray(overrides.mcp_local_server_ids) &&
    !isConversationSettingLocked("enable_tools")
  ) {
    settings.mcp_local_server_ids = overrides.mcp_local_server_ids.filter(
      (id) => localIds.has(id),
    );
  }

  const messages = (action.messages || []).map((message, index) => ({
    idx: index,
    role: message.role,
    content: [{ type: "text", text: message.text }],
  }));

  return {
    title: action.title || "New Chat",
    settings,
    messages,
    folderId,
  };
};

export default function MetaActionCard({
  actions,
  localState,
  setLocalState,
  modelsData = [],
  message_index,
}) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { notifySuccess, notifyError } = useToast();
  const conversations = useConversationList() || [];
  const folders = useFolderList() || [];
  const workspaces = useWorkspaceList() || [];
  const resolveWorkspaceRef = (ref) => {
    const value = String(ref || "").trim();
    if (!value) return null;
    const needle = value.toLowerCase();
    return (
      workspaces.find((workspace) => workspace.id === value) ||
      workspaces.find((workspace) => workspace.name.toLowerCase() === needle) ||
      null
    );
  };
  const agents = useAgents() || [];
  const userSettings = useSelector(selectUserSettings);
  const interfaceSettings = useSelector(
    (state) => state.interface_settings || {},
  );
  const memories = useSelector(selectAllMemories);
  const memoryGroups = userSettings.memory_groups ?? [];
  const defaultMemoryGroupId = userSettings.default_memory_group ?? "default";
  const groupOverride = localState?.settings?.memory_group_override;
  const requestedMemoryGroup =
    groupOverride && groupOverride !== "default"
      ? groupOverride
      : defaultMemoryGroupId;
  const effectiveMemoryGroupId =
    requestedMemoryGroup === "default" ||
    memoryGroups.some((group) => group.id === requestedMemoryGroup)
      ? requestedMemoryGroup
      : "default";

  const resolveMemoryGroupId = (value, groupList = memoryGroups) => {
    const raw = typeof value === "string" ? value.trim() : "";
    if (!raw) return effectiveMemoryGroupId;
    const groups = [{ id: "default", name: "Default" }, ...groupList];
    const lower = raw.toLowerCase();
    return (
      groups.find(
        (group) =>
          group.id.toLowerCase() === lower ||
          String(group.name).toLowerCase() === lower,
      )?.id ?? null
    );
  };

  const memoryGroupLabel = (value) => {
    if (!value) return "";
    const id = resolveMemoryGroupId(value);
    if (!id) return value;
    if (id === "default") return "Default";
    return memoryGroups.find((group) => group.id === id)?.name ?? value;
  };
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [reverting, setReverting] = useState(false);
  const reversible = !actions.some(
    (action) =>
      action.type === "agent_action" ||
      (action.type === "agent_session" && action.op === "delete"),
  );
  const [error, setError] = useState("");
  const previousState = useRef(null);

  const setDecision = (decision) => {
    if (message_index === undefined) return;
    setLocalState?.((prev) => {
      const messages = [...prev.messages];
      const message = messages[message_index];
      if (!message) return prev;
      messages[message_index] = {
        ...message,
        meta: { ...(message.meta || {}), actionDecision: decision },
      };
      return { ...prev, messages, flush: true };
    });
  };

  const conversationById = new Map(
    conversations.map((conversation) => [conversation.id, conversation]),
  );
  const folderById = new Map(folders.map((folder) => [folder.id, folder]));
  const workspaceById = new Map(
    workspaces.map((workspace) => [workspace.id, workspace]),
  );
  const agentById = new Map(agents.map((agent) => [agent.id, agent]));
  const originalTitles = useRef(new Map());

  const settingLabels = {
    model: "user_settings.default_model.title",
    default_memory_group: "user_settings.memory.groups.default_label",
    memory_mode: "user_settings.chat_preferences.memory.label",
    suggest_user_prompts: "user_settings.chat_preferences.suggestions.label",
    experience_level: "user_settings.experience.title",
    experience_manage: "user_settings.experience.manage_title",
    experience_ui: "user_settings.experience.ui_title",
    set_title_once:
      "user_settings.chat_preferences.suggestions.title_once.label",
    conversation_summaries: "user_settings.chat_preferences.summaries.label",
    show_timestamps: "user_settings.chat_preferences.messages.timestamps.label",
    send_with_enter: "user_settings.chat_preferences.submission.label",
    feedback_enabled: "user_settings.chat_preferences.feedback.label",
    feedback_send_transcripts:
      "user_settings.chat_preferences.feedback.transcript.label",
    html_render_mode: "user_settings.chat_preferences.html_render.label",
    html_load_external:
      "user_settings.chat_preferences.html_render.external_references.label",
    html_sanitization:
      "user_settings.chat_preferences.html_render.sanitization.label",
    render_typst: "user_settings.chat_preferences.typst.label",
    render_latex: "user_settings.chat_preferences.latex.label",
    render_graphviz: "user_settings.chat_preferences.graphviz.label",
    render_vega: "user_settings.chat_preferences.vega.label",
    render_chartjs: "user_settings.chat_preferences.chartjs.label",
    collapse_reasoning_while_streaming:
      "user_settings.chat_preferences.reasoning_streaming.label",
    document_conversion_mode:
      "user_settings.chat_preferences.document_conversion.label",
    mcp_tool_policy: "user_settings.chat_preferences.mcp_tools.label",
    timeout: "user_settings.timeout.title",
    sync_enabled: "user_settings.data.sync.enable_label",
    sync_auto: "user_settings.data.sync.auto_label",
    // Interface settings (`interface_settings`).
    dark_mode: "meta_chat.setting_dark_mode",
    theme: "theme.label",
    conversation_sort: "meta_chat.setting_sort",
    conversation_grouping: "folders.sort_label",
    show_tour: "meta_chat.setting_welcome_tour",
    show_usage_in_sidebar: "user_settings.sidebar_usage.label",
    warn_clear_history: "meta_chat.warning_clear_history",
    warn_close_chat: "meta_chat.warning_close_chat",
    warn_share_settings: "meta_chat.warning_share_settings",
    warn_regenerate: "meta_chat.warning_regenerate",
    warn_fork: "meta_chat.warning_fork",
    warn_workspace_delete: "meta_chat.warning_workspace_delete",
    warn_workspace_file_delete: "meta_chat.warning_workspace_file_delete",
    warn_restore_agent_sessions: "meta_chat.warning_restore_agent_sessions",
    temperature: "meta_chat.setting_temperature",
    top_p: "meta_chat.setting_top_p",
    reasoning_effort: "settings.reasoning_effort.title",
    memory_mode_override: "settings.memory_mode.label",
    agentic_mode: "settings.label_agentic_mode",
    enable_tools: "settings.tools_title",
    enable_web_search: "settings.label_web_search",
    web_search: "settings.label_web_search",
    image_generation: "settings.label_image_generation",
    image_modification: "settings.label_image_modification",
    audio_generation: "settings.label_audio_generation",
    image_analysis: "settings.label_image_analysis",
    create_docx: "settings.label_create_docx",
    arcana: "settings.label_arcana",
    mcp: "mcp.section_title",
    browser_storage: "settings.label_browser_storage",
    workspace_write_access: "settings.label_write_access",
    arcana_tools: "settings.label_arcana_tools",
    arcana_share: "arcanas.share_link_title",
    arcana_shares: "settings.arcana_in_use",
    data_classification: "conversation.data_classification.title",
  };

  const formatSettingValue = (key, value) => {
    if (key === "memory_mode") {
      const name = ["none", "recall", "learn"][Number(value)];
      return name
        ? t(`user_settings.chat_preferences.memory.options.${name}.label`, {
            defaultValue: String(value),
          })
        : String(value);
    }
    if (key === "html_render_mode") {
      return t(`user_settings.chat_preferences.html_render.options.${value}.label`, {
        defaultValue: String(value),
      });
    }
    if (key === "html_sanitization") {
      return t(
        `user_settings.chat_preferences.html_render.sanitization.options.${value}.label`,
        { defaultValue: String(value) },
      );
    }
    if (key === "document_conversion_mode") {
      return t(
        `user_settings.chat_preferences.document_conversion.options.${value}.label`,
        { defaultValue: String(value) },
      );
    }
    if (key === "send_with_enter") {
      if (value === null) return t("meta_chat.setting_device_default");
      const name = value ? "enter" : "shift_enter";
      return t(`user_settings.chat_preferences.submission.options.${name}.label`, {
        defaultValue: String(value),
      });
    }
    if (key === "feedback_enabled" && (value === null || value === undefined)) {
      return t("meta_chat.setting_deployment_default");
    }
    if (key === "mcp_tool_policy") {
      return t(
        `user_settings.chat_preferences.mcp_tools.options.${value}.label`,
        { defaultValue: String(value) },
      );
    }
    if (key === "timeout") {
      return `${Math.round(Number(value) / 1000)} ${t(
        "user_settings.timeout.seconds_short",
      )}`;
    }
    if (key === "experience_level") {
      return t(`user_settings.experience.levels.${value}.label`, {
        defaultValue: String(value),
      });
    }
    if (key === "experience_manage") {
      return `${t("user_settings.experience.manage_title")}: ${t(
        `user_settings.experience.manage.${value?.area}.label`,
        { defaultValue: value?.area || "" },
      )} ${value?.enabled ? t("meta_chat.setting_on") : t("meta_chat.setting_off")}`;
    }
    if (key === "experience_ui") {
      return `${t("user_settings.experience.ui_title")}: ${t(
        `user_settings.experience.ui.${value?.piece}`,
        { defaultValue: value?.piece || "" },
      )} ${value?.visible ? t("meta_chat.setting_on") : t("meta_chat.setting_off")}`;
    }
    if (key === "model") {
      const modelId = typeof value === "string" ? value : value?.id;
      const model = modelsData.find((item) => item.id === modelId);
      return model?.name || value?.name || modelId || t("settings.default");
    }
    if (key === "default_memory_group") {
      const group = memoryGroups.find((item) => item.id === value);
      return group?.name || t("user_settings.memory.groups.default_name");
    }
    if (key === "conversation_sort") {
      return t(`meta_chat.sort_${value}`, { defaultValue: String(value) });
    }
    if (key === "conversation_grouping") {
      return t(`meta_chat.grouping_${value}`, { defaultValue: String(value) });
    }
    if (typeof value === "boolean") {
      return value ? t("meta_chat.setting_on") : t("meta_chat.setting_off");
    }
    return String(value);
  };

  const formatConversationSettingValue = (key, value) => {
    if (key === "data_classification") {
      return t(
        value === "public"
          ? "conversation.data_classification.public"
          : "conversation.data_classification.confidential",
      );
    }
    if (key === "model") {
      const modelId = typeof value === "string" ? value : value?.id;
      const model = modelsData.find((item) => item.id === modelId);
      return model?.name || value?.name || modelId || t("settings.default");
    }
    if (key === "memory_mode_override") {
      if (value === "default" || value === undefined) {
        return t("settings.memory_mode.options.default.label");
      }
      const name = ["none", "recall", "learn"][Number(value)];
      return t(`settings.memory_mode.options.${name}.label`, {
        defaultValue: String(value),
      });
    }
    if (key === "reasoning_effort") {
      return value === null || value === undefined
        ? t("settings.default")
        : String(value);
    }
    if (key === "arcana_share") {
      if (!value) return t("meta_chat.setting_off");
      return (
        (typeof value === "object" && (value.name || value.collection)) ||
        String(value)
      );
    }
    if (key === "arcana_shares") {
      const list = Array.isArray(value) ? value : [];
      const names = list
        .map((item) =>
          typeof item === "string"
            ? item
            : item?.name || item?.collection || "",
        )
        .filter(Boolean);
      return names.length ? names.join(", ") : t("meta_chat.setting_off");
    }
    if (typeof value === "boolean") {
      return value ? t("meta_chat.setting_on") : t("meta_chat.setting_off");
    }
    return String(value);
  };

  const memoryText = (index) =>
    memories[index]?.text ||
    t("meta_chat.memory_item", { index: index + 1 });

  const promptPreview = (text) =>
    text.length > 60 ? `${text.slice(0, 60)}…` : text;

  const summaryFor = (action) => {
    if (action.type === "rename") {
      return t("meta_chat.rename_summary", {
        from: titleFor(action.conversationId),
        to: action.title,
      });
    }
    if (action.type === "move") {
      return t("meta_chat.move_summary", {
        title: titleFor(action.conversationId),
        topic: topicFor(action),
      });
    }
    if (action.type === "pin") {
      return t(
        action.pinned ? "meta_chat.pin_summary" : "meta_chat.unpin_summary",
        { title: titleFor(action.conversationId) },
      );
    }
    if (action.type === "pin_topic") {
      return t(
        action.pinned
          ? "meta_chat.pin_topic_summary"
          : "meta_chat.unpin_topic_summary",
        {
          topic:
            folderById.get(action.topicId)?.name || action.topicId,
        },
      );
    }
    if (action.type === "pin_workspace") {
      return t(
        action.pinned
          ? "meta_chat.pin_workspace_summary"
          : "meta_chat.unpin_workspace_summary",
        {
          workspace:
            workspaceById.get(action.workspaceId)?.name || action.workspaceId,
        },
      );
    }
    if (action.type === "workspace_setting") {
      return t("meta_chat.workspace_memory_group_summary", {
        workspace:
          workspaceById.get(action.workspaceId)?.name || action.workspaceId,
        group: memoryGroupLabel(action.value),
      });
    }
    if (action.type === "topic_setting") {
      return t("meta_chat.topic_memory_group_summary", {
        topic: folderById.get(action.topicId)?.name || action.topicId,
        group: memoryGroupLabel(action.value),
      });
    }
    if (action.type === "pin_agent") {
      return t(
        action.pinned
          ? "meta_chat.pin_agent_summary"
          : "meta_chat.unpin_agent_summary",
        {
          agent: agentById.get(action.agentId)?.name || action.agentId,
        },
      );
    }
    if (action.type === "setting") {
      if (action.key === "experience_manage") {
        const current =
          userSettings.experience?.manage?.[action.value?.area] === true;
        return t("meta_chat.setting_summary", {
          setting: t(settingLabels[action.key] || action.key, {
            defaultValue: action.key,
          }),
          from: current ? t("meta_chat.setting_on") : t("meta_chat.setting_off"),
          to: action.value?.enabled
            ? t("meta_chat.setting_on")
            : t("meta_chat.setting_off"),
        });
      }
      if (action.key === "experience_ui") {
        const current =
          userSettings.experience?.ui?.[action.value?.piece] !== false;
        return t("meta_chat.setting_summary", {
          setting: t(settingLabels[action.key] || action.key, {
            defaultValue: action.key,
          }),
          from: current ? t("meta_chat.setting_on") : t("meta_chat.setting_off"),
          to: action.value?.visible
            ? t("meta_chat.setting_on")
            : t("meta_chat.setting_off"),
        });
      }
      return t("meta_chat.setting_summary", {
        setting: t(settingLabels[action.key] || action.key, {
          defaultValue: action.key,
        }),
        from: formatSettingValue(
          action.key,
          action.key === "experience_level"
            ? userSettings.experience?.level
            : userSettings[action.key],
        ),
        to: formatSettingValue(action.key, action.value),
      });
    }
    if (action.type === "conversation_setting") {
      const setting = t(settingLabels[action.key] || action.key, {
        defaultValue: action.key,
      });
      const value = formatConversationSettingValue(action.key, action.value);
      if (action.scope === "all") {
        return t("meta_chat.conversation_setting_all_summary", {
          setting,
          value,
        });
      }
      return t("meta_chat.conversation_setting_summary", {
        setting,
        value,
        title: titleFor(action.conversationId),
      });
    }
    if (action.type === "create_chat") {
      return t("meta_chat.create_chat_summary", {
        title: action.title || t("conversation.untitled"),
        count: action.messages?.length ?? 0,
      });
    }
    if (action.type === "agent_action") {
      if (action.op === "prompt") {
        const text = typeof action.text === "string" ? action.text : "";
        return t("meta_chat.agent_prompt_summary", {
          chars: text.length,
          agent: action.agentId,
          preview: promptPreview(text),
        });
      }
      return t("meta_chat.agent_interrupt_summary", {
        agent: action.agentId,
      });
    }
    if (action.type === "agent_session") {
      return t(
        `meta_chat.agent_session_${action.op}_summary`,
        { agent: action.agentId, session: action.sessionId || action.title },
      );
    }
    if (action.type === "workspace_link") {
      return t(
        `meta_chat.workspace_${action.op}_summary`,
        { workspace: action.workspaceId, target: action.targetId },
      );
    }
    if (action.type === "mcp_server") {
      const target =
        action.scope === "global"
          ? t("meta_chat.mcp_target_global")
          : action.scope === "all"
            ? t("meta_chat.mcp_target_all")
            : titleFor(action.conversationId);
      const name = action.name || action.url;
      return t(`meta_chat.mcp_${action.op}_summary`, { name, target });
    }
    if (action.type === "team_member") {
      const workspace =
        resolveWorkspaceRef(action.workspace)?.name ?? action.workspace;
      if (action.op === "active") {
        return t("meta_chat.team_active_summary", {
          workspace,
          state: action.enabled
            ? t("meta_chat.setting_on")
            : t("meta_chat.setting_off"),
        });
      }
      if (action.op === "language") {
        return t("meta_chat.team_language_summary", {
          workspace,
          language: t(`team.language_${action.language}`),
        });
      }
      if (action.op === "paradigm") {
        return t("meta_chat.team_paradigm_summary", {
          workspace,
          paradigm: t(`team.paradigm_${action.paradigm}`),
        });
      }
      if (action.op === "share") {
        return t("meta_chat.team_share_summary", {
          workspace,
          state: action.enabled
            ? t("meta_chat.setting_on")
            : t("meta_chat.setting_off"),
        });
      }
      if (action.op === "suggest") {
        return t("meta_chat.team_suggest_summary", {
          workspace,
          state: action.enabled
            ? t("meta_chat.setting_on")
            : t("meta_chat.setting_off"),
        });
      }
      return t(`meta_chat.team_${action.op}_summary`, {
        name: action.name || action.member || "",
        workspace,
      });
    }
    if (action.type === "memory_group") {
      const group = memoryGroups.find((item) => item.id === action.id);
      const name = action.name || group?.name || action.id || "";
      if (action.op === "add") {
        return t("meta_chat.memory_group_add_summary", { name });
      }
      if (action.op === "rename") {
        return t("meta_chat.memory_group_rename_summary", {
          from: group?.name || action.id,
          to: action.name,
        });
      }
      return t("meta_chat.memory_group_delete_summary", { name });
    }
    if (action.type === "add_memory") {
      return action.group
        ? t("meta_chat.add_memory_group_summary", {
            text: action.text,
            group: memoryGroupLabel(action.group),
          })
        : t("meta_chat.add_memory_summary", { text: action.text });
    }
    if (action.type === "update_memory") {
      return action.group
        ? t("meta_chat.update_memory_group_summary", {
            from: memoryText(action.index),
            to: action.text,
            group: memoryGroupLabel(action.group),
          })
        : t("meta_chat.update_memory_summary", {
            from: memoryText(action.index),
            to: action.text,
          });
    }
    if (action.type === "delete_memory") {
      return t("meta_chat.delete_memory_summary", {
        text: memoryText(action.index),
      });
    }
    if (action.type === "e2ee_assign") {
      const key = (userSettings.e2ee_keys ?? []).find(
        (entry) =>
          entry.id === action.key ||
          (entry.name || "").toLowerCase() === (action.key || "").toLowerCase(),
      );
      return action.key
        ? t("meta_chat.e2ee_assign_summary", {
            model: action.modelId,
            key: key?.name || action.key,
          })
        : t("meta_chat.e2ee_clear_summary", { model: action.modelId });
    }
    return t("meta_chat.clear_memories_summary");
  };

  useEffect(() => {
    for (const action of actions) {
      if (originalTitles.current.has(action.conversationId)) continue;
      const conversation = conversationById.get(action.conversationId);
      if (!conversation) continue;
      originalTitles.current.set(
        action.conversationId,
        (conversation.title || "").trim() ||
          t("conversation.untitled", { defaultValue: "Untitled Chat" }),
      );
    }
  }, [actions, conversations, conversationById, t]);

  const titleFor = (conversationId) =>
    originalTitles.current.get(conversationId) ||
    (conversationById.get(conversationId)?.title || "").trim() ||
    t("conversation.untitled", { defaultValue: "Untitled Chat" });

  const topicFor = (action) => {
    if (action.folderId) {
      return (
        folderById.get(action.folderId)?.name ||
        action.folderName ||
        action.folderId
      );
    }
    if (action.folderName) return action.folderName;
    return t("meta_chat.unsorted_topic");
  };

  const handleAccept = async () => {
    if (applying || applied) return;
    setApplying(true);
    setError("");

    try {
      const prepared = [];
      const createdChats = [];
      const settingUpdates = {};
      // The interface preferences live in their own slice, so their proposals
      // are collected apart from the `user_settings` import.
      const interfaceUpdates = {};
      const e2eeAssignments = [];
      const memoryActions = actions.filter((action) =>
        [
          "add_memory",
          "update_memory",
          "delete_memory",
          "clear_memories",
        ].includes(action.type),
      );
      const groupActions = actions.filter(
        (action) => action.type === "memory_group",
      );
      let updatedMemories = null;

      for (const action of actions) {
        if (action.type === "setting") {
          if (action.key === "experience_level") {
            // Seed the edit switches exactly like `setExperienceLevel` does.
            settingUpdates.experience = {
              ...(settingUpdates.experience ?? userSettings.experience ?? {}),
              level: action.value,
              manage: {
                arcanas: action.value === "advanced",
                mcp_servers: action.value === "advanced",
                agents: action.value === "advanced",
              },
            };
          } else if (action.key === "experience_manage") {
            const current =
              settingUpdates.experience ?? userSettings.experience ?? {};
            settingUpdates.experience = {
              ...current,
              manage: {
                ...(current.manage || {}),
                [action.value.area]: action.value.enabled,
              },
            };
          } else if (action.key === "experience_ui") {
            const current =
              settingUpdates.experience ?? userSettings.experience ?? {};
            settingUpdates.experience = {
              ...current,
              ui: {
                ...(current.ui || {}),
                [action.value.piece]: action.value.visible,
              },
            };
          } else if (isInterfaceSettingKey(action.key)) {
            interfaceUpdates[action.key] = action.value;
          } else {
            settingUpdates[action.key] = action.value;
          }
          // `importUserSettings` normalizes the same way: only Advanced keeps
          // editable areas, so the expected snapshot must match what is stored.
          if (
            settingUpdates.experience &&
            settingUpdates.experience.level !== "advanced"
          ) {
            settingUpdates.experience = {
              ...settingUpdates.experience,
              manage: { arcanas: false, mcp_servers: false, agents: false },
            };
          }
          continue;
        }

        if (action.type === "e2ee_assign") {
          e2eeAssignments.push(action);
          continue;
        }

        if (action.type === "conversation_setting") {
          continue;
        }

        if (
          action.type === "mcp_server" ||
          action.type === "create_chat" ||
          action.type === "workspace_link" ||
          action.type === "workspace_setting" ||
          action.type === "topic_setting" ||
          action.type === "agent_action" ||
          action.type === "agent_session"
        ) {
          continue;
        }

        if (
          [
            "add_memory",
            "update_memory",
            "delete_memory",
            "clear_memories",
          ].includes(action.type)
        ) {
          if (
            (action.type === "update_memory" ||
              action.type === "delete_memory") &&
            (!Number.isInteger(action.index) ||
              action.index < 0 ||
              action.index >= memories.length)
          ) {
            throw new Error("Memory not found");
          }
          continue;
        }

        if (action.type === "pin_topic") {
          const folder =
            folderById.get(action.topicId) ||
            (await getFolder(action.topicId));
          if (!folder) {
            throw new Error("Topic not found");
          }
          prepared.push({
            ...action,
            previousPinned: folder.pinned === true,
          });
          continue;
        }

        if (action.type === "pin_workspace") {
          const workspace =
            workspaceById.get(action.workspaceId) ||
            (await getWorkspace(action.workspaceId));
          if (!workspace) {
            throw new Error("Workspace not found");
          }
          prepared.push({
            ...action,
            previousPinned: workspace.pinned === true,
          });
          continue;
        }

        if (action.type === "pin_agent") {
          const agent = getAgents().find(
            (item) => item.id === action.agentId,
          );
          if (!agent) {
            throw new Error("Agent not found");
          }
          prepared.push({
            ...action,
            previousPinned: agent.pinned === true,
          });
          continue;
        }

        const conversation = await getConversationMeta(
          action.conversationId,
        );
        if (!conversation) {
          throw new Error("Conversation not found");
        }

        if (action.type === "rename") {
          prepared.push({
            ...action,
            previousTitle: conversation.title || "",
          });
          continue;
        }

        if (action.type === "pin") {
          prepared.push({
            ...action,
            previousPinned: conversation.pinned === true,
          });
          continue;
        }

        let folderId = action.folderId || null;
        if (folderId) {
          const folder = await getFolder(folderId);
          if (!folder) {
            if (!action.folderName) throw new Error("Topic not found");
            folderId = await ensureFolder(action.folderName);
          }
        } else if (action.folderName) {
          folderId = await ensureFolder(action.folderName);
        }
        prepared.push({
          ...action,
          resolvedFolderId: folderId,
          previousFolderId: conversation.folderId ?? null,
        });
      }

      // A default model is stored as the `/models` row, not as a bare id, so the
      // chat keeps the label and capability flags it needs.
      if (Object.prototype.hasOwnProperty.call(settingUpdates, "model")) {
        const wanted = settingUpdates.model;
        const model = modelsData.find(
          (item) => item.id === wanted || item.name === wanted,
        );
        if (!model) throw new Error("Model not found");
        settingUpdates.model = model;
      }

      // Group changes come first: a proposal that also sets the default group
      // must see the group it names, and a deleted group moves its memories to
      // the standard one exactly like the reducer does.
      let updatedGroups = null;
      if (groupActions.length > 0) {
        const nextGroups = (userSettings.memory_groups ?? []).map((group) => ({
          ...group,
        }));
        let nextMemories = memories.map((memory) => ({ ...memory }));
        for (const action of groupActions) {
          if (action.op === "add") {
            nextGroups.push({
              id: `meta-group-${Date.now()}-${nextGroups.length}`,
              name: action.name,
            });
            continue;
          }
          const index = nextGroups.findIndex(
            (group) => group.id === action.id,
          );
          if (index < 0) throw new Error("Memory group not found");
          if (action.op === "rename") {
            nextGroups[index] = { ...nextGroups[index], name: action.name };
            continue;
          }
          nextGroups.splice(index, 1);
          nextMemories = nextMemories.map((memory) =>
            (memory.groupId ?? "default") === action.id
              ? { ...memory, groupId: "default" }
              : memory,
          );
        }
        updatedGroups = nextGroups;
        updatedMemories = nextMemories;
      }

      if (memoryActions.length > 0) {
        if (memoryActions.some((action) => action.type === "clear_memories")) {
          updatedMemories = [];
        } else {
          const deletionIndexes = new Set(
            memoryActions
              .filter((action) => action.type === "delete_memory")
              .map((action) => action.index),
          );
          const updatesByIndex = new Map();
          for (const action of memoryActions) {
            if (action.type !== "update_memory") continue;
            const update = { text: action.text };
            if (action.group) {
              const groupId = resolveMemoryGroupId(
                action.group,
                updatedGroups ?? memoryGroups,
              );
              if (!groupId) throw new Error("Memory group not found");
              update.groupId = groupId;
            }
            updatesByIndex.set(action.index, update);
          }
          updatedMemories = (updatedMemories ?? memories)
            .map((memory, index) =>
              updatesByIndex.has(index)
                ? { ...memory, ...updatesByIndex.get(index) }
                : memory,
            )
            .filter((_, index) => !deletionIndexes.has(index));
          for (const action of memoryActions) {
            if (action.type !== "add_memory") continue;
            const groupId = action.group
              ? resolveMemoryGroupId(
                  action.group,
                  updatedGroups ?? memoryGroups,
                )
              : effectiveMemoryGroupId;
            if (!groupId) throw new Error("Memory group not found");
            updatedMemories.push({
              id: `meta-${Date.now()}-${updatedMemories.length}`,
              text: action.text,
              createdAt: new Date().toISOString(),
              groupId,
            });
          }
        }
      }

      const conversationSettingsPlan = new Map();
      for (const action of actions.filter(
        (item) => item.type === "conversation_setting",
      )) {
        const targets =
          action.scope === "all"
            ? conversations
            : [await getConversationMeta(action.conversationId)];
        if (targets.length === 0) {
          throw new Error("No conversations found");
        }
        for (const conversation of targets) {
          if (!conversation || conversation.isMetaChat) continue;
          const entry = conversationSettingsPlan.get(conversation.id) || {
            id: conversation.id,
            previous: {},
            expected: {},
          };
          let nextValue = action.value;
          if (action.key === "model") {
            const model = modelsData.find(
              (item) => item.id === action.value || item.name === action.value,
            );
            if (!model) throw new Error("Model not found");
            nextValue = model;
          }
          if (action.key === "arcana_share") {
            // The marker carries the collection reference; the chat stores the
            // resolved object the agent tools read.
            nextValue =
              parseArcanaShareRef(
                typeof action.value === "string"
                  ? action.value
                  : action.value?.collection,
              ) ?? undefined;
          }
          if (action.key === "arcana_shares") {
            // The chat owns the list the read tools take; the marker carries
            // references, so resolve each one and keep its short description.
            const list = Array.isArray(action.value)
              ? action.value
              : action.value === null || action.value === ""
                ? []
                : [action.value];
            nextValue = list
              .map((item) => {
                const ref = parseArcanaShareRef(
                  typeof item === "string" ? item : item?.collection,
                );
                if (!ref) return null;
                const description =
                  typeof item?.description === "string"
                    ? item.description.trim()
                    : "";
                return description ? { ...ref, description } : ref;
              })
              .filter(Boolean);
            if (!nextValue.length) nextValue = undefined;
          }
          entry.previous[action.key] = readConversationSetting(
            conversation.settings,
            action.key,
          );
          entry.expected[action.key] = nextValue;
          conversationSettingsPlan.set(conversation.id, entry);
        }
      }
      if (
        actions.some((action) => action.type === "conversation_setting") &&
        conversationSettingsPlan.size === 0
      ) {
        throw new Error("No conversations found");
      }

      const mcpPlan = new Map();
      for (const action of actions.filter(
        (item) => item.type === "mcp_server" && item.scope !== "global",
      )) {
        const targets =
          action.scope === "all"
            ? conversations
            : [await getConversationMeta(action.conversationId)];
        if (targets.length === 0) {
          throw new Error("No conversations found");
        }
        for (const conversation of targets) {
          if (!conversation || conversation.isMetaChat) continue;
          const entry = mcpPlan.get(conversation.id) || {
            id: conversation.id,
            previous: readMcpServers(conversation.settings),
            expected: readMcpServers(conversation.settings),
          };
          entry.expected = applyMcpAction(entry.expected, action);
          mcpPlan.set(conversation.id, entry);
        }
      }
      if (
        actions.some(
          (action) =>
            action.type === "mcp_server" && action.scope !== "global",
        ) &&
        mcpPlan.size === 0
      ) {
        throw new Error("No conversations found");
      }

      const globalMcpActions = actions.filter(
        (action) => action.type === "mcp_server" && action.scope === "global",
      );
      let globalMcpSnapshot = null;
      if (globalMcpActions.length > 0) {
        const previous = cloneMcpServers(userSettings.mcp_servers);
        let expected = previous;
        for (const action of globalMcpActions) {
          expected = applyGlobalMcpAction(expected, action);
        }
        globalMcpSnapshot = { previous, expected };
      }

      // The workspace's AI team: resolve every target before writing anything, so
      // a stale member reference fails the card instead of half-applying it.
      const teamPlan = [];
      for (const action of actions.filter(
        (item) => item.type === "team_member",
      )) {
        const workspace = resolveWorkspaceRef(action.workspace);
        if (!workspace) throw new Error("Workspace not found");
        if (action.op === "active") {
          teamPlan.push({
            action,
            workspaceId: workspace.id,
            previousEnabled: workspace.teamEnabled !== false,
          });
          continue;
        }
        if (action.op === "language") {
          teamPlan.push({
            action,
            workspaceId: workspace.id,
            previousLanguage: workspace.teamLanguage ?? "auto",
          });
          continue;
        }
        if (action.op === "paradigm") {
          teamPlan.push({
            action,
            workspaceId: workspace.id,
            previousParadigm: normalizeTeamDiscussionParadigm(
              workspace.teamDiscussionParadigm,
            ),
          });
          continue;
        }
        if (action.op === "share") {
          teamPlan.push({
            action,
            workspaceId: workspace.id,
            previousShareOutput: workspace.teamShareOutput !== false,
          });
          continue;
        }
        if (action.op === "suggest") {
          teamPlan.push({
            action,
            workspaceId: workspace.id,
            previousSuggestReplies: workspace.teamSuggestReplies !== false,
          });
          continue;
        }
        if (action.op === "add") {
          if (!action.name || !action.prompt) {
            throw new Error("A team member needs a name and a prompt");
          }
          teamPlan.push({ action, workspaceId: workspace.id, previous: null });
          continue;
        }
        const members = await listTeamParticipants(workspace.id);
        const needle = String(action.member || "").toLowerCase();
        const member =
          members.find((entry) => entry.id === action.member) ||
          members.find((entry) => entry.slug === needle) ||
          members.find((entry) => entry.name.toLowerCase() === needle);
        if (!member) throw new Error("Team member not found");
        teamPlan.push({
          action,
          workspaceId: workspace.id,
          previous: { ...member },
        });
      }

      const workspaceLinks = [];
      for (const action of actions.filter(
        (item) => item.type === "workspace_link",
      )) {
        const exists =
          action.targetKind === "agent"
            ? await hasWorkspaceAgentLink(
                action.workspaceId,
                action.targetId,
              )
            : await hasWorkspaceChatLink(
                action.workspaceId,
                action.targetId,
              );
        workspaceLinks.push({
          ...action,
          previous: exists,
          expected: action.op === "attach",
        });
      }

      const workspaceSettingsPlan = new Map();
      for (const action of actions.filter(
        (item) => item.type === "workspace_setting",
      )) {
        if (action.key !== "memory_group") continue;
        const workspace =
          workspaceById.get(action.workspaceId) ||
          (await getWorkspace(action.workspaceId));
        if (!workspace) throw new Error("Workspace not found");
        const groupId = resolveMemoryGroupId(action.value ?? "default");
        if (!groupId) throw new Error("Memory group not found");
        const existing = workspaceSettingsPlan.get(workspace.id);
        workspaceSettingsPlan.set(workspace.id, {
          workspaceId: workspace.id,
          previous:
            existing?.previous ??
            (typeof workspace.memoryGroupId === "string" &&
            workspace.memoryGroupId.trim()
              ? workspace.memoryGroupId.trim()
              : "default"),
          expected: groupId,
        });
      }

      const topicSettingsPlan = new Map();
      for (const action of actions.filter(
        (item) => item.type === "topic_setting",
      )) {
        if (action.key !== "memory_group") continue;
        const topic =
          folderById.get(action.topicId) ||
          (await getFolder(action.topicId));
        if (!topic) throw new Error("Topic not found");
        const groupId = resolveMemoryGroupId(action.value ?? "default");
        if (!groupId) throw new Error("Memory group not found");
        const existing = topicSettingsPlan.get(topic.id);
        topicSettingsPlan.set(topic.id, {
          topicId: topic.id,
          previous:
            existing?.previous ??
            (typeof topic.memoryGroupId === "string" &&
            topic.memoryGroupId.trim()
              ? topic.memoryGroupId.trim()
              : "default"),
          expected: groupId,
        });
      }

      let e2eeModelsSnapshot = null;
      if (e2eeAssignments.length > 0) {
        const knownKeys = Array.isArray(userSettings.e2ee_keys)
          ? userSettings.e2ee_keys
          : [];
        const previous = { ...(userSettings.e2ee_models || {}) };
        const expected = { ...previous };
        for (const action of e2eeAssignments) {
          if (!action.key) {
            delete expected[action.modelId];
            continue;
          }
          const needle = action.key.toLowerCase();
          const key =
            knownKeys.find((entry) => entry.id === action.key) ||
            knownKeys.find(
              (entry) => (entry.name || "").toLowerCase() === needle,
            );
          if (!key) throw new Error("Encryption key not found");
          expected[action.modelId] = key.id;
        }
        e2eeModelsSnapshot = { previous, expected };
      }

      previousState.current = {
        chats: prepared.map((action) => {
          if (action.type === "rename") {
            return {
              type: "rename",
              conversationId: action.conversationId,
              expectedTitle: action.title,
              previousTitle: action.previousTitle,
            };
          }
          if (action.type === "pin") {
            return {
              type: "pin",
              conversationId: action.conversationId,
              expectedPinned: action.pinned === true,
              previousPinned: action.previousPinned === true,
            };
          }
          if (action.type === "pin_topic") {
            return {
              type: "pin_topic",
              topicId: action.topicId,
              expectedPinned: action.pinned === true,
              previousPinned: action.previousPinned === true,
            };
          }
          if (action.type === "pin_workspace") {
            return {
              type: "pin_workspace",
              workspaceId: action.workspaceId,
              expectedPinned: action.pinned === true,
              previousPinned: action.previousPinned === true,
            };
          }
          if (action.type === "pin_agent") {
            return {
              type: "pin_agent",
              agentId: action.agentId,
              expectedPinned: action.pinned === true,
              previousPinned: action.previousPinned === true,
            };
          }
          return {
            type: "move",
            conversationId: action.conversationId,
            expectedFolderId: action.resolvedFolderId ?? null,
            previousFolderId: action.previousFolderId ?? null,
          };
        }),
        settings: Object.fromEntries(
          Object.entries(settingUpdates).map(([key, expected]) => [
            key,
            {
              previous: readUserSetting(userSettings, key),
              expected,
            },
          ]),
        ),
        interfaceSettings: Object.fromEntries(
          Object.entries(interfaceUpdates).map(([key, expected]) => [
            key,
            {
              previous: readInterfaceSetting(interfaceSettings, key),
              expected,
            },
          ]),
        ),
        memoryGroups: updatedGroups
          ? {
              previous: (userSettings.memory_groups ?? []).map((group) => ({
                ...group,
              })),
              expected: updatedGroups.map((group) => ({ ...group })),
            }
          : null,
        memories: updatedMemories
          ? {
              previous: memories.map((memory) => ({ ...memory })),
              expected: updatedMemories.map((memory) => ({ ...memory })),
            }
          : null,
        conversationSettings: [...conversationSettingsPlan.values()].map(
          (entry) => ({
            id: entry.id,
            previous: { ...entry.previous },
            expected: { ...entry.expected },
          }),
        ),
        mcpServers: [...mcpPlan.values()].map((entry) => ({
          id: entry.id,
          previous: cloneMcpServers(entry.previous),
          expected: cloneMcpServers(entry.expected),
        })),
        globalMcpServers: globalMcpSnapshot
          ? {
              previous: cloneMcpServers(globalMcpSnapshot.previous),
              expected: cloneMcpServers(globalMcpSnapshot.expected),
            }
          : null,
        createdChats,
        workspaceLinks: workspaceLinks.map((link) => ({ ...link })),
        workspaceSettings: [...workspaceSettingsPlan.values()].map(
          (entry) => ({ ...entry }),
        ),
        topicSettings: [...topicSettingsPlan.values()].map((entry) => ({
          ...entry,
        })),
        agentSessions: [],
        e2eeModels: e2eeModelsSnapshot,
        // The plan objects are mutated below with the ids and values the apply
        // produced, so the revert compares against what actually landed.
        team: teamPlan,
      };

      for (const action of prepared) {
        if (action.type === "rename") {
          await updateConversationMeta(action.conversationId, {
            title: action.title,
          });
          setLocalState?.((previous) =>
            previous?.id === action.conversationId
              ? { ...previous, title: action.title }
              : previous,
          );
          continue;
        }

        if (action.type === "pin_topic") {
          await setFolderPinned(action.topicId, action.pinned);
          continue;
        }

        if (action.type === "pin_workspace") {
          await setWorkspacePinned(action.workspaceId, action.pinned);
          continue;
        }

        if (action.type === "pin_agent") {
          setAgentPinned(action.agentId, action.pinned);
          continue;
        }

        if (action.type === "pin") {
          await setConversationPinned(action.conversationId, action.pinned);
          setLocalState?.((previous) =>
            previous?.id === action.conversationId
              ? { ...previous, pinned: action.pinned }
              : previous,
          );
          continue;
        }

        const folderId = action.resolvedFolderId ?? null;
        await assignConversationToFolder(action.conversationId, folderId);
        setLocalState?.((previous) =>
          previous?.id === action.conversationId
            ? { ...previous, folderId }
            : previous,
        );
      }

      for (const entry of conversationSettingsPlan.values()) {
        const conversation = await getConversationMeta(entry.id);
        if (!conversation) throw new Error("Conversation not found");
        const settings = applyConversationSettingValues(
          conversation.settings,
          entry.expected,
        );
        await updateConversationMeta(entry.id, { settings });
        setLocalState?.((previous) =>
          previous?.id === entry.id
            ? { ...previous, settings }
            : previous,
        );
      }

      for (const entry of mcpPlan.values()) {
        const conversation = await getConversationMeta(entry.id);
        if (!conversation) throw new Error("Conversation not found");
        const settings = { ...(conversation.settings || {}), mcp_servers: entry.expected };
        await updateConversationMeta(entry.id, { settings });
        setLocalState?.((previous) =>
          previous?.id === entry.id ? { ...previous, settings } : previous,
        );
      }

      for (const entry of teamPlan) {
        const { action, workspaceId, previous } = entry;
        if (action.op === "active") {
          await updateWorkspace(workspaceId, { teamEnabled: action.enabled });
          entry.expectedEnabled = action.enabled;
          continue;
        }
        if (action.op === "language") {
          await updateWorkspace(workspaceId, {
            teamLanguage: action.language,
          });
          entry.expectedLanguage = action.language;
          continue;
        }
        if (action.op === "paradigm") {
          await updateWorkspace(workspaceId, {
            teamDiscussionParadigm: action.paradigm,
          });
          entry.expectedParadigm = action.paradigm;
          continue;
        }
        if (action.op === "share") {
          await updateWorkspace(workspaceId, {
            teamShareOutput: action.enabled,
          });
          entry.expectedShareOutput = action.enabled;
          continue;
        }
        if (action.op === "suggest") {
          await updateWorkspace(workspaceId, {
            teamSuggestReplies: action.enabled,
          });
          entry.expectedSuggestReplies = action.enabled;
          continue;
        }
        if (action.op === "add") {
          entry.createdId = await addTeamMemberFromPrompt(
            workspaceId,
            action.name,
            action.prompt,
          );
          continue;
        }
        if (action.op === "remove") {
          await removeTeamMember(previous);
          continue;
        }
        const prompt = action.prompt ?? previous.prompt;
        const name = action.name ?? previous.name;
        const enabled =
          typeof action.enabled === "boolean"
            ? action.enabled
            : previous.enabled;
        await saveTeamParticipant({
          id: previous.id,
          workspaceId,
          name,
          prompt,
          sourcePath: null,
          enabled,
        });
        entry.expected = { name, prompt, enabled };
      }

      const createChatActions = actions.filter(
        (action) => action.type === "create_chat",
      );
      for (const action of createChatActions) {
        let folderId = action.folderId || null;
        if (folderId) {
          const folder = await getFolder(folderId);
          if (!folder) throw new Error("Topic not found");
        } else if (action.folderName) {
          folderId = await ensureFolder(action.folderName);
        }
        const payload = buildCreateChatPayload(
          action,
          userSettings,
          modelsData,
          folderId,
        );
        const id = await createConversation(payload);
        if (action.pinned) {
          await updateConversationMeta(id, { pinned: true });
        }
        createdChats.push({
          id,
          title: payload.title,
          settings: payload.settings,
          messages: payload.messages.map(normalizeCreatedMessage),
        });
      }

      for (const action of actions.filter(
        (item) => item.type === "agent_session",
      )) {
        const agent = getAgents().find((item) => item.id === action.agentId);
        if (!agent) throw new Error("Agent not found");
        const previousSessionId = agent.sessionId || null;
        if (action.op === "delete") {
          await deleteAgentSession(agent, { id: action.sessionId });
        } else if (action.op === "create") {
          const session = await createAgentSession(agent, action.title);
          previousState.current.agentSessions.push({
            agentId: agent.id,
            previousSessionId,
            expectedSessionId: session.id,
            createdSessionId: session.id,
          });
          window.dispatchEvent(
            new CustomEvent("chatai:agent-sessions-changed", {
              detail: { agentId: agent.id },
            }),
          );
        } else {
          switchAgentSession(agent, action.sessionId);
          previousState.current.agentSessions.push({
            agentId: agent.id,
            previousSessionId,
            expectedSessionId: action.sessionId,
          });
        }
      }

      for (const action of actions.filter(
        (item) => item.type === "agent_action",
      )) {
        const agent = getAgents().find((item) => item.id === action.agentId);
        if (!agent?.sessionId) throw new Error("Agent not found");
        if (action.op === "prompt") {
          await sendOpencodePrompt(agent, agent.sessionId, action.text, []);
        } else {
          await interruptOpencodeSession(agent, agent.sessionId);
        }
      }

      for (const link of workspaceLinks) {
        const attach = link.op === "attach";
        if (link.targetKind === "agent") {
          if (attach) {
            await attachWorkspaceAgent(link.workspaceId, link.targetId);
          } else {
            await detachWorkspaceAgent(link.workspaceId, link.targetId);
          }
        } else if (attach) {
          await attachWorkspaceChat(link.workspaceId, link.targetId);
        } else {
          await detachWorkspaceChat(link.workspaceId, link.targetId);
        }
      }

      for (const entry of workspaceSettingsPlan.values()) {
        await updateWorkspace(entry.workspaceId, {
          memoryGroupId: entry.expected,
        });
      }
      for (const entry of topicSettingsPlan.values()) {
        await setFolderMemoryGroup(entry.topicId, entry.expected);
      }

      if (globalMcpSnapshot) {
        dispatch(
          importUserSettings({ mcp_servers: globalMcpSnapshot.expected }),
        );
      }
      // Groups before settings: `default_memory_group` is validated against the
      // groups that exist once this card is applied.
      if (updatedGroups) {
        dispatch(importUserSettings({ memory_groups: updatedGroups }));
      }
      if (Object.keys(settingUpdates).length > 0) {
        dispatch(importUserSettings(settingUpdates));
      }
      if (e2eeModelsSnapshot) {
        dispatch(importUserSettings({ e2ee_models: e2eeModelsSnapshot.expected }));
      }
      if (updatedMemories) {
        dispatch(importUserSettings({ memories: updatedMemories }));
      }
      if (Object.keys(interfaceUpdates).length > 0) {
        // `theme` is device-local, so the sync-import reducer deliberately skips
        // it; it has a reducer of its own.
        const { theme, ...synced } = interfaceUpdates;
        if (Object.keys(synced).length > 0) {
          dispatch(importInterfaceSettings(synced));
        }
        if (theme !== undefined) dispatch(setBrandTheme(theme));
      }

      setApplied(true);
      setDecision("accepted");
      notifySuccess(t("meta_chat.changes_applied"));
    } catch (applyError) {
      console.error("Failed to apply Meta chat changes", applyError);
      setError(t("meta_chat.apply_failed"));
      notifyError(t("meta_chat.apply_failed"));
    } finally {
      setApplying(false);
    }
  };

  const valuesEqual = (first, second) =>
    JSON.stringify(first) === JSON.stringify(second);

  const conversationSettingMatches = (key, current, expected) => {
    if (key === "model") {
      const currentId = typeof current === "string" ? current : current?.id;
      const expectedId = typeof expected === "string" ? expected : expected?.id;
      return currentId === expectedId;
    }
    return valuesEqual(current, expected);
  };

  const applyConversationSettingValues = (settings, values) => {
    const next = { ...(settings || {}) };
    let tools;
    for (const [key, value] of Object.entries(values)) {
      // Confidential is permanent: never write "public" over a stored
      // "confidential", not even through a revert of an older change.
      if (
        key === "data_classification" &&
        value === "public" &&
        next.data_classification === "confidential"
      ) {
        continue;
      }
      if (CONVERSATION_TOOL_SETTING_KEYS.has(key)) {
        tools ??= { ...(next.tools || {}) };
        if (value === undefined) delete tools[key];
        else tools[key] = value;
        continue;
      }
      if (value === undefined) {
        delete next[key];
      } else {
        next[key] = value;
      }
    }
    if (tools) {
      if (Object.keys(tools).length) next.tools = tools;
      else delete next.tools;
    }
    return next;
  };

  const handleRevert = async () => {
    if (!applied || reverting || !previousState.current) return;
    setReverting(true);
    setError("");

    try {
      const snapshot = previousState.current;

      for (const chat of snapshot.chats) {
        if (chat.type === "pin_topic") {
          const folder = await getFolder(chat.topicId);
          if (
            !folder ||
            (folder.pinned === true) !== chat.expectedPinned
          ) {
            throw new Error("Topic pinned state changed");
          }
          continue;
        }

        if (chat.type === "pin_workspace") {
          const workspace = await getWorkspace(chat.workspaceId);
          if (
            !workspace ||
            (workspace.pinned === true) !== chat.expectedPinned
          ) {
            throw new Error("Workspace pinned state changed");
          }
          continue;
        }

        if (chat.type === "pin_agent") {
          const agent = getAgents().find(
            (item) => item.id === chat.agentId,
          );
          if (!agent || (agent.pinned === true) !== chat.expectedPinned) {
            throw new Error("Agent pinned state changed");
          }
          continue;
        }

        const current = await getConversationMeta(chat.conversationId);
        if (!current) throw new Error("Conversation not found");
        if (chat.type === "rename") {
          if ((current.title || "") !== chat.expectedTitle) {
            throw new Error("Conversation title changed");
          }
        } else if (chat.type === "pin") {
          if ((current.pinned === true) !== chat.expectedPinned) {
            throw new Error("Conversation pinned state changed");
          }
        } else if (
          (current.folderId ?? null) !== (chat.expectedFolderId ?? null)
        ) {
          throw new Error("Conversation topic changed");
        }
      }

      for (const [key, values] of Object.entries(snapshot.settings)) {
        if (!valuesEqual(readUserSetting(userSettings, key), values.expected)) {
          throw new Error("Setting changed");
        }
      }

      for (const [key, values] of Object.entries(
        snapshot.interfaceSettings || {},
      )) {
        if (
          !valuesEqual(readInterfaceSetting(interfaceSettings, key), values.expected)
        ) {
          throw new Error("Setting changed");
        }
      }

      if (
        snapshot.memoryGroups &&
        !valuesEqual(
          userSettings.memory_groups ?? [],
          snapshot.memoryGroups.expected,
        )
      ) {
        throw new Error("Memory groups changed");
      }

      if (
        snapshot.e2eeModels &&
        !valuesEqual(
          userSettings.e2ee_models || {},
          snapshot.e2eeModels.expected,
        )
      ) {
        throw new Error("Encryption assignment changed");
      }

      for (const entry of snapshot.conversationSettings || []) {
        const current = await getConversationMeta(entry.id);
        if (!current) throw new Error("Conversation not found");
        for (const [key, expected] of Object.entries(entry.expected)) {
          const currentValue = readConversationSetting(current.settings, key);
          if (!conversationSettingMatches(key, currentValue, expected)) {
            throw new Error("Conversation setting changed");
          }
        }
      }

      for (const entry of snapshot.mcpServers || []) {
        const current = await getConversationMeta(entry.id);
        if (!current) throw new Error("Conversation not found");
        if (!valuesEqual(readMcpServers(current.settings), entry.expected)) {
          throw new Error("MCP servers changed");
        }
      }

      if (
        snapshot.globalMcpServers &&
        !valuesEqual(
          userSettings.mcp_servers ?? [],
          snapshot.globalMcpServers.expected,
        )
      ) {
        throw new Error("MCP servers changed");
      }

      for (const link of snapshot.workspaceLinks || []) {
        const exists =
          link.targetKind === "agent"
            ? await hasWorkspaceAgentLink(link.workspaceId, link.targetId)
            : await hasWorkspaceChatLink(link.workspaceId, link.targetId);
        if (exists !== link.expected) {
          throw new Error("Workspace link changed");
        }
      }

      for (const entry of snapshot.workspaceSettings || []) {
        const workspace = await getWorkspace(entry.workspaceId);
        const currentGroup =
          typeof workspace?.memoryGroupId === "string" &&
          workspace.memoryGroupId.trim()
            ? workspace.memoryGroupId.trim()
            : "default";
        if (!workspace || currentGroup !== entry.expected) {
          throw new Error("Workspace setting changed");
        }
      }

      for (const entry of snapshot.topicSettings || []) {
        const topic = await getFolder(entry.topicId);
        const currentGroup =
          typeof topic?.memoryGroupId === "string" &&
          topic.memoryGroupId.trim()
            ? topic.memoryGroupId.trim()
            : "default";
        if (!topic || currentGroup !== entry.expected) {
          throw new Error("Topic setting changed");
        }
      }

      for (const entry of snapshot.agentSessions || []) {
        const agent = getAgents().find((item) => item.id === entry.agentId);
        if (!agent) throw new Error("Agent not found");
        if (agent.sessionId !== entry.expectedSessionId) {
          throw new Error("Agent session changed");
        }
      }

      for (const entry of snapshot.team || []) {
        const { action, workspaceId, previous } = entry;
        if (action.op === "active") {
          const current = await getWorkspace(workspaceId);
          if (
            (current?.teamEnabled !== false) !==
            (entry.expectedEnabled ?? action.enabled)
          ) {
            throw new Error("Team state changed");
          }
          continue;
        }
        if (action.op === "language") {
          const current = await getWorkspace(workspaceId);
          if (
            (current?.teamLanguage ?? "auto") !==
            (entry.expectedLanguage ?? action.language)
          ) {
            throw new Error("Team language changed");
          }
          continue;
        }
        if (action.op === "paradigm") {
          const current = await getWorkspace(workspaceId);
          if (
            normalizeTeamDiscussionParadigm(
              current?.teamDiscussionParadigm,
            ) !== (entry.expectedParadigm ?? action.paradigm)
          ) {
            throw new Error("Team discussion paradigm changed");
          }
          continue;
        }
        if (action.op === "share") {
          const current = await getWorkspace(workspaceId);
          if (
            (current?.teamShareOutput !== false) !==
            (entry.expectedShareOutput ?? action.enabled)
          ) {
            throw new Error("Team output sharing changed");
          }
          continue;
        }
        if (action.op === "suggest") {
          const current = await getWorkspace(workspaceId);
          if (
            (current?.teamSuggestReplies !== false) !==
            (entry.expectedSuggestReplies ?? action.enabled)
          ) {
            throw new Error("Team reply suggestions changed");
          }
          continue;
        }
        const members = await listTeamParticipants(workspaceId);
        if (action.op === "add") {
          if (!members.some((member) => member.id === entry.createdId)) {
            throw new Error("Team member changed");
          }
          continue;
        }
        const current = members.find((member) => member.id === previous.id);
        if (action.op === "remove") {
          if (current) throw new Error("Team member changed");
          continue;
        }
        const expected = entry.expected ?? {};
        if (
          !current ||
          current.name !== expected.name ||
          current.prompt !== expected.prompt ||
          current.enabled !== expected.enabled
        ) {
          throw new Error("Team member changed");
        }
      }

      for (const chat of snapshot.createdChats || []) {
        const current = await getConversation(chat.id);
        if (!current) throw new Error("Created chat no longer exists");
        if ((current.title || "") !== chat.title) {
          throw new Error("Created chat changed");
        }
        if (!valuesEqual(current.settings, chat.settings)) {
          throw new Error("Created chat changed");
        }
        const messages = (current.messages || []).map(normalizeCreatedMessage);
        if (!valuesEqual(messages, chat.messages)) {
          throw new Error("Created chat changed");
        }
      }

      if (
        snapshot.memories &&
        !valuesEqual(memories, snapshot.memories.expected)
      ) {
        throw new Error("Memories changed");
      }

      for (const chat of snapshot.chats) {
        if (chat.type === "pin_topic") {
          await setFolderPinned(chat.topicId, chat.previousPinned);
          continue;
        }

        if (chat.type === "pin_workspace") {
          await setWorkspacePinned(chat.workspaceId, chat.previousPinned);
          continue;
        }

        if (chat.type === "pin_agent") {
          setAgentPinned(chat.agentId, chat.previousPinned);
          continue;
        }

        if (chat.type === "rename") {
          await updateConversationMeta(chat.conversationId, {
            title: chat.previousTitle,
          });
          setLocalState?.((previous) =>
            previous?.id === chat.conversationId
              ? { ...previous, title: chat.previousTitle }
              : previous,
          );
          continue;
        }

        if (chat.type === "pin") {
          await setConversationPinned(chat.conversationId, chat.previousPinned);
          setLocalState?.((previous) =>
            previous?.id === chat.conversationId
              ? { ...previous, pinned: chat.previousPinned }
              : previous,
          );
          continue;
        }

        const folderId = chat.previousFolderId ?? null;
        await assignConversationToFolder(chat.conversationId, folderId);
        setLocalState?.((previous) =>
          previous?.id === chat.conversationId
            ? { ...previous, folderId }
            : previous,
        );
      }

      for (const entry of snapshot.conversationSettings || []) {
        const conversation = await getConversationMeta(entry.id);
        if (!conversation) throw new Error("Conversation not found");
        const settings = applyConversationSettingValues(
          conversation.settings,
          entry.previous,
        );
        await updateConversationMeta(entry.id, { settings });
        setLocalState?.((previous) =>
          previous?.id === entry.id
            ? { ...previous, settings }
            : previous,
        );
      }

      for (const entry of snapshot.mcpServers || []) {
        const conversation = await getConversationMeta(entry.id);
        if (!conversation) throw new Error("Conversation not found");
        const settings = { ...(conversation.settings || {}), mcp_servers: entry.previous };
        await updateConversationMeta(entry.id, { settings });
        setLocalState?.((previous) =>
          previous?.id === entry.id ? { ...previous, settings } : previous,
        );
      }

      for (const entry of snapshot.agentSessions || []) {
        const agent = getAgents().find((item) => item.id === entry.agentId);
        if (!agent) throw new Error("Agent not found");
        if (entry.createdSessionId) {
          await deleteOpencodeSession(agent, entry.createdSessionId).catch(
            () => {},
          );
        }
        if (entry.previousSessionId) {
          switchAgentSession(agent, entry.previousSessionId);
        }
      }

      for (const link of snapshot.workspaceLinks || []) {
        if (link.previous) {
          if (link.targetKind === "agent") {
            await attachWorkspaceAgent(link.workspaceId, link.targetId);
          } else {
            await attachWorkspaceChat(link.workspaceId, link.targetId);
          }
        } else if (link.targetKind === "agent") {
          await detachWorkspaceAgent(link.workspaceId, link.targetId);
        } else {
          await detachWorkspaceChat(link.workspaceId, link.targetId);
        }
      }

      for (const entry of snapshot.workspaceSettings || []) {
        await updateWorkspace(entry.workspaceId, {
          memoryGroupId: entry.previous,
        });
      }

      for (const entry of snapshot.topicSettings || []) {
        await setFolderMemoryGroup(entry.topicId, entry.previous);
      }

      // Undo the team in reverse, so an add followed by an update unwinds cleanly.
      for (const entry of [...(snapshot.team || [])].reverse()) {
        const { action, workspaceId, previous } = entry;
        if (action.op === "active") {
          await updateWorkspace(workspaceId, {
            teamEnabled: entry.previousEnabled,
          });
          continue;
        }
        if (action.op === "language") {
          await updateWorkspace(workspaceId, {
            teamLanguage: entry.previousLanguage,
          });
          continue;
        }
        if (action.op === "paradigm") {
          await updateWorkspace(workspaceId, {
            teamDiscussionParadigm: entry.previousParadigm,
          });
          continue;
        }
        if (action.op === "share") {
          await updateWorkspace(workspaceId, {
            teamShareOutput: entry.previousShareOutput,
          });
          continue;
        }
        if (action.op === "suggest") {
          await updateWorkspace(workspaceId, {
            teamSuggestReplies: entry.previousSuggestReplies,
          });
          continue;
        }
        if (action.op === "add") {
          const created = entry.createdId
            ? await getTeamParticipant(entry.createdId)
            : undefined;
          if (created) await removeTeamMember(created);
          continue;
        }
        if (action.op === "remove") {
          if (previous) await restoreTeamParticipant(previous);
          continue;
        }
        if (!previous) continue;
        await saveTeamParticipant({
          id: previous.id,
          workspaceId,
          name: previous.name,
          prompt: previous.prompt,
          sourcePath: null,
          enabled: previous.enabled,
        });
      }

      for (const chat of snapshot.createdChats || []) {
        await deleteConversation(chat.id);
      }

      const previousSettings = Object.fromEntries(
        Object.entries(snapshot.settings).map(([key, values]) => [
          key,
          values.previous,
        ]),
      );
      // Restore the groups before the settings that may point at them.
      if (snapshot.memoryGroups) {
        dispatch(
          importUserSettings({
            memory_groups: snapshot.memoryGroups.previous,
          }),
        );
      }
      if (snapshot.globalMcpServers) {
        dispatch(
          importUserSettings({
            mcp_servers: snapshot.globalMcpServers.previous,
          }),
        );
      }
      if (Object.keys(previousSettings).length > 0) {
        dispatch(importUserSettings(previousSettings));
      }
      if (snapshot.e2eeModels) {
        dispatch(
          importUserSettings({ e2ee_models: snapshot.e2eeModels.previous }),
        );
      }
      if (snapshot.memories) {
        dispatch(
          importUserSettings({ memories: snapshot.memories.previous }),
        );
      }
      const previousInterface = Object.fromEntries(
        Object.entries(snapshot.interfaceSettings || {}).map(([key, values]) => [
          key,
          values.previous,
        ]),
      );
      if (Object.keys(previousInterface).length > 0) {
        const { theme, ...synced } = previousInterface;
        if (Object.keys(synced).length > 0) {
          dispatch(importInterfaceSettings(synced));
        }
        if (theme !== undefined) dispatch(setBrandTheme(theme));
      }

      setApplied(false);
      setDecision("rejected");
      notifySuccess(t("meta_chat.changes_reverted"));
    } catch (revertError) {
      console.error("Failed to revert Meta chat changes", revertError);
      setError(t("meta_chat.revert_mismatch"));
      notifyError(t("meta_chat.revert_mismatch"));
    } finally {
      setReverting(false);
    }
  };

  if (!Array.isArray(actions) || actions.length === 0) return null;

  const iconFor = (action) => {
    if (action.type === "rename") return PencilLine;
    if (action.type === "move") return Folder;
    if (
      action.type === "pin" ||
      action.type === "pin_topic" ||
      action.type === "pin_workspace" ||
      action.type === "pin_agent"
    ) {
      return Pin;
    }
    if (action.type === "setting") return Settings;
    if (action.type === "conversation_setting") return SlidersHorizontal;
    if (action.type === "mcp_server") return Server;
    return Brain;
  };

  // The card chrome is shared with the Arcana chat (ApprovalCard), so this only
  // decides what belongs in it: one row per proposal plus the agent prompt.
  const prompts = actions
    .filter(
      (action) =>
        action.type === "agent_action" &&
        action.op === "prompt" &&
        typeof action.text === "string" &&
        action.text.length > 0,
    )
    .map((action, index) => (
      <div key={`agent-prompt:${index}`} className="mt-2 min-w-0">
        <div className="flex items-baseline justify-between gap-2 text-[11px] leading-snug">
          <p className="font-medium text-base-content">
            {t("meta_chat.agent_prompt_text_label")}
          </p>
          <p className="shrink-0 text-base-content/70">
            {t("meta_chat.agent_prompt_meta", {
              agent: action.agentId,
              chars: action.text.length,
            })}
          </p>
        </div>
        <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded border border-base-300 bg-base-200 p-2 font-mono text-xs text-base-content">
          {action.text}
        </pre>
        <p className="mt-1 text-[11px] leading-snug text-base-content/70">
          {t("meta_chat.agent_prompt_notice")}
        </p>
      </div>
    ));

  return (
    <ApprovalCard
      rows={actions.map((action, index) => ({
        key: `${action.type}:${
          action.conversationId ||
          action.topicId ||
          action.workspaceId ||
          action.agentId
        }:${index}`,
        icon: iconFor(action),
        text: summaryFor(action),
      }))}
      preview={prompts}
      error={error}
      applied={applied}
      reversible={reversible}
      applying={applying}
      reverting={reverting}
      onAccept={handleAccept}
      onRevert={handleRevert}
      acceptGuide="meta-action-accept"
    />
  );
}
