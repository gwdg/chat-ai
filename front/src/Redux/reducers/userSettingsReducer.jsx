// userMemorySlice.js
import { createSelector, createSlice } from "@reduxjs/toolkit";

import {
  isBrandExternalAllowed,
  isBrandLocked,
} from "../../config/brandPolicy";
import { isFeedbackEnabled } from "../../utils/modules";
import {
  normalizeMcpHeaders,
  normalizeMcpToolPolicies,
  normalizeSiteRules,
} from "../../agent/mcp";
import {
  DEFAULT_EXPERIENCE_LEVEL,
  EXPERIENCE_AREAS,
  EXPERIENCE_LEVELS,
  EXPERIENCE_UI_PIECES,
  experienceDefaults,
  storedExperienceLevel,
} from "../../config/experience";

// Every key the store understands, with the built-in defaults. `getDefaultUserSettings()`
// layers the deployment's `userSettings` from front.json on top of this.
function baseInitialState() {
  return {
    memories: [],
    memory_groups: [],
    default_memory_group: "default",
    mcp_servers: [],
    timeout: 300000,
    memory_mode: 0,
    // null follows the level: on at Beginner, off from Intermediate. An
    // explicit choice is stored as a boolean and always wins.
    suggest_user_prompts: null,
    html_render_mode: "off",
    html_load_external: false,
    html_sanitization: "strict",
    set_title_once: true,
    render_typst: false,
    render_latex: false,
    render_graphviz: false,
    render_vega: false,
    render_chartjs: false,
    collapse_reasoning_while_streaming: true,
    document_conversion_mode: "choice",
    conversation_summaries: true,
    // null follows the level, like suggest_user_prompts.
    show_timestamps: null,
    // Show the confidential/public data switch at the top of a chat when the
    // deployment and brand offer it. `null` follows the deployment's
    // `userSettings.show_data_classification` (default true); a user's own switch
    // flip stores an explicit boolean and always wins.
    show_data_classification: null,
    experience: {
      level: DEFAULT_EXPERIENCE_LEVEL,
      manage: { arcanas: false, mcp_servers: false, agents: false },
      ui: Object.fromEntries(EXPERIENCE_UI_PIECES.map((piece) => [piece, true])),
    },
    // null = device default (Enter on desktop, Shift+Enter on mobile).
    send_with_enter: null,
    // Ask before each call of a user-added MCP server tool; "always" runs them directly and
    // "never" leaves them out of chat turns. The agent's own file tools are never affected.
    mcp_tool_policy: "ask",
    // End-to-end encryption: published model public keys, and model → key bindings.
    e2ee_keys: [],
    e2ee_models: {},
    // null = follow the deployment: the feedback module is on, so answers can be
    // rated and a changed conversation is sent for analysis. An explicit boolean
    // lets the user switch it off (or back on) without changing the deployment.
    feedback_enabled: null,
    // true (default) sends the chat for analysis whenever it changes; false
    // stops sending chat transcripts while ratings keep working.
    feedback_send_transcripts: true,
    // Encrypted copy on the user's SAIA filesystem. `enabled` is opt-in and the
    // Data tab explains the encryption before it is switched on; `auto` runs a
    // pass every five minutes while the vault is unlocked in this tab.
    sync: { enabled: false, auto: true },
    // Complete standard settings for new chats, captured from a conversation's
    // settings panel; named presets use the same shape.
    default_chat_settings: null,
    chat_settings_presets: [],
    skill_invocation_mode: "auto",
  };
}

const MEMORY_MODES = [0, 1, 2];
const RENDER_MODES = ["render", "code", "off"];
const SANITIZATION_MODES = ["strict", "relaxed"];
const DOCUMENT_CONVERSION_MODES = ["server", "browser", "choice"];
const MCP_TOOL_POLICIES = ["ask", "always", "never"];

function ensureChatSettingsPresetState(state) {
  if (!Array.isArray(state.chat_settings_presets)) {
    state.chat_settings_presets = [];
  }
}

function ensureMemoryState(state) {
  if (!Array.isArray(state.memories)) state.memories = [];
  if (!Array.isArray(state.memory_groups)) state.memory_groups = [];
  if (typeof state.default_memory_group !== "string") {
    state.default_memory_group = "default";
  }
}

function ensureE2eeState(state) {
  if (!Array.isArray(state.e2ee_keys)) state.e2ee_keys = [];
  if (
    !state.e2ee_models ||
    typeof state.e2ee_models !== "object" ||
    Array.isArray(state.e2ee_models)
  ) {
    state.e2ee_models = {};
  }
}

