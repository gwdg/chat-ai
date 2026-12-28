const NESTED_SETTINGS = ["tools", "audio", "arcana"];

const clean = (value) => value && typeof value === "object" && !Array.isArray(value);

/** Merge settings without losing a nested tool/audio/arcana map from either side. */
export const mergeConversationSettings = (base = {}, override = {}) => {
  const next = { ...(clean(base) ? base : {}), ...(clean(override) ? override : {}) };
  for (const key of NESTED_SETTINGS) {
    if (clean(base?.[key]) || clean(override?.[key])) {
      next[key] = {
        ...(clean(base?.[key]) ? base[key] : {}),
        ...(clean(override?.[key]) ? override[key] : {}),
      };
    }
  }
  return next;
};

/**
 * The inherited settings and system prompt of a workspace/topic pair. A
 * workspace wins over a topic when both are present.
 */
export const containerDefaults = ({ workspace = null, folder = null } = {}) => {
  let settings = {};
  if (folder?.settings) settings = mergeConversationSettings(settings, folder.settings);
  if (workspace?.settings) {
    settings = mergeConversationSettings(settings, workspace.settings);
  }
  const group =
    (typeof workspace?.memoryGroupId === "string" && workspace.memoryGroupId) ||
    (typeof folder?.memoryGroupId === "string" && folder.memoryGroupId) ||
    "";
  if (
    group &&
    group !== "default" &&
    (!settings.memory_group_override ||
      settings.memory_group_override === "default")
  ) {
    settings = { ...settings, memory_group_override: group };
  }
  const systemPrompt =
    typeof workspace?.systemPrompt === "string" && workspace.systemPrompt.trim()
      ? workspace.systemPrompt
      : typeof folder?.systemPrompt === "string" && folder.systemPrompt.trim()
        ? folder.systemPrompt
        : null;
  return { settings, systemPrompt };
};

/** Apply a container's saved chat settings over a fresh chat's defaults. */
export const applyContainerSettings = (baseSettings, containers = {}) => {
  const { settings } = containerDefaults(containers);
  if (!Object.keys(settings).length) return baseSettings;
  return mergeConversationSettings(baseSettings, settings);
};

/** Replace the system prompt message with explicit text; other messages stay as they are. */
export const applySystemPromptText = (messages, text) => {
  if (typeof text !== "string" || !Array.isArray(messages) || !messages[0]) {
    return messages;
  }
  const next = [...messages];
  const first = next[0];
  const content = Array.isArray(first.content) ? [...first.content] : [];
  const existing =
    content[0] && typeof content[0] === "object" ? content[0] : { type: "text" };
  content[0] = { ...existing, type: "text", text };
  next[0] = { ...first, content };
  return next;
};

/** Replace the system prompt message with the container's saved one, if any. */
export const applyContainerSystemPrompt = (messages, containers = {}) => {
  const { systemPrompt } = containerDefaults(containers);
  if (!systemPrompt) return messages;
  return applySystemPromptText(messages, systemPrompt);
};

/** Hydrate a page's draft conversation from its workspace/topic settings. */
export const hydrateDraft = (draft, containers = {}) => {
  const settings = applyContainerSettings(draft.settings, containers);
  const messages = applyContainerSystemPrompt(draft.messages, containers);
  return { ...draft, settings, messages };
};
