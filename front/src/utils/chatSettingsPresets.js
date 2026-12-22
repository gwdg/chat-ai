import {
  brandFixedModel,
  brandModelPolicy,
  isBrandExternalAllowed,
  isBrandLocked,
} from "../config/brandPolicy";
import { isFeatureEnabled } from "../config/deployment";
import {
  isAgentEnabled,
  isArcanasEnabled,
  isToolsEnabled,
} from "./modules";
import { isExternalModel } from "./modelExternality";
import { getDefaultSettings, getDefaultSystemPrompt } from "./conversationUtils";

const clone = (value) => JSON.parse(JSON.stringify(value ?? null));

const systemText = (message) => {
  if (!message || message.role !== "system") return "";
  const content = message.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((item) => (typeof item?.text === "string" ? item.text : ""))
      .join("");
  }
  return typeof content?.text === "string" ? content.text : "";
};

/** Everything a chat can restore from a standard or named preset. */
export function snapshotChatSettings(localState) {
  return {
    systemPrompt: systemText(localState?.messages?.[0]),
    settings: clone(localState?.settings ?? {}),
  };
}

export function applyChatSettingsSnapshot(localState, snapshot) {
  const validated = validateChatSettingsSnapshot(snapshot, localState?.settings);
  // A preset restores the complete saved settings object, including turning
  // tools off that the current chat had switched on.
  const settings = validated.settings;
  const messages = [...(localState?.messages ?? [])];
  const systemMessage = {
    role: "system",
    content: [{ type: "text", text: validated.systemPrompt }],
  };
  if (messages[0]?.role === "system") messages[0] = systemMessage;
  else messages.unshift(systemMessage);
  return { ...localState, settings, messages };
}

export function localStateFromChatSettingsSnapshot(snapshot) {
  return {
    id: "saved-chat-settings",
    messages: [
      {
        role: "system",
        content: [
          { type: "text", text: String(snapshot?.systemPrompt ?? "") },
        ],
      },
    ],
    settings: clone(snapshot?.settings ?? {}),
  };
}

export function findPresetByName(presets, name) {
  const key = String(name || "").trim().toLocaleLowerCase();
  if (!key) return null;
  return (
    (presets ?? []).find(
      (preset) => String(preset?.name || "").trim().toLocaleLowerCase() === key,
    ) ?? null
  );
}

/**
 * Decides whether a save updates the standard, updates one preset, or writes
 * a new/overwriting named preset. Typing the standard's name always targets
 * the standard, regardless of which entry was selected before.
 */
export function resolveChatSettingsSaveTarget({
  name,
  standardLabel,
  currentId,
  currentName,
  presets,
}) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return null;
  if (
    standardLabel &&
    trimmed.toLocaleLowerCase() === String(standardLabel).toLocaleLowerCase()
  ) {
    return { kind: "standard", id: null, name: standardLabel, overwrite: false };
  }
  const unchanged =
    currentId &&
    String(trimmed).toLocaleLowerCase() ===
      String(currentName || "").trim().toLocaleLowerCase();
  if (unchanged) {
    return { kind: "preset", id: currentId, name: trimmed, overwrite: false };
  }
  const existing = findPresetByName(presets, trimmed);
  if (existing) {
    return { kind: "preset", id: existing.id, name: trimmed, overwrite: true };
  }
  return { kind: "preset", id: null, name: trimmed, overwrite: false };
}

const LOCKED_CHAT_SETTING_KEYS = [
  "temperature",
  "top_p",
  "reasoning_effort",
  "memory_mode_override",
  "memory_group_override",
];

function modelAllowed(model) {
  if (!model?.id) return true;
  const policy = brandModelPolicy();
  if (policy.fixed) return policy.fixed === model.id;
  if (policy.allowed && !policy.allowed.includes(model.id)) return false;
  if (
    !isBrandExternalAllowed("external_models") &&
    isExternalModel(model)
  ) {
    return false;
  }
  return true;
}

/**
 * Ensures a saved chat snapshot cannot widen a brand's or deployment's
 * restrictions when it is applied. Disallowed values fall back to deployment
 * defaults or to the current chat's still-valid values.
 */
export function validateChatSettingsSnapshot(snapshot, fallbackSettings = {}) {
  const settings = clone(snapshot?.settings ?? {});
  const defaults = getDefaultSettings();
  let systemPrompt = String(snapshot?.systemPrompt ?? "");

  const fixedModel = brandFixedModel();
  if (fixedModel && settings.model?.id !== fixedModel) {
    settings.model =
      defaults.model?.id === fixedModel
        ? defaults.model
        : { id: fixedModel, name: fixedModel, input: [], output: [] };
  } else if (!modelAllowed(settings.model)) {
    settings.model = modelAllowed(fallbackSettings?.model)
      ? fallbackSettings.model
      : defaults.model;
  }

  if (isBrandLocked("chat_settings")) {
    for (const key of LOCKED_CHAT_SETTING_KEYS) {
      if (defaults[key] !== undefined) settings[key] = defaults[key];
    }
    systemPrompt = getDefaultSystemPrompt();
  }

  settings.tools = { ...(settings.tools ?? {}) };
  if (isBrandLocked("tools")) {
    settings.enable_tools = defaults.enable_tools;
    settings.tools = clone(defaults.tools ?? {});
  }
  if (!isBrandExternalAllowed("web_search")) {
    settings.enable_web_search = false;
    settings.tools.web_search = false;
    settings.tools.fetch_url = false;
  }
  if (!isBrandExternalAllowed("mcp") || !isFeatureEnabled("mcp_servers")) {
    settings.tools.mcp = false;
    settings.mcp_local_server_ids = [];
  }
  if (!isArcanasEnabled()) {
    settings.tools.arcana = false;
    settings.tools.arcana_tools = false;
    settings.arcana_shares = [];
  }
  if (!isAgentEnabled()) settings.agentic_mode = false;
  if (!isToolsEnabled() && !isAgentEnabled()) {
    settings.enable_tools = false;
    for (const key of Object.keys(settings.tools)) settings.tools[key] = false;
  }
  if (!isFeatureEnabled("memories")) {
    settings.memory_mode_override = "default";
  }
  return { settings, systemPrompt };
}