// Apply settings from an exported backup without trusting arbitrary fields.
function importUserSettingsState(state, incoming) {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return;
  ensureMemoryState(state);
  if (Array.isArray(incoming.memories)) {
    state.memories = incoming.memories
      .filter((memory) => memory && typeof memory === "object")
      .map((memory) => ({ ...memory }));
  }
  if (Array.isArray(incoming.memory_groups)) {
    state.memory_groups = incoming.memory_groups
      .filter(
        (group) =>
          group &&
          typeof group.id === "string" &&
          group.id !== "default" &&
          typeof group.name === "string" &&
          group.name.trim(),
      )
      .map((group) => ({ id: group.id, name: group.name.trim() }));
  }
  if (typeof incoming.default_memory_group === "string") {
    state.default_memory_group =
      incoming.default_memory_group === "default" ||
      state.memory_groups.some(
        (group) => group.id === incoming.default_memory_group,
      )
        ? incoming.default_memory_group
        : "default";
  }
  const validGroupIds = new Set([
    "default",
    ...state.memory_groups.map((group) => group.id),
  ]);
  state.memories = state.memories.map((memory) => {
    const groupId = memory.groupId ?? "default";
    return {
      ...memory,
      groupId: validGroupIds.has(groupId) ? groupId : "default",
    };
  });
  if (Array.isArray(incoming.mcp_servers)) {
    // Only browser-connected servers remain; a legacy gateway entry has no URL and is dropped.
    state.mcp_servers = incoming.mcp_servers
      .filter(
        (server) =>
          server &&
          typeof server.id === "string" &&
          typeof server.url === "string" &&
          server.url.trim(),
      )
      .map((server) => ({
        id: server.id,
        name: typeof server.name === "string" ? server.name : undefined,
        url: server.url.trim(),
        ...(normalizeMcpHeaders(server.headers)
          ? { headers: normalizeMcpHeaders(server.headers) }
          : {}),
        ...(server.authMode === "oauth" ? { authMode: "oauth" } : {}),
        ...(server.disabled === true ? { disabled: true } : {}),
        ...(server.trusted === true ? { trusted: true } : {}),
        ...(normalizeMcpToolPolicies(server.toolPolicies)
          ? { toolPolicies: normalizeMcpToolPolicies(server.toolPolicies) }
          : {}),
        ...(normalizeMcpToolPolicies(server.existingToolPolicies)
          ? { existingToolPolicies: normalizeMcpToolPolicies(server.existingToolPolicies) }
          : {}),
        ...(normalizeMcpToolPolicies(server.selfCreatedToolPolicies)
          ? { selfCreatedToolPolicies: normalizeMcpToolPolicies(server.selfCreatedToolPolicies) }
          : {}),
        ...(normalizeSiteRules(server.blockedSites).length
          ? { blockedSites: normalizeSiteRules(server.blockedSites) }
          : {}),
        ...(normalizeSiteRules(server.alwaysAskSites).length
          ? { alwaysAskSites: normalizeSiteRules(server.alwaysAskSites) }
          : {}),
      }));
  }
  const timeout = Number(incoming.timeout);
  if (Number.isFinite(timeout)) {
    state.timeout = Math.min(Math.max(timeout, 5000), 900000);
  }
  // E2EE keys are public material only; anything else in the entry is dropped.
  if (Array.isArray(incoming.e2ee_keys)) {
    ensureE2eeState(state);
    state.e2ee_keys = incoming.e2ee_keys
      .filter(
        (key) =>
          key &&
          typeof key === "object" &&
          typeof key.id === "string" &&
          key.id &&
          typeof key.publicKey === "string" &&
          key.publicKey.trim(),
      )
      .map((key) => ({
        id: key.id,
        name: typeof key.name === "string" ? key.name : "",
        publicKey: key.publicKey.trim(),
        ...(typeof key.source === "string" ? { source: key.source } : {}),
        ...(typeof key.url === "string" ? { url: key.url } : {}),
        ...(typeof key.addedAt === "string" ? { addedAt: key.addedAt } : {}),
        ...(typeof key.testedAt === "string" ? { testedAt: key.testedAt } : {}),
        ...(Array.isArray(key.testedModels)
          ? {
              testedModels: key.testedModels.filter(
                (modelId) => typeof modelId === "string" && modelId,
              ),
            }
          : {}),
      }));
  }
  if (
    incoming.e2ee_models &&
    typeof incoming.e2ee_models === "object" &&
    !Array.isArray(incoming.e2ee_models)
  ) {
    ensureE2eeState(state);
    const keyIds = new Set(state.e2ee_keys.map((key) => key.id));
    state.e2ee_models = Object.fromEntries(
      Object.entries(incoming.e2ee_models).filter(
        ([modelId, keyId]) =>
          modelId &&
          typeof keyId === "string" &&
          keyIds.has(keyId),
      ),
    );
  }
  const memoryMode = Number(incoming.memory_mode);
  if (MEMORY_MODES.includes(memoryMode)) state.memory_mode = memoryMode;
  if (RENDER_MODES.includes(incoming.html_render_mode)) {
    state.html_render_mode = incoming.html_render_mode;
  }
  if (SANITIZATION_MODES.includes(incoming.html_sanitization)) {
    state.html_sanitization = incoming.html_sanitization;
  }
  if (DOCUMENT_CONVERSION_MODES.includes(incoming.document_conversion_mode)) {
    state.document_conversion_mode = incoming.document_conversion_mode;
  } else if (typeof incoming.browser_document_conversion === "boolean") {
    state.document_conversion_mode = incoming.browser_document_conversion ? "choice" : "server";
  }
  if (
    incoming.experience &&
    typeof incoming.experience === "object" &&
    !Array.isArray(incoming.experience)
  ) {
    const level = EXPERIENCE_LEVELS.includes(incoming.experience.level)
      ? incoming.experience.level
      : DEFAULT_EXPERIENCE_LEVEL;
    const manage =
      incoming.experience.manage &&
      typeof incoming.experience.manage === "object" &&
      !Array.isArray(incoming.experience.manage)
        ? incoming.experience.manage
        : {};
    const ui =
      incoming.experience.ui &&
      typeof incoming.experience.ui === "object" &&
      !Array.isArray(incoming.experience.ui)
        ? incoming.experience.ui
        : {};
    state.experience = {
      level,
      manage: {
        arcanas: manage.arcanas === true && level === "advanced",
        mcp_servers: manage.mcp_servers === true && level === "advanced",
        agents: manage.agents === true && level === "advanced",
      },
      ui: Object.fromEntries(
        EXPERIENCE_UI_PIECES.map((piece) => [piece, ui[piece] !== false]),
      ),
    };
  } else if (typeof incoming.advanced_mode === "boolean") {
    const level = incoming.advanced_mode ? "advanced" : DEFAULT_EXPERIENCE_LEVEL;
    state.experience = {
      level,
      manage: {
        arcanas: level === "advanced",
        mcp_servers: level === "advanced",
        agents: level === "advanced",
      },
      ui: Object.fromEntries(EXPERIENCE_UI_PIECES.map((piece) => [piece, true])),
    };
  }
  for (const key of [
    "suggest_user_prompts",
    "html_load_external",
    "set_title_once",
    "render_typst",
    "render_latex",
    "render_graphviz",
    "render_vega",
    "render_chartjs",
    "collapse_reasoning_while_streaming",
    "conversation_summaries",
    "show_timestamps",
  ]) {
    if (typeof incoming[key] === "boolean") state[key] = incoming[key];
  }
  // The old boolean is accepted from an import only to derive the level above.
  delete state.advanced_mode;
  // Also meaningful as null ("follow the deployment"), so it is accepted too.
  if (
    typeof incoming.show_data_classification === "boolean" ||
    incoming.show_data_classification === null
  ) {
    state.show_data_classification = incoming.show_data_classification;
  }
  if (typeof incoming.send_with_enter === "boolean" || incoming.send_with_enter === null) {
    state.send_with_enter = incoming.send_with_enter;
  }
  // null is meaningful here ("follow the deployment"), so it is accepted too.
  if (typeof incoming.feedback_enabled === "boolean" || incoming.feedback_enabled === null) {
    state.feedback_enabled = incoming.feedback_enabled;
  }
  if (typeof incoming.feedback_send_transcripts === "boolean") {
    state.feedback_send_transcripts = incoming.feedback_send_transcripts;
  }
  if (MCP_TOOL_POLICIES.includes(incoming.mcp_tool_policy)) {
    state.mcp_tool_policy = incoming.mcp_tool_policy;
  }
  if (["auto", "ask"].includes(incoming.skill_invocation_mode)) {
    state.skill_invocation_mode = incoming.skill_invocation_mode;
  }
  if (incoming.model !== undefined) state.model = incoming.model;
  if (
    incoming.default_chat_settings &&
    typeof incoming.default_chat_settings === "object" &&
    !Array.isArray(incoming.default_chat_settings)
  ) {
    state.default_chat_settings = {
      systemPrompt: String(incoming.default_chat_settings.systemPrompt ?? ""),
      settings:
        incoming.default_chat_settings.settings &&
        typeof incoming.default_chat_settings.settings === "object"
          ? { ...incoming.default_chat_settings.settings }
          : {},
      updatedAt: Number(incoming.default_chat_settings.updatedAt) || Date.now(),
    };
  }
  if (Array.isArray(incoming.chat_settings_presets)) {
    state.chat_settings_presets = incoming.chat_settings_presets
      .filter(
        (preset) =>
          preset &&
          typeof preset.id === "string" &&
          preset.id &&
          typeof preset.name === "string" &&
          preset.name.trim(),
      )
      .map((preset) => ({
        id: preset.id,
        name: preset.name.trim(),
        systemPrompt: String(preset.systemPrompt ?? ""),
        settings:
          preset.settings && typeof preset.settings === "object"
            ? { ...preset.settings }
            : {},
        updatedAt: Number(preset.updatedAt) || Date.now(),
      }));
  }
  if (incoming.sync && typeof incoming.sync === "object" && !Array.isArray(incoming.sync)) {
    state.sync = {
      enabled: incoming.sync.enabled === true,
      auto: incoming.sync.auto !== false,
    };
  }
  if (typeof incoming.sync_enabled === "boolean") {
    state.sync = { enabled: incoming.sync_enabled, auto: state.sync?.auto !== false };
  }
  if (typeof incoming.sync_auto === "boolean") {
    state.sync = { enabled: state.sync?.enabled === true, auto: incoming.sync_auto };
  }
}

