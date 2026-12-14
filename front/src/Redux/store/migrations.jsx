import { getDefaultSettings } from "../../utils/conversationUtils";

// Migration functions for different versions
export const migrations = {
  // Version 1
  1: (state) => {
    // Check old version format
    if (state.version == 1) { 
      // Migrate from version v1 to v2
      state.version = 2;

      // Get default settings for migration
      const defaultSettings = getDefaultSettings();

      // Migrate all conversations
      state.conversations = {
        ...state.conversations,
        conversations: state.conversations.conversations.map((conv) => {
          const newSettings = { ...conv.settings };

          // Convert old version to new
          if (newSettings.model_api !== undefined) {
            newSettings["model-name"] = newSettings.model;
            newSettings.model = newSettings.model_api;
            delete newSettings.model_api;
          }

          // Ensure all settings have proper defaults
          const migratedSettings = {
            ...defaultSettings,
            ...newSettings,
          };

          return {
            ...conv,
            settings: migratedSettings,
          };
        }),
      };
    } 
    if (state.version == 2) {
      // Migrate from version v2 to v3
      state.version = 3;
      // Only minor non-breakable changes introduced in v3
    }
    // Migrate from version old v3 to new v1
    state.migration_data = {
      ...state,
    };
    state.interface_settings = {}; // set from defualt value?
    state.interface_settings.show_tour = true;
    state.user_settings = {};
    if (state?.theme?.isDarkMode) state.interface_settings.dark_mode = true;
    if (state?.advOptions?.isOpen) state.interface_settings.show_settings = true;
    state.user_settings.memories = state?.userMemory?.memories || [];
    state.user_settings.timeout = state?.timeout?.timeoutTime || 300000;
    if (state?.defaultModel) {
      state.user_settings.model = state?.defaultModel;
    }
    delete state.theme;
    delete state.conversations;
    delete state.advOptions;
    delete state.defaultModel;
    delete state.userMemory;
    delete state.timeout;
    console.log("Requires safe migration of conversation");
    
    return state;
  },
  2: (state) => {
    state.interface_settings = {};
    state.interface_settings.show_tour = true;
    return state;
  },
  3: (state) => {
    state.interface_settings.show_tour = true;
    state.interface_settings.collapsed_topics = [];
    console.log("Migrating redux to v3");
    return state;
  },
  4: (state) => {
    state.user_settings = {
      ...state.user_settings,
      browser_document_conversion:
        state.user_settings?.browser_document_conversion ?? true,
    };
    console.log("Migrating redux to v4");
    return state;
  },
  5: (state) => {
    const settings = state.user_settings ?? {};
    settings.document_conversion_mode =
      settings.document_conversion_mode ??
      (settings.browser_document_conversion === false ? "server" : "choice");
    delete settings.browser_document_conversion;
    state.user_settings = settings;
    console.log("Migrating redux to v5");
    return state;
  },
  6: (state) => {
    state.interface_settings = state.interface_settings ?? {};
    state.interface_settings.conversation_sort =
      state.interface_settings.conversation_sort ?? "created_desc";
    console.log("Migrating redux to v6");
    return state;
  },
  7: (state) => {
    state.user_settings = state.user_settings ?? {};
    state.user_settings.conversation_summaries =
      state.user_settings.conversation_summaries ?? true;
    console.log("Migrating redux to v7");
    return state;
  },
  8: (state) => {
    state.user_settings = state.user_settings ?? {};
    state.user_settings.memory_groups = Array.isArray(
      state.user_settings.memory_groups,
    )
      ? state.user_settings.memory_groups
      : [];
    state.user_settings.default_memory_group =
      typeof state.user_settings.default_memory_group === "string"
        ? state.user_settings.default_memory_group
        : "default";
    state.user_settings.memories = (
      state.user_settings.memories ?? []
    ).map((memory) => ({
      ...memory,
      groupId: memory?.groupId ?? "default",
    }));
    console.log("Migrating redux to v8");
    return state;
  },
  9: (state) => {
    // The `arcana_v2` feature guide was renamed to `arcana_tools`.
    const rename = (list) =>
      Array.isArray(list)
        ? list.map((id) => (id === "arcana_v2" ? "arcana_tools" : id))
        : list;
    state.interface_settings = state.interface_settings ?? {};
    state.interface_settings.completed_tutorials = rename(
      state.interface_settings.completed_tutorials,
    );
    state.interface_settings.suppressed_tutorials = rename(
      state.interface_settings.suppressed_tutorials,
    );
    state.interface_settings.completed_use_cases = rename(
      state.interface_settings.completed_use_cases,
    );
    console.log("Migrating redux to v9");
    return state;
  },
  10: (state) => {
    // End-to-end encryption keys and model bindings; existing installs have none.
    state.user_settings = state.user_settings ?? {};
    state.user_settings.e2ee_keys = Array.isArray(state.user_settings.e2ee_keys)
      ? state.user_settings.e2ee_keys
      : [];
    state.user_settings.e2ee_models =
      state.user_settings.e2ee_models &&
      typeof state.user_settings.e2ee_models === "object" &&
      !Array.isArray(state.user_settings.e2ee_models)
        ? state.user_settings.e2ee_models
        : {};
    console.log("Migrating redux to v10");
    return state;
  },
  11: (state) => {
    // MCP servers are browser-connected URLs only. Drop the old GWDG gateway entries and
    // strip the removed `kind`/`serverId` fields from the ones that stay.
    state.user_settings = state.user_settings ?? {};
    state.user_settings.mcp_servers = (
      Array.isArray(state.user_settings.mcp_servers)
        ? state.user_settings.mcp_servers
        : []
    )
      .filter(
        (server) =>
          server &&
          typeof server.id === "string" &&
          typeof server.url === "string" &&
          server.url.trim(),
      )
      .map(({ kind, serverId, ...server }) => ({
        ...server,
        url: server.url.trim(),
      }));
    console.log("Migrating redux to v11");
    return state;
  },
  12: (state) => {
    // "Show the data classification switch" shipped with `true` as its stored value,
    // so an existing profile would ignore a deployment that hides it. `null` now
    // means "follow the deployment"; an explicit switch flip stores a boolean again.
    state.user_settings = state.user_settings ?? {};
    if (state.user_settings.show_data_classification === true) {
      state.user_settings.show_data_classification = null;
    }
    console.log("Migrating redux to v12");
    return state;
  },
  13: (state) => {
    // One boolean became a level plus per-area edit switches. An existing
    // `advanced_mode: true` keeps every integration surface; `false` starts at
    // Beginner. Nothing is deleted.
    state.user_settings = state.user_settings ?? {};
    const existing = state.user_settings.experience;
    if (
      !existing ||
      typeof existing !== "object" ||
      !["beginner", "intermediate", "advanced"].includes(existing.level)
    ) {
      const level =
        state.user_settings.advanced_mode === true ? "advanced" : "beginner";
      state.user_settings.experience = {
        level,
        manage: {
          arcanas: level === "advanced",
          mcp_servers: level === "advanced",
          agents: level === "advanced",
        },
      };
    }
    state.user_settings.advanced_mode =
      state.user_settings.experience.level !== "beginner";
    console.log("Migrating redux to v13");
    return state;
  },
  // Future migrations here (e.g., 14: (state) => {...})
};