// Deployment defaults from front.json (`userSettings` → VITE_USER_SETTINGS). The value is
// JSON because it is a whole settings object. An unparseable or non-object value is
// ignored, so a broken config never prevents the app from starting.
function readConfiguredUserSettings() {
  const raw = import.meta.env?.VITE_USER_SETTINGS;
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : null;
  } catch {
    return null;
  }
}

// The defaults for a profile with no persisted settings yet, and after a reset.
// Imported user settings still overwrite these on rehydrate, so a deployed default
// only applies to fresh profiles (or an explicit reset). Validation is shared with
// the backup import: unknown or malformed fields are ignored.
export function getDefaultUserSettings() {
  const state = baseInitialState();
  const configured = readConfiguredUserSettings();
  if (configured) importUserSettingsState(state, configured);
  // The switch keeps following the deployment instead of taking the value as a
  // user choice: the selector below reads `userSettings.show_data_classification`
  // itself, so changing the deployment still reaches an existing profile while an
  // explicit flip of the switch does not.
  state.show_data_classification = null;
  return state;
}

const initialState = getDefaultUserSettings();

const userSettingsSlice = createSlice({
  name: "user_settings",
  initialState,
  reducers: {
    // Add new memory
    addMemory: (state, action) => {
      ensureMemoryState(state);
      const { text, groupId } = action.payload;
      const group =
        typeof groupId === "string" &&
        (groupId === "default" ||
          state.memory_groups.some((item) => item.id === groupId))
          ? groupId
          : "default";
      const newMemory = {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `mem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        text: text.trim(),
        createdAt: new Date().toISOString(),
        groupId: group,
      };

      state.memories.push(newMemory);
    },

    // Edit existing memory
    editMemory: (state, action) => {
      const { index, text, groupId } = action.payload;

      if (typeof groupId === "string") {
        const groupMemories = state.memories.filter(
          (memory) => (memory.groupId ?? "default") === groupId,
        );
        if (index >= 0 && index < groupMemories.length) {
          groupMemories[index].text = text.trim();
        }
        return;
      }

      if (index >= 0 && index < state.memories.length) {
        state.memories[index].text = text.trim();
      }
    },

    // Delete single memory
    deleteMemory: (state, action) => {
      const { index } = action.payload;

      if (index >= 0 && index < state.memories.length) {
        state.memories.splice(index, 1);
      }
    },

    // Delete all memories
    deleteAllMemories: (state) => {
      state.memories = [];
    },

    addMemoryGroup: (state, action) => {
      ensureMemoryState(state);
      const { id, name } = action.payload || {};
      const trimmed = typeof name === "string" ? name.trim() : "";
      if (!id || id === "default" || !trimmed) return;
      if (state.memory_groups.some((group) => group.id === id)) return;
      if (
        state.memory_groups.some(
          (group) => group.name.toLowerCase() === trimmed.toLowerCase(),
        )
      ) {
        return;
      }
      state.memory_groups.push({ id, name: trimmed });
    },

    renameMemoryGroup: (state, action) => {
      ensureMemoryState(state);
      const { id, name } = action.payload || {};
      const trimmed = typeof name === "string" ? name.trim() : "";
      if (!id || !trimmed) return;
      const group = state.memory_groups.find((item) => item.id === id);
      if (!group) return;
      if (
        state.memory_groups.some(
          (item) =>
            item.id !== id &&
            item.name.toLowerCase() === trimmed.toLowerCase(),
        )
      ) {
        return;
      }
      group.name = trimmed;
    },

    deleteMemoryGroup: (state, action) => {
      ensureMemoryState(state);
      const { id } = action.payload || {};
      if (!id || id === "default") return;
      state.memory_groups = state.memory_groups.filter(
        (group) => group.id !== id,
      );
      state.memories = state.memories.map((memory) =>
        (memory.groupId ?? "default") === id
          ? { ...memory, groupId: "default" }
          : memory,
      );
      if (state.default_memory_group === id) {
        state.default_memory_group = "default";
      }
    },

    setDefaultMemoryGroup: (state, action) => {
      ensureMemoryState(state);
      const id = action.payload;
      if (
        id === "default" ||
        state.memory_groups.some((group) => group.id === id)
      ) {
        state.default_memory_group = id;
      }
    },

    setMemoryGroup: (state, action) => {
      ensureMemoryState(state);
      const { index, groupId } = action.payload || {};
      if (index < 0 || index >= state.memories.length) return;
      state.memories[index].groupId =
        typeof groupId === "string" &&
        (groupId === "default" ||
          state.memory_groups.some((group) => group.id === groupId))
          ? groupId
          : "default";
    },

    // Set default model
    setDefaultModel: (state, action) => {
      state.model = action.payload;
      if (state.default_chat_settings) {
        state.default_chat_settings.settings = {
          ...(state.default_chat_settings.settings ?? {}),
          model: action.payload,
        };
      }
    },

    setDefaultChatSettings: (state, action) => {
      const snapshot = action.payload ?? {};
      state.default_chat_settings = {
        systemPrompt: String(snapshot.systemPrompt ?? ""),
        settings: { ...(snapshot.settings ?? {}) },
        updatedAt: Date.now(),
      };
      if (snapshot.settings?.model) state.model = snapshot.settings.model;
    },

    saveChatSettingsPreset: (state, action) => {
      ensureChatSettingsPresetState(state);
      const snapshot = action.payload ?? {};
      const name = String(snapshot.name ?? "").trim();
      if (!name) return;
      const existing = state.chat_settings_presets.find(
        (preset) => preset.id === snapshot.id,
      );
      if (existing) {
        existing.name = name;
        existing.systemPrompt = String(snapshot.systemPrompt ?? "");
        existing.settings = { ...(snapshot.settings ?? {}) };
        existing.updatedAt = Date.now();
      } else {
        state.chat_settings_presets.push({
          id:
            (typeof snapshot.id === "string" && snapshot.id) ||
            (typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `preset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
          name,
          systemPrompt: String(snapshot.systemPrompt ?? ""),
          settings: { ...(snapshot.settings ?? {}) },
          updatedAt: Date.now(),
        });
      }
    },

    deleteChatSettingsPreset: (state, action) => {
      ensureChatSettingsPresetState(state);
      state.chat_settings_presets = state.chat_settings_presets.filter(
        (preset) => preset.id !== action.payload,
      );
    },

    clearDefaultChatSettings: (state) => {
      state.default_chat_settings = null;
    },

    setMemoryMode: (state, action) => {
      const memoryMode = Number(action.payload);
      if ([0, 1, 2].includes(memoryMode)) {
        state.memory_mode = memoryMode;
      }
    },

    setSuggestUserPrompts: (state, action) => {
      state.suggest_user_prompts = Boolean(action.payload);
    },

    setHtmlRenderMode: (state, action) => {
      const mode = action.payload;
      if (["render", "code", "off"].includes(mode)) {
        state.html_render_mode = mode;
      }
    },

    setHtmlLoadExternal: (state, action) => {
      state.html_load_external = Boolean(action.payload);
    },

    setHtmlSanitization: (state, action) => {
      const mode = action.payload;
      if (["strict", "relaxed"].includes(mode)) {
        state.html_sanitization = mode;
      }
    },

    setSetTitleOnce: (state, action) => {
      state.set_title_once = Boolean(action.payload);
    },

    setRenderTypst: (state, action) => {
      state.render_typst = Boolean(action.payload);
    },

    setRenderLatex: (state, action) => {
      state.render_latex = Boolean(action.payload);
    },

    setRenderGraphviz: (state, action) => {
      state.render_graphviz = Boolean(action.payload);
    },

    setRenderVega: (state, action) => {
      state.render_vega = Boolean(action.payload);
    },

    setRenderChartjs: (state, action) => {
      state.render_chartjs = Boolean(action.payload);
    },

    setCollapseReasoningWhileStreaming: (state, action) => {
      state.collapse_reasoning_while_streaming = Boolean(action.payload);
    },

    setDocumentConversionMode: (state, action) => {
      const mode = action.payload;
      if (["server", "browser", "choice"].includes(mode)) {
        state.document_conversion_mode = mode;
      }
    },

    setConversationSummaries: (state, action) => {
      state.conversation_summaries = Boolean(action.payload);
    },

    setShowTimestamps: (state, action) => {
      state.show_timestamps = Boolean(action.payload);
    },

    setShowDataClassification: (state, action) => {
      state.show_data_classification = Boolean(action.payload);
    },

    setExperienceLevel: (state, action) => {
      const level = EXPERIENCE_LEVELS.includes(action.payload)
        ? action.payload
        : DEFAULT_EXPERIENCE_LEVEL;
      state.experience = state.experience ?? {};
      state.experience.level = level;
      state.experience.manage = state.experience.manage ?? {};
      // Advanced seeds the edit switches on; the user can still turn individual
      // areas off. Lower levels start read-only.
      for (const area of EXPERIENCE_AREAS) {
        state.experience.manage[area] = level === "advanced";
      }
    },

    setExperienceManage: (state, action) => {
      const area = action.payload?.area;
      if (!EXPERIENCE_AREAS.includes(area)) return;
      // Editing advanced areas is an Advanced capability; a lower level must not
      // leave an editable surface behind a read-only preset.
      if (state.experience?.level !== "advanced") return;
      state.experience.manage = state.experience.manage ?? {};
      state.experience.manage[area] = Boolean(action.payload?.enabled);
    },

    setExperienceUi: (state, action) => {
      const piece = action.payload?.piece;
      if (!EXPERIENCE_UI_PIECES.includes(piece)) return;
      if (state.experience?.level !== "advanced") return;
      state.experience.ui = state.experience.ui ?? {};
      state.experience.ui[piece] = action.payload?.visible !== false;
    },

    resetExperienceUi: (state) => {
      if (state.experience?.level !== "advanced") return;
      state.experience.ui = Object.fromEntries(
        EXPERIENCE_UI_PIECES.map((piece) => [piece, true]),
      );
    },

    setSendWithEnter: (state, action) => {
      state.send_with_enter = Boolean(action.payload);
    },

    setFeedbackEnabled: (state, action) => {
      state.feedback_enabled = Boolean(action.payload);
    },

    setFeedbackSendTranscripts: (state, action) => {
      state.feedback_send_transcripts = Boolean(action.payload);
    },

    setSkillInvocationMode: (state, action) => {
      if (["auto", "ask"].includes(action.payload)) {
        state.skill_invocation_mode = action.payload;
      }
    },

    setMcpToolPolicy: (state, action) => {
      const policy = action.payload;
      if (MCP_TOOL_POLICIES.includes(policy)) state.mcp_tool_policy = policy;
    },

    setSyncEnabled: (state, action) => {
      state.sync = {
        enabled: Boolean(action.payload),
        auto: state.sync?.auto !== false,
      };
    },

    setSyncAuto: (state, action) => {
      state.sync = {
        enabled: state.sync?.enabled === true,
        auto: Boolean(action.payload),
      };
    },

    addE2eeKey: (state, action) => {
      ensureE2eeState(state);
      const key = action.payload;
      if (!key?.id || typeof key.publicKey !== "string" || !key.publicKey.trim()) {
        return;
      }
      const entry = {
        id: key.id,
        name: typeof key.name === "string" ? key.name : "",
        publicKey: key.publicKey.trim(),
        ...(typeof key.source === "string" ? { source: key.source } : {}),
        ...(typeof key.url === "string" ? { url: key.url } : {}),
        addedAt: key.addedAt || new Date().toISOString(),
        // The last sealed test, per model, so the key list can show whether the
        // key still works instead of only whether it parses. Absent means it was
        // never tested; an empty list means the last test failed everywhere.
        ...(typeof key.testedAt === "string" ? { testedAt: key.testedAt } : {}),
        ...(Array.isArray(key.testedModels)
          ? {
              testedModels: key.testedModels.filter(
                (modelId) => typeof modelId === "string" && modelId,
              ),
            }
          : {}),
      };
      const index = state.e2ee_keys.findIndex((item) => item.id === key.id);
      if (index >= 0) state.e2ee_keys[index] = { ...state.e2ee_keys[index], ...entry };
      else state.e2ee_keys.push(entry);
    },

    updateE2eeKey: (state, action) => {
      ensureE2eeState(state);
      const { id, patch } = action.payload || {};
      if (!id || !patch) return;
      const index = state.e2ee_keys.findIndex((item) => item.id === id);
      if (index < 0) return;
      const next = { ...state.e2ee_keys[index], ...patch, id };
      if (typeof next.publicKey === "string") next.publicKey = next.publicKey.trim();
      state.e2ee_keys[index] = next;
    },

    removeE2eeKey: (state, action) => {
      ensureE2eeState(state);
      const id = action.payload;
      if (!id) return;
      state.e2ee_keys = state.e2ee_keys.filter((key) => key.id !== id);
      // An assignment without its key would fail closed on every send, so it goes too.
      state.e2ee_models = Object.fromEntries(
        Object.entries(state.e2ee_models).filter(([, keyId]) => keyId !== id),
      );
    },

    // Removes every key and every binding in one step. A binding without its
    // key fails closed, so the two always move together.
    clearE2eeKeys: (state) => {
      ensureE2eeState(state);
      state.e2ee_keys = [];
      state.e2ee_models = {};
    },

    setE2eeModelKey: (state, action) => {
      ensureE2eeState(state);
      const { modelId, keyId } = action.payload || {};
      if (!modelId) return;
      if (!keyId) {
        delete state.e2ee_models[modelId];
        return;
      }
      if (!state.e2ee_keys.some((key) => key.id === keyId)) return;
      state.e2ee_models[modelId] = keyId;
    },

    addMcpServer: (state, action) => {
      if (!Array.isArray(state.mcp_servers)) state.mcp_servers = [];
      const server = action.payload;
      if (!server?.id || typeof server.url !== "string" || !server.url.trim()) return;
      if (state.mcp_servers.some((item) => item.id === server.id)) return;
      state.mcp_servers.push(server);
    },
    updateMcpServer: (state, action) => {
      if (!Array.isArray(state.mcp_servers)) state.mcp_servers = [];
      const { id, patch } = action.payload || {};
      const index = state.mcp_servers.findIndex((item) => item.id === id);
      if (index >= 0 && patch) state.mcp_servers[index] = {
        ...state.mcp_servers[index],
        ...patch,
        id,
      };
    },
    removeMcpServer: (state, action) => {
      if (!Array.isArray(state.mcp_servers)) state.mcp_servers = [];
      state.mcp_servers = state.mcp_servers.filter(
        (item) => item.id !== action.payload,
      );
    },

    importUserSettings: (state, action) => {
      importUserSettingsState(state, action.payload);
    },

    // Timeout
    setTimeoutTime: (state, action) => {
      // Validate timeout range (5 seconds to 15 minutes)
      const timeout = Math.min(Math.max(action.payload, 5000), 900000);
      state.timeout = timeout;
    },
    resetTimeoutTime: (state) => {
      state.timeout = 300000; // Reset to default 5 minutes
    },
    setTimeoutInSeconds: (state, action) => {
      // Helper to set timeout in seconds instead of milliseconds
      const timeoutInMs = Math.min(
        Math.max(action.payload * 1000, 5000),
        900000
      );
      state.timeout = timeoutInMs;
    },
  },
});

export const {
  addMemory, editMemory, deleteMemory, deleteAllMemories,
  addMemoryGroup, renameMemoryGroup, deleteMemoryGroup,
  setDefaultMemoryGroup, setMemoryGroup,
  addMcpServer, updateMcpServer, removeMcpServer,
  addE2eeKey, updateE2eeKey, removeE2eeKey, clearE2eeKeys, setE2eeModelKey,
  setTimeoutTime, resetTimeoutTime, setTimeoutInSeconds,
  setDefaultModel, setDefaultChatSettings, saveChatSettingsPreset, deleteChatSettingsPreset, clearDefaultChatSettings, setMemoryMode, setSuggestUserPrompts, setHtmlRenderMode,
  setHtmlLoadExternal, setHtmlSanitization, setSetTitleOnce, setRenderTypst,
  setRenderLatex, setRenderGraphviz, setRenderVega, setRenderChartjs,
  setCollapseReasoningWhileStreaming, setDocumentConversionMode,
  setConversationSummaries, setShowTimestamps, setShowDataClassification,
  setExperienceLevel, setExperienceManage, setExperienceUi, resetExperienceUi,
  setSendWithEnter, setMcpToolPolicy, setSkillInvocationMode, importUserSettings,
  setFeedbackEnabled,
  setFeedbackSendTranscripts,
  setSyncEnabled, setSyncAuto
} = userSettingsSlice.actions;

// Selectors
export const selectAllMemories = (state) => state.user_settings.memories;
// `.filter()` allocates, so memoize: react-redux compares the result by
// reference and otherwise warns about a selector that "returned a different
// result when called with the same parameters". The input is the stored array
// itself, so the empty fallback has to be a stable constant as well.
const NO_MCP_SERVERS = [];
const selectStoredMcpServers = (state) =>
  state.user_settings.mcp_servers ?? NO_MCP_SERVERS;
export const selectGlobalMcpServers = createSelector(
  [selectStoredMcpServers],
  (servers) =>
    servers.filter(
      (server) => server && typeof server.url === "string" && server.url.trim(),
    ),
);
export const selectMemoryGroups = (state) =>
  state.user_settings.memory_groups ?? [];
export const selectDefaultMemoryGroup = (state) =>
  state.user_settings.default_memory_group ?? "default";
export const selectTimeout = (state) => state.user_settings.timeout;
export const selectDefaultModel = (state) => state.user_settings.model;
export const selectSkillInvocationMode = (state) =>
  state.user_settings.skill_invocation_mode === "ask" ? "ask" : "auto";
export const selectMemoryMode = (state) => {
  const memoryMode = state.user_settings.memory_mode;
  return [0, 1, 2].includes(memoryMode) ? memoryMode : 0;
};
// Two switches follow the level until the user touches them: Beginner starts
// with follow-up suggestions and message timestamps on, Intermediate and
// Advanced with both off. An explicit boolean from the Chat tab wins.
const levelDefaults = (state) =>
  experienceDefaults(storedExperienceLevel(state.user_settings));
export const selectSuggestUserPrompts = (state) => {
  const stored = state.user_settings.suggest_user_prompts;
  return typeof stored === "boolean"
    ? stored
    : levelDefaults(state).followUpSuggestions;
};
// A brand may take the three HTML rendering controls away (GAIA does). Their
// effective value is then the deployment default from front.json — `initialState`
// is exactly that — never the stored preference. The stored value stays, so a
// profile keeps its own choice if the brand stops locking the control.
const htmlRenderingLocked = () => isBrandLocked("html_rendering");

export const selectHtmlRenderMode = (state) => {
  if (htmlRenderingLocked()) return initialState.html_render_mode;
  const mode = state.user_settings.html_render_mode;
  return ["render", "code", "off"].includes(mode) ? mode : "off";
};
export const selectHtmlLoadExternal = (state) =>
  // A brand may forbid external references (config/brandPolicy.js). The stored
  // preference stays, so switching brands does not destroy it, but rendering
  // never loads a third-party resource while the brand forbids it.
  isBrandExternalAllowed("external_references")
    ? htmlRenderingLocked()
      ? (initialState.html_load_external ?? false)
      : (state.user_settings.html_load_external ?? false)
    : false;
export const selectHtmlSanitization = (state) => {
  if (htmlRenderingLocked()) return initialState.html_sanitization;
  const mode = state.user_settings.html_sanitization;
  return ["strict", "relaxed"].includes(mode) ? mode : "strict";
};
export const selectSetTitleOnce = (state) =>
  state.user_settings.set_title_once ?? true;
export const selectRenderTypst = (state) =>
  state.user_settings.render_typst ?? false;
export const selectRenderLatex = (state) =>
  state.user_settings.render_latex ?? false;
export const selectRenderGraphviz = (state) =>
  state.user_settings.render_graphviz ?? false;
export const selectRenderVega = (state) =>
  state.user_settings.render_vega ?? false;
export const selectRenderChartjs = (state) =>
  state.user_settings.render_chartjs ?? false;
export const selectCollapseReasoningWhileStreaming = (state) =>
  state.user_settings.collapse_reasoning_while_streaming ?? true;
export const selectDocumentConversionMode = (state) => {
  const mode = state.user_settings.document_conversion_mode;
  return ["server", "browser", "choice"].includes(mode) ? mode : "choice";
};
export const selectConversationSummaries = (state) =>
  state.user_settings.conversation_summaries ?? true;
export const selectShowTimestamps = (state) => {
  const stored = state.user_settings.show_timestamps;
  return typeof stored === "boolean"
    ? stored
    : levelDefaults(state).messageTimestamps;
};
// `null` (or a profile stored before the switch existed) follows the deployment,
// so hiding the switch in front.json reaches existing profiles too; an explicit
// true/false from the Privacy tab always wins.
export const resolveShowDataClassification = (stored) => {
  if (typeof stored === "boolean") return stored;
  const deploymentValue = readConfiguredUserSettings()?.show_data_classification;
  return typeof deploymentValue === "boolean" ? deploymentValue : true;
};
export const selectShowDataClassification = (state) =>
  resolveShowDataClassification(state.user_settings.show_data_classification);
const DEFAULT_EXPERIENCE_STATE = {
  level: DEFAULT_EXPERIENCE_LEVEL,
  manage: { arcanas: false, mcp_servers: false, agents: false },
};
export const selectExperience = (state) =>
  state.user_settings?.experience ?? DEFAULT_EXPERIENCE_STATE;
// null means "use the device default", resolved in the prompt component.
export const selectSendWithEnter = (state) =>
  state.user_settings.send_with_enter ?? null;
// Feedback on answers and conversation analysis: an explicit choice wins, and the
// unset default follows the deployment's feedback module.
export const selectFeedbackEnabled = (state) => {
  const value = state.user_settings.feedback_enabled;
  return typeof value === "boolean" ? value : isFeedbackEnabled();
};
// Whether a changed chat is sent for analysis. Sent as a delta: only the turns
// added since the last submission, which the receiver appends.
export const selectFeedbackSendTranscripts = (state) =>
  state.user_settings.feedback_send_transcripts !== false;
// Whether chat turns may call tools of the user's MCP servers: "ask" (default), "always", "never".
export const selectMcpToolPolicy = (state) => {
  const policy = state.user_settings.mcp_tool_policy;
  return MCP_TOOL_POLICIES.includes(policy) ? policy : "ask";
};
export const selectUserSettings = (state) => state.user_settings;
export const selectE2eeKeys = (state) => state.user_settings?.e2ee_keys ?? [];
export const selectE2eeModels = (state) => state.user_settings?.e2ee_models ?? {};
export default userSettingsSlice.reducer;
