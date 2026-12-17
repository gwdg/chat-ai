export default {
  errors: {
    app_title: "Something went wrong",
    app_message:
      "The interface could not be rendered. Your saved chats are still in this browser unless you clear site data. Reload to try again.",
    database_title: "Local database unavailable",
    database_version:
      "This browser contains a newer local database version than this app build supports. Open the matching app version or a newer build. Do not clear site data.",
    database_blocked:
      "Another Chat AI tab is blocking the local database. Close the other tabs and reload.",
    database_quota:
      "The browser storage is full or unavailable. Export a backup, free some space, and reload.",
    database_generic:
      "The local database could not be opened. Your data may still be present. Reload or close other Chat AI tabs.",
    database_stalled:
      "The local database is taking unusually long to open. Another Chat AI tab or window is most likely still using it — close every other Chat AI tab and window, then retry. If that does not help, reload the page.",
    data_safe_title: "Your data is safe",
    data_safe:
      "Nothing has been deleted. Your chats, files and settings are still stored in this browser — only this page could not open them.",
    save_data: "Save all my data",
    save_data_hint:
      "You can keep a copy of everything as a file: it downloads to your computer and can be imported again later.",
    save_data_saving: "Preparing your file…",
    save_data_done: "Your file has been downloaded.",
    save_data_failed:
      "The local database could not be read, so the file was not created. Close the other Chat AI tabs and windows and try again.",
    retry: "Retry",
    details: "Details",
    support_before: "If this does not go away on its own, please contact",
    support_after: ".",
    reload: "Reload",
  },
  // Common phrases
  common: {
    loading: "Loading...",
    back: "Back",
    undo: "Undo",
    scroll: "Scroll to bottom",
    scroll_to_top: "Scroll to top",
    scroll_to_message: "Jump to start of message",
    next_message: "Scroll to next message",
    previous_message: "Scroll to previous message",
    rename: "Rename",
    edit: "Edit",
    create: "Create",
    save: "Save",
    import: "Import Chat",
    switch_language: "Switch language to {{language}}",
    language_english: "English",
    language_german: "German",
    export: "Export Chat",
    summarize: "Summarize",
    summarizing: "Summarizing...",
    received_words_one: "Received {{count}} word…",
    received_words_other: "Received {{count}} words…",
    reasoning_words_one: "Model is reasoning — {{count}} word received…",
    reasoning_words_other: "Model is reasoning — {{count}} words received…",
    elapsed_seconds: "{{count}} s",
    created: "Created {{date}}",
    modified: "Modified {{date}}",
    summarize_success: "Summary created in a new conversation.",
    summary_title: "Summary of {{title}}",
    summarize_error: "Summarization failed. Your conversation is unchanged.",
    clear: "Clear",
    abort: "Abort",
    send: "Send",
    send_shortcut: "Send (Enter)",
    send_shortcut_shift_enter: "Send (Shift+Enter)",
    share: "Share",
    delete: "Delete",
    cancel: "Cancel",
    close: "Close",
    allow: "Allow",
    disallow: "Disallow",
    refresh: "Refresh",
    notice: "Notice",
    disclaimer: "Disclaimer",
    understand: "I Understand",
    ok: "OK",
    record_start: "Record (click/hold)",
    record_stop: "Stop (click/release)",
    dont_show_again: "Don't show this again",
    regenerate: "Regenerate response",
    fork: "Continue in a new chat",
    backup_data: "Backup Data",
    skip_backup: "Skip Backup",
    upgrade_chat_ai: "Upgrade Chat AI",
  },
  feedback:{
    thumbsup:"The response is good.",
    thumbsdown: "The response is not so good.",
    send: "Send a detailed feedback describing your observation.",
    data_notice:
      "Your rating, your comment and the last two turns of this chat are sent to the operator for analysis.",
    data_notice_rating_only:
      "Your rating and your comment are sent to the operator for analysis. This chat's text is not.",
    notice: {
      title: "Sending feedback",
      with_transcript:
        "A thumbs rating sends its value and your comment to the operator's feedback service, together with the last two turns of this chat, which the service attaches to the conversation it stores. Confidential chats never send feedback.",
      rating_only:
        "A thumbs rating sends its value and your comment to the operator's feedback service. This chat's text is not sent.",
      change_hint:
        "You can switch ratings and chat transcripts off under Profile → Feedback.",
      confirm_with_transcript: "Send rating and chat text",
      confirm_rating_only: "Send rating",
    },
    comment_placeholder: "Describe what was wrong or what helped…",
    save_and_send: "Save and send",
    send_failed: "The feedback could not be sent: {{error}}",
    unknown_error: "unknown error"
  },
  // Sidebar
  sidebar: {
    new_conversation: "New Chat",
    import_persona: "Chat with Persona",
    expand: "Expand",
    extend: "Expand",
    open_sidebar: "Open Sidebar",
    close_sidebar: "Close Sidebar",
    rename_tooltip: "Rename: {{title}}",
    shortcut_new_conversation: "Ctrl + Shift + O",
    user_section: "User",
    sync_now: "Sync now",
    sync_running: "Syncing…",
    sync_settings: "Open sync settings",
    sync_done: "Sync complete: {{pulled}} pulled, {{pushed}} pushed.",
    sync_failed: "Sync failed: {{error}}",
    sync_auto_on: "Automatic synchronization on — pause it",
    sync_auto_off: "Automatic synchronization off — resume it",
  },
  folders: {
    new_chat: "New chat in this topic (inherits its settings)",
    memory_group_label: "Memory group for new chats",
    memory_group_hint:
      "New chats in this topic inherit this memory group unless they choose their own group.",
    title: "Chats",
    all: "All chats",
    uncategorized: "Unsorted Chats",
    by_date: "By date",
    by_created: "By creation date",
    by_size: "By storage size",
    sort_label: "Sort chats",
    sort_by_topic: "By topic",
    sort_by_date: "By date",
    sort_by_created: "By creation date",
    sort_by_size: "By storage size",
    modified: "Modified {{date}}",
    storage_size: "Browser storage {{size}}",
    dateBuckets: {
      today: "Today",
      yesterday: "Yesterday",
      lastWeek: "Last week",
      lastMonth: "Last month",
      older: "Older",
    },
    topics_label: "Topics",
    create_button: "New topic",
    expand_topic: "Expand topic",
    collapse_topic: "Collapse topic",
    expand_all_topics: "Expand all topics",
    collapse_all_topics: "Collapse all topics",
    expand_all_chats: "Expand all chats",
    collapse_all_chats: "Collapse all chats",
    empty_topic: "Drag a chat here.",
    search_label: "Search",
    search_action: "Search chats",
    search_placeholder: "Search by title",
    search_no_results: 'No matches for "{{query}}"',
    clear_search: "Clear search",
    create_title: "Create topic",
    edit_title: "Edit topic",
    delete_title: "Delete topic",
    topic_options: "Topic options",
    unsorted_options: "Unsorted chats options",
    remove_all_unsorted: "Remove all chats",
    delete_unsorted_title: "Remove all unsorted chats",
    delete_unsorted_description:
      "Delete all {{count}} chats that are not in a topic? This cannot be undone.",
    removed_unsorted_chats: "Removed {{count}} unsorted chats.",
    remove_unsorted_error:
      "Could not remove the unsorted chats: {{error}}",
    pinned: "Pinned",
    pin_action: "Pin chat",
    unpin_action: "Unpin chat",
    pin_topic_action: "Pin topic",
    unpin_topic_action: "Unpin topic",
    delete_description:
      'Delete topic "{{name}}"? Chats remain available and move to "Unsorted Chats".',
    name_label: "Topic name",
    name_placeholder: "Enter topic name",
    error_required: "Please enter a topic name.",
    create_blurb: "Group related chats under a new topic. Configure the name, color, and icon of the topic.",
    blurb_examples: "Examples",
    suggestion_homework: "Homework",
    suggestion_writing: "Writing",
    suggestion_health: "Health",
    suggestion_research: "Research",
    sort_topics_label: "Sort topics",
    sort_created: "Creation date",
    sort_activity: "Recent activity",
    sort_name: "Name (A–Z)",
    creating: "Creating…",
    done: "Done",
    choose_color: "Choose a colour",
    choose_icon: "Choose an icon",
    error_generic: "Could not complete the action. Please try again.",
    move_title: "Move to topic",
    move_description: 'Choose a topic for "{{title}}"',
    move_action: "Move",
    new_folder_prompt: "Create new topic",
    create_inline: "Create",
  },
  topic_view: {
    kind: "Topic",
    chat_count_one: "{{count}} chat",
    chat_count_other: "{{count}} chats",
    empty_title: "No chats in this topic yet",
    empty_body: "Write a prompt below to start the first chat here.",
    composer_placeholder: "Ask anything — starts a new chat in {{name}}",
    create_error: "Could not start a new chat. Please try again.",
    missing_topic: "This topic no longer exists",
    missing_topic_body:
      "It may have been deleted. Choose another topic from the sidebar.",
    back_to_chats: "Back to chats",
    loading: "Loading topic…",
  },
  sorter: {
    button: "Smart Sort",
    title: "Smart Sort",
    intro:
      "Review the suggestions below. Nothing is changed until you apply them.",
    ai_model_note:
      "Chat titles, available summaries, and existing topic names are analyzed by the default ChatAI model.",
    ai_analyzing: "Analyzing your chats with {{model}}…",
    ai_error:
      "The model could not analyze your chats. No changes are shown.",
    ai_retry: "Try the model again",
    ai_limited:
      "Analyzed the {{analyzed}} most recent of {{total}} chats. Older chats were left unchanged.",
    ai_default_model: "the default model",
    assessment_title: "Model assessment",
    preview_title: "Proposed structure",
    include_topic_rename: "Include topic rename",
    include_title_change: "Include title change",
    new_topic: "New topic",
    existing_topic: "Existing topic",
    no_changes: "No topic changes suggested.",
    select_all_moves: "Select all",
    deselect_all_moves: "Deselect all",
    deletions_title: "Suggested deletions",
    deletions_hint:
      "Deletions proposed by the model appear here. They are not selected by default.",
    no_deletions: "No deletions suggested.",
    reason_empty: "Empty chat",
    reason_duplicate: 'Duplicate of "{{title}}"',
    reason_duplicate_generic: "Duplicate chat",
    select_all_deletions: "Select all deletions",
    deselect_all_deletions: "Deselect all deletions",
    summary_moves: "{{count}} moves",
    summary_new_topics: "{{count}} new topics",
    summary_titles: "{{count}} title changes",
    summary_topic_renames: "{{count}} topic renames",
    summary_deletions: "{{count}} deletions",
    apply: "Apply changes",
    applying: "Applying…",
    error_name: "Please give every new topic a name.",
    error_generic: "Could not apply the changes. Please try again.",
    success: "Chats reorganized.",
    categories: {
      code: "Programming",
      writing: "Writing",
      research: "Research",
      data: "Data & analysis",
      planning: "Planning",
      learning: "Learning",
      health: "Health",
      travel: "Travel",
      finance: "Finance",
      creative: "Creative work",
    },
  },
  meta_chat: {
    name: "Chatty",
    title: "Meta chat",
    prompt_placeholder: "Ask the meta chat!",
    open: "Metachat: ask about your chats",
    help_label: "Help/Meta Assistant Chatty",
    help_tooltip:
      "Open the Meta chat: ask about your chats, topics, settings, and memories, or get step-by-step guidance for Chat AI features. Proposed changes apply only after you confirm them.",
    last_checked: "Last checked: {{date}}",
    changes_title: "What's New",
    changes_tooltip:
      "Shows chats, topics, memories, agents, sessions and files changed since the last check. Use “Check now” to refresh the report.",
    files_tab: "Workspace",
    sessions_tab: "Sessions",
    agents_tab: "Agents",
    sessions_empty: "No chats in this workspace yet.",
    collapse_changes: "Collapse right side panel",
    expand_changes: "Expand right side panel",
    open_right_panel: "Open right side panel",
    resize_changes: "Resize right side panel",
    check_now: "Check now",
    changes_empty: "No check yet. Click “Check now” to inspect chats, agents, MCP servers, and recent agent files.",
    banner_description: "Metachat can help you in two ways:",
    purposes: {
      tutor: "Learn how to use Chat AI features",
      tutor_example: "“How do I find a tutorial or check my settings?”",
      find: "Find your past chats and topics",
      find_example: "“Where is my chat about my food order?”",
    },
    clear_chat: "Clear chat",
    proposed_changes: "Proposed changes",
    mutation_warning:
      "These changes modify your chats, settings, or memories. Review them before applying.",
    accept_changes: "Accept changes",
    applying_changes: "Applying…",
    applied_not_reversible: "Applied — this action cannot be reverted.",
    changes_applied: "Changes applied",
    revert_changes: "Revert changes",
    reverting: "Reverting…",
    changes_reverted: "Changes reverted",
    revert_mismatch:
      "Cannot revert because the current state no longer matches the applied change.",
    apply_failed: "Could not apply the changes.",
    rename_summary: "Rename “{{from}}” to “{{to}}”",
    move_summary: "Move “{{title}}” to “{{topic}}”",
    pin_summary: "Pin “{{title}}”",
    unpin_summary: "Unpin “{{title}}”",
    pin_topic_summary: "Pin topic “{{topic}}”",
    unpin_topic_summary: "Unpin topic “{{topic}}”",
    pin_workspace_summary: "Pin workspace “{{workspace}}”",
    workspace_memory_group_summary:
      "Set the memory group for workspace “{{workspace}}” to “{{group}}”",
    topic_memory_group_summary:
      "Set the memory group for topic “{{topic}}” to “{{group}}”",
    unpin_workspace_summary: "Unpin workspace “{{workspace}}”",
    pin_agent_summary: "Pin agent “{{agent}}”",
    unpin_agent_summary: "Unpin agent “{{agent}}”",
    setting_summary: "Change {{setting}} from “{{from}}” to “{{to}}”",
    setting_temperature: "Temperature",
    setting_top_p: "Top-p",
    conversation_setting_all_summary:
      "Set {{setting}} to “{{value}}” for all chats",
    conversation_setting_summary: "Set {{setting}} to “{{value}}” in “{{title}}”",
    create_chat_summary: "Create chat “{{title}}” with {{count}} initial messages",
    mcp_target_all: "all chats",
    mcp_target_global: "the MCP server list",
    agent_prompt_summary:
      "Send {{chars}} characters to agent {{agent}}: “{{preview}}”",
    agent_prompt_text_label: "Prompt text",
    agent_prompt_meta: "Agent {{agent}} · {{chars}} characters",
    agent_prompt_notice:
      "This text is sent verbatim to the agent, which can run commands on its machine.",
    agent_interrupt_summary: "Interrupt agent {{agent}}",
    agent_session_create_summary: "Create a new session on agent {{agent}}",
    agent_session_switch_summary: "Switch to session {{session}} on agent {{agent}}",
    agent_session_delete_summary: "Remove session {{session}} from agent {{agent}}",
    workspace_attach_summary: "Attach workspace {{workspace}} to {{target}}",
    workspace_detach_summary: "Detach workspace {{workspace}} from {{target}}",
    mcp_add_summary: "Add MCP server {{name}} to {{target}}",
    mcp_remove_summary: "Remove MCP server {{name}} from {{target}}",
    mcp_update_summary: "Update MCP server {{name}} in {{target}}",
    add_memory_summary: "Add memory “{{text}}”",
    add_memory_group_summary: "Add memory “{{text}}” to group “{{group}}”",
    update_memory_summary: "Update memory “{{from}}” to “{{to}}”",
    update_memory_group_summary: "Update memory “{{from}}” to “{{to}}” in group “{{group}}”",
    delete_memory_summary: "Delete memory “{{text}}”",
    clear_memories_summary: "Delete all saved memories",
    team_add_summary: "Add {{name}} to the AI team of {{workspace}}",
    team_update_summary: "Update team member “{{name}}” in {{workspace}}",
    team_remove_summary: "Remove “{{name}}” from the AI team of {{workspace}}",
    team_active_summary: "Turn the AI team of {{workspace}} {{state}}",
    team_language_summary: "The AI team of {{workspace}} answers in {{language}}",
    team_paradigm_summary:
      "The AI team of {{workspace}} uses the discussion paradigm: {{paradigm}}",
    team_share_summary: "Share the AI team output of {{workspace}} with the chat model: {{state}}",
    team_suggest_summary: "Suggest replies for characters in {{workspace}}: {{state}}",
    memory_group_add_summary: "Create memory group “{{name}}”",
    memory_group_rename_summary: "Rename memory group “{{from}}” to “{{to}}”",
    memory_group_delete_summary:
      "Delete memory group “{{name}}”; its memories move to the standard group",
    e2ee_assign_summary: "Encrypt model {{model}} with key “{{key}}”",
    e2ee_clear_summary: "Stop encrypting model {{model}}",
    memory_item: "Memory {{index}}",
    setting_on: "on",
    setting_off: "off",
    setting_device_default: "device default",
    setting_deployment_default: "deployment default",
    setting_dark_mode: "Dark mode",
    setting_sort: "Chat sorting",
    setting_welcome_tour: "Welcome tour",
    warning_clear_history: "Warning before clearing the chat",
    warning_close_chat: "Warning before closing the chat",
    warning_share_settings: "Warning before sharing settings",
    warning_regenerate: "Warning before regenerating",
    warning_fork: "Warning before forking",
    warning_workspace_delete: "Warning before deleting a workspace",
    warning_workspace_file_delete: "Warning before deleting a workspace file",
    warning_restore_agent_sessions: "Warning before restoring agent sessions",
    sort_created_desc: "Newest first",
    sort_created_asc: "Oldest first",
    sort_updated_desc: "Recently modified",
    sort_title_asc: "Title A to Z",
    sort_title_desc: "Title Z to A",
    sort_size_desc: "Largest first",
    grouping_topic: "By topic",
    grouping_date: "By date",
    grouping_created: "By creation date",
    grouping_size: "By storage size",
    unsorted_topic: "Unsorted",
    error: "Could not answer. Please try again.",
    no_model: "No default model is configured.",
  },
  e2ee: {
    badge: "End-to-end encrypted",
    description:
      "A bound key adds a second layer of encryption on top of the transport encryption that already protects every request: your message is sealed in this browser and stays ciphertext until it reaches the machine that runs the model, usually a GPU. Keys are distributed out of band, so import only from a source you trust.",
    keys_title: "Encryption keys",
    no_keys: "No keys yet. Add one above.",
    invalid_key: "Not a valid 32-byte X25519 public key",
    download: "Download public key",
    remove: "Remove",
    remove_confirm: "Remove this key and its model bindings?",
    removed: "Key removed",
    clear_all: "Remove all keys",
    clear_all_confirm: "Remove every key and model binding?",
    clear_all_done: "All encryption keys removed",
    test: "Test",
    test_all: "Test all",
    test_ok: "Key works: {{count}} model(s) answered the sealed test.",
    test_failed: "No sealed answer from {{models}} ({{reason}}).",
    test_no_models: "Bind this key to a model before testing it",
    test_no_bindings: "No key is bound to a model, so there is nothing to test.",
    test_all_done: "{{working}} of {{tested}} tested keys work.",
    test_failed_keys: "Failing: {{keys}}",
    status_working: "Works",
    status_working_hint:
      "The last sealed test request passed for {{count}} model(s)",
    status_failed: "Test failed",
    status_failed_hint:
      "The last sealed test request did not pass for any bound model",
    status_untested: "Not tested",
    status_untested_hint:
      "The key is well formed, but it has not been tested against a model",
    verifying: "Testing key…",
    verified_added: "Key tested and bound to {{count}} model(s)",
    added_unverified:
      "Key added without a test. Enter at least one known model so it can be checked.",
    add_keys_title: "Add encryption keys",
    add_keys_description:
      "Each key is tested with one sealed request per model before it is stored. Models that fail the test stay unencrypted.",
    verify_failed_all:
      "The key was not added: the test request for {{model}} failed ({{reason}}).",
    verify_failed_models:
      "Not encrypted because the test failed for {{models}} ({{reason}}).",
    no_models_matched:
      "None of these are known models: {{models}}. The key was not added.",
    import_method: "How to add a key",
    modes: {
      published: "Published keys",
      paste: "Paste or file",
      url: "From URL",
      directory: "Key directory",
    },
    published_url: "Key base URL",
    published_hint:
      "Use only a key URL you trust. Each downloaded key is tested against its model before it is stored.",
    published_load: "Load keys for all models",
    published_loading: "Loading keys…",
    published_url_required: "Enter the URL of the key directory.",
    published_progress_fetch: "Downloading keys… {{done}}/{{total}}",
    published_progress_verify: "Verifying keys… {{done}}/{{total}}",
    published_imported: "Imported {{count}} verified key(s)",
    published_none:
      "No key passed verification. Check the key base URL and that the models have an E2EE node.",
    published_none_needed: "Every model already has a usable key.",
    published_summary:
      "{{imported}} imported · {{missing}} without a published key · {{failed}} failed",
    published_failed_title: "Not imported:",
    published_more: "and {{count}} more",
    models_field: "Applies to models",
    models_field_placeholder: "qwen3-235b-a22b, Mistral Large",
    models_field_hint:
      "Comma-separated model ids or names; a bridged \"(External)\" entry is a separate model. Unknown entries are skipped.",
    unknown_models: "Key added, but these are not known models: {{models}}",
    fallback_name: "Key {{fingerprint}}",
    public_key: "Public key",
    public_key_placeholder: "Base64url X25519 public key",
    add_key: "Add key",
    choose_file: "Choose .pub file…",
    key_url: "Key URL",
    fetch_key: "Download key",
    directory_url: "Directory URL",
    import_directory: "Import directory",
    directory_imported: "Imported {{count}} keys",
    directory_hint:
      "One document with every key and its model bindings. Each key is still tested before it is stored.",
    choose_folder: "Choose key folder…",
    folder_hint:
      "Reads every .pub file in a local folder. Files that are not valid public keys are reported and skipped.",
    folder_imported: "Imported {{count}} keys, bound {{bound}} models",
    folder_partial:
      "Imported {{count}} keys ({{bound}} models). Skipped {{skipped}} file(s): {{files}}",
    folder_empty: "No .pub files in that folder.",
    folder_no_valid: "No valid public key in that folder ({{count}} file(s) rejected).",
    folder_unsupported:
      "This browser cannot open a folder here. Use the directory URL instead, or open the app over HTTPS or localhost.",
    folder_error: "Could not read the folder: {{reason}}",
    import_error: "Could not import the key.",
    models_title: "Unencrypted models",
    models_keyed: "{{count}} encrypted",
    models_description:
      "These models are used by an internal feature and have no working key, so their requests only get the transport encryption.",
    models_empty:
      "No model used by an internal feature is missing a key.",
    used_for: "Used for",
    features: {
      titles: "Titles",
      memory: "Memory",
      proposals: "Proposals",
      summaries: "Summaries",
      image_analysis: "Image analysis",
    },
    models_blocked: "Key missing or invalid",
    not_encrypted: "Not encrypted",
    model_not_offered: "Not in model list",
    model_not_offered_hint:
      "An internal feature is configured to use this model, but the deployment's model list does not contain it, so no key can be bound to it here.",
  },
  mcp_confirmation: {
    title: "Run MCP tool?",
    description:
      "The assistant wants to run “{{tool}}” on {{server}}. Only allow this if you trust the server and the arguments.",
    allow: "Run tool",
    allow_always: "Always allow in this chat",
    always_allowed: "(always allowed)",
    deny: "Deny",
    denied: "The user denied running the MCP tool “{{tool}}” on {{server}}.",
  },
  feature_guide: {
    chat_settings_presets: {
      title: "Standard Chat Settings",
      step1: "In the chat settings panel, choosing Standard or a saved preset applies it to the current chat; the load button re-applies the selected one. The save button asks for a name, starting with the selected one, and stores the current chat settings under it. Overwriting an existing one asks first.",
      step2: "User Settings → Chat lists the saved standard and named presets. Select one to edit its model, tools and settings, and save it under the same or a new name.",
    },
    common: {
      start_chat:
        "Start a new chat from the sidebar (or open a chat you already have), and work there.",
    },
    workspace_instructions: {
      title: "Workspace instructions (AGENTS.md)",
      step1: "Open the Workspace menu in the prompt box. A chat has its own folder; a workspace also has a root file.",
      step2: "Use the file manager to create or edit AGENTS.md. A file in the chat folder applies to that chat and takes precedence over every attached workspace. Otherwise, the root file of each attached workspace and of each linked workspace source (such as a SAIA-FS folder) is used. The file is captured once, when the chat sends its first message; later edits apply only to new chats, unless the assistant reads the file again itself.",
    },
    prompt_trace: {
      title: "See what the prompt appends",
      step1:
        "This document button opens a read-only list of the blocks this chat appended to its system prompt in the last request — chat instructions, workspace, AI team, Arcana, connected agents, date — each labelled with the feature that added it.",
    },
    workspace_team: {
      title: "Run an AI team in a workspace",
      step1:
        "Open the Team tab of the workspace's right-hand panel. The panel belongs to the workspace, so every chat attached to it sees the same team. Team active turns the team on; Share team output with the chat model (default on) makes teammates' answers part of the chat model's context for later turns, and Suggest replies for characters (default on) lets characters propose clickable reply suggestions.",
      step2:
        "Open the catalogue below the members: switch between named characters and plain roles, filter by type — science, teaching, data, writing, advisory, characters — search by name, and pick teammates. The Science, Teaching and Data presets tick a whole team at once, and the characters bring their own manner and unmistakable voice (Master YodAI teaches, GerAId grumbles). The Famous character tab turns a typed name into a complete editable system prompt you can add on the fly. Real-world role profiles include physician, nurse, medical student, student, lawyer, software engineer, teacher, social worker, architect, accountant and product manager.",
      step3:
        "Answers per round caps how many members reply to one message (one to six); the chair is told the same number. Type @ and a member's name (for example @Analyst) to send the prompt straight to that member instead of the chat model — the composer suggests names as you type.",
      step4:
        "Open Add teammates again and switch to the Suggestion tab: it proposes members from this chat and the file tree. Accepting one records the member in this workspace's team.",
      step5:
        "While Team active is on, the team decides after every chat reply whether a member should answer (the chair stays silent unless someone is mentioned or a teammate clearly adds value); Run now starts a round on the conversation as it stands — no new message, even when a teammate spoke last — and Stop ends it. After a round, the team proposes follow-up prompts under its answer — click one to fill the prompt without sending. A team message with an HTML or diagram block also offers Save to workspace, which writes it under design/.",
      step6:
        "Use the Consultation section for advice on demand: Challenge asks for the strongest objection (a devil's advocate), Second opinion asks another character for an independent view, and Decision brief produces a recommendation with options, trade-offs, assumptions, uncertainty, open questions and a next step. These never start automatically, so the team stays quiet until you ask.",
      step7:
        "Discussion paradigm sets how a round runs: Shared (memory) lets the chair pick the next speaker and every member sees the full transcript; Relay shows each member only the previous answer; Independent reports ask each enabled member without seeing the others; Debate alternates speakers who must engage with the previous answer. Answers per round caps any paradigm.",
    },
    workspace_overview: {
      title: "Workspaces",
      step1:
        "The right-hand panel belongs to the workspace: Files opens first and shows everything the workspace stores; What's new stays one click away in its tab strip.",
      step2:
        "Create or open a workspace from the sidebar. Its Sources rail is where a workspace gets its files, and Manage Workspace in its options menu reopens the same dialog later.",
      step3:
        "Browse the tree in the Files tab. The pill on each row says where that entry lives: browser, device, arcana, MCP, SAIA or agent.",
    },
    manage_chat_data: {
      title: "Manage the files of a chat",
      step1: "Open a chat that belongs to a workspace (attach it with the workspace button in the prompt box if it does not). Access storage is on by default and sits at the top of the Workspace menu. Switch it off to give the model no file tools at all; attachments are still included in the message where possible. A chat without a workspace has no such menu — attach it from the workspace first.",
      step2: "Choose Manage Workspace to manage the files behind this switch. One attached workspace opens its editor — the same dialog as Create workspace, with its storage locations, its name, icon and colour, and Apply Changes. With several, the menu turns into the list of attached workspaces: pick one to open that workspace's editor, or use the back arrow to return to these settings.",
    },
    workspace_saia_fs: {
      title: "Your SAIA-FS storage in a workspace",
      step1: "Start a new workspace with Create workspace. Its Sources rail is where a workspace gets its files.",
      step2: "SAIA-FS is your cloud HPC storage. It is listed only while this deployment's saia-fs service answers its health check; open it to pick a folder and add it to the workspace.",
    },
    workspace_memory_group: {
      title: "Memory group for workspaces and topics",
      step1:
        "The workspace or topic page keeps its chat settings and system prompt; new chats created there inherit all of them. Pick a workspace's memory group in the Workspace menu of an attached chat, or a topic's group and other defaults in its Edit dialog. The + button next to a workspace or topic also explains this inheritance; a chat can still override any setting.",
    },
    workspace_edit_storage: {
      title: "Manage a workspace",
      step1: "Open the options menu of a workspace in the sidebar and choose Manage Workspace.",
      step2:
        "Manage Workspace is Create workspace for a workspace that already exists: rename it, change its icon and colour, and edit its storage in the same dialog. Pick a folder, mount a source, or add a local folder, a repository or an MCP server; storage changes are saved as you make them, and Apply Changes saves the name, icon and colour.",
    },
    workspace_clone: {
      title: "Import a Git repository",
      step1: "Open Create workspace, pick Git repository on the left, choose the local agent that runs the clone, then press Create.",
    },
    workspace_git: {
      title: "Version files with Git",
      step1:
        "Git lives in the file manager: open the Files tab of a workspace (or of a chat attached to one) and click the folder the repository should live in. Without a selection the Git button acts on the workspace root. The workspace's own storage, a folder from this device and the SAIA filesystem can hold a repository; read-only sources and mounts cannot.",
      step2:
        "Click Git in the file toolbar. It opens a dialog rather than a dropdown, so nothing is clipped by the file list.",
      step3:
        "The menu names the folder and reads its state: the current branch and the number of changed files. While the folder is not a repository yet it instead offers to initialise one or to clone a public repository into the empty folder. Refresh re-reads the state.",
      step4:
        "Changes stages, unstages and discards files and writes the commit. Branches creates a branch, switches to a local or remote branch, and deletes one that is not checked out.",
      step5:
        "Remote keeps the URL and the credentials and runs Fetch, Pull and Push; a token stays in memory for this browser session and is refused through the public CORS proxy. History lists the last 50 commits, newest first.",
      step6: "Open Changes to write the commit.",
      step7:
        "Stage the file in the list, type the message and check the author name and email — they are remembered in this browser. Commit then writes it, and the dialog reloads its state after every action.",
    },
    workspace_upload: {
      title: "Upload files into a workspace",
      step1: "Open a workspace, pick the Files tab on the right and choose Add file; the browser asks for a file from this computer.",
      step2: "The uploaded file appears in the folder you are viewing. You can also drag files from your computer onto a folder row or onto the list to upload them there.",
    },
    workspace_edit_file: {
      title: "Edit a file in a workspace",
      step1:
        "The Files tab beside a chat lists everything a workspace stores. Files and folders in the workspace's own storage, a folder from this device, an Arcana and the SAIA filesystem all appear in the same tree.",
      step2:
        "Click a text or code file. It opens in the Preview tab, which stays read-only: source code and plain text appear with syntax highlighting, while Markdown, HTML and CSV are rendered.",
      step3:
        "Press Edit beside Preview to unlock typing. Preview and Edit share one editor, so the cursor position survives the switch. A read-only source shows a Read-only badge instead and offers no Edit toggle.",
      step4:
        "As soon as the text differs from the stored file, the dot beside the name and Revert appear. Revert throws the draft away and reloads the stored bytes; an unsaved draft survives switching to another file until the tab or the page is reloaded.",
      step5:
        "Save writes through the folder's own storage, and Ctrl/Cmd+S does the same. A failed write stays visible above the editor instead of losing the change.",
    },
    workspace_typst_preview: {
      title: "Render a Typst file",
      step1:
        "Open the Files tab of a workspace that stores a Typst file (.typ or .typst) in its own storage, on this device or on the SAIA filesystem.",
      step2:
        "Click the Typst file. It opens in the Preview tab as source, and a Typst file additionally offers Render Typst beside the mode toggle.",
      step3:
        "Press Render Typst. The compiled document opens in a pane of its own beside the source — tree, source and document side by side — and follows the text as it changes, also while you edit. Show source swaps back to the code alone.",
      step4:
        "The document is compiled in the browser, so nothing is uploaded. Files it includes, imports or reads resolve relative to the open file, and a missing one is reported under the document instead of failing silently.",
      step5:
        "Zoom the document with −, the percentage and +; the percentage resets to 100 % and one step is 25 %. The same controls zoom a PDF preview. The content grows instead of being scaled, so the pane scrolls rather than clipping it.",
    },
    workspace_multiselect: {
      title: "Select several files in a workspace",
      step1: "The Files tab on the right lists everything the workspace stores, each row with its origin pill.",
      step2: "Click a row, then Shift-click another to select the range; Ctrl/Cmd-click toggles single rows.",
      step3:
        "With the selection made, the toolbar above the list offers Rename, Download and Delete — and Detach for a mounted folder. Delete asks to confirm first.",
    },
    workspace_saia_rag: {
      title: "Use your SAIA RAG collections",
      step1:
        "Your document collections live in the SAIA RAG drive of the Sources rail.",
      step2:
        "A collection appears as a folder; open one to browse its files and add it to the workspace.",
      step3:
        "Create a collection here. Its owner can appoint editors and share it with people and groups.",
    },
    arcana_filesystem: {
      title: "Use an Arcana filesystem",
      step1: "Every workspace already includes an Arcana filesystem source, listed in the Files tab.",
      step2: "Each Arcana appears as a folder; open one to browse its files.",
    },
    attach_from_workspace: {
      title: "Attach files from a workspace",
      step1: "Open a chat and attach it to a workspace with the workspace button in the prompt box.",
      step2:
        "Click the attach button and choose From workspace, then pick a file from the workspace tree.",
      step3: "Send the message with the attached file.",
    },
    agent_recovery: {
      title: "Recover an agent session",
      step1: "Open an agent from the sidebar first, then open its tools from the composer. If the agent server is unreachable, exports use the local cache instead.",
      step2: "Open the Recovery tab to see how much history is cached for this session.",
      step3: "Restore into new session writes the cached transcript into the instructions of a new session. Review the size and confirm first.",
    },
    remote_agents: {
      title: "Spawn a remote agent",
      step1: "Choose Intermediate or Advanced under Settings → Experience if you do not see the Agents section. Use the + button there to add an agent: pick the GWDG HPC agentic service and its HPC project, or connect an OpenCode server.",
      step2: "Agents appear in the list; click one to open its chat on the right.",
      step3:
        "Expand an agent with the chevron to see each workspace with the sessions attached there, plus “Unassigned sessions”. Click a session to switch, use + to create one, or open the ... menu to rename it, move it to a workspace, or close it.",
    },
    close_group_sessions: {
      title: "Close all sessions of a group",
      step1:
        "The Intermediate and Advanced levels show the Agents section; expand an agent there to see its sessions grouped by workspace and under “Unassigned sessions”.",
      step2: "The trash icon in the group header closes every session of that group. Running turns are interrupted first, and you must confirm the action in a dialog before any session is removed.",
    },
    session_workspaces: {
      title: "Move a session between workspaces",
      step1:
        "The Intermediate and Advanced levels show the Agents section; expand an agent there to see its sessions grouped by the workspaces the agent is attached to.",
      step2:
        "Drag a session row onto another workspace group to move it there. The session is detached from its old workspace and attached to the new one, and both groups update right away.",
      step3:
        "A workspace can also attach a session itself: open its “…” menu and choose Attach agent session, then pick a session. The list groups the unattached sessions by agent.",
    },
    agent_workspace_access: {
      title: "Give an agent access to workspace files",
      step1: "Open an agent from the sidebar (choose Intermediate or Advanced under Settings → Experience if the Agents section is hidden). The left panel is its file browser.",
      step2: "Open the workspace button next to the prompt box and turn Agent workspace access on to provide the reverse proxy for this agent. Attach a workspace, choose which one the bridge uses, allow writes if the agent may change files, and keep this tab open while the agent works.",
      step3: "The same panel holds the MCP options. MCP tools lets the agent call your configured MCP servers through this tab; Inject external MCP tools also registers the servers OpenCode reaches itself, so those keep working without the tab while the rest stay on the bridge. Both routes belong to the session that is open: another session of the same agent, and every session of another agent, cannot use them.",
    },
    catalog: {
      open: "Browse tutorials",
      close: "Hide tutorials",
      title: "Tutorials",
      search: "Search tutorials",
      empty: "No tutorials found.",
      hide_completed: "Hide completed",
      completed_successfully: "Completed successfully",
      completed: "Completed",
      start: "Start",
      replay: "Replay",
      steps: "{{count}} steps",
    },
    walkthrough_complete: "Walkthrough complete",
    dont_show_again: "Don't show this again",
    completed_title: "Tutorial complete",
    more_tutorials: "More tutorials",
    categories: {
      meta_chat: "Using the Meta chat",
      prompt: "Prompt and chat",
      tools: "Tools and RAG",
      chats: "Chats and organization",
      personas: "Personas",
      workspace: "Workspaces",
      settings: "Settings",
      other: "More",
    },
    show_me: "Show me: {{title}}",
    show_me_short: "Show me",
    step: "Step {{current}} of {{total}}",
    status_title: "Tutorial progress",
    status_waiting: "Waiting for you to complete this step",
    status_ready: "Step complete",
    status_manual: "Continue when ready",
    status_done: "Tutorial complete",
    complete_step: "Complete this step to continue.",
    next: "Next",
    back: "Back",
    done: "Done",
    close: "Close",
    attach_media: {
      title: "Attach media to a chat",
      step1: "Click the paperclip in the prompt box and choose an image, audio or video file.",
      step2:
        "The file appears above the prompt. Use it only if the selected model accepts that input type.",
      step3: "Add a message and click Send.",
    },
    upload_file: {
      title: "Attach a file to a chat",
      step1: "Click the paperclip in the prompt box to open the file picker.",
      step2:
        "Choose a file. It appears above the prompt; PDF and DOCX files may need to be processed first.",
      step3:
        "Add your message and click Send. The model uses the file if it supports that file type.",
    },
    process_attachment: {
      title: "Process an attachment",
      step1: "Attach a PDF or DOCX file, or find its attachment card above the prompt.",
      step2: "Choose Process in browser or Process on server.",
      step3:
        "Wait for the processed Markdown file, then send your message.",
    },
    select_model: {
      title: "Select a model",
      step1:
        "Open the model selector here to see the available models and their capabilities. The header selector is used on small screens.",
    },
    conversation_settings: {
      title: "Change conversation settings",
      step1: "Click the settings icon in the prompt box.",
      step2:
        "Adjust the memory mode, temperature, top_p, reasoning effort, or system prompt for this chat.",
    },
    data_classification: {
      title: "Classify this chat's data",
      step1:
        "Use the control at the top of the chat: Confidential data keeps external models, web search and MCP off, while Public data allows them.",
      step2:
        "If the yellow warning is on in a confidential chat, click Set safe settings beside the control. Sending stays blocked until the chat is safe again.",
    },
    voice_input: {
      title: "Record a voice message",
      step1:
        "Click the microphone. Allow microphone access if the browser asks for it.",
      step2:
        "The recording is attached to the prompt. Add text if needed and send.",
    },
    send_key: {
      title: "Choose how to send messages",
      step1: "Open your user settings.",
      step2: "Choose the Chat tab.",
      step3:
        "Set Send message with to Enter or Shift+Enter. Alt+Enter always inserts a newline.",
    },
    arcana: {
      title: "Use Arcana for RAG",
      step1: "Open GWDG Tools from the prompt box.",
      step2: "Enable tools.",
      step3:
        "Select Arcana Tools. The separate Arcana row is legacy: it sends one collection id with the request.",
      step4:
        "Add each collection the chat should read: the owner in the first field, the Arcana name in the second (e.g. alice and papers). What a collection is for is edited on its own page, and the agent lists the collections with list_arcanas to pick the matching one.",
      step5:
        "Ask your question and name a tag (e.g. “search only the files tagged finance”). The agent passes the tag to the service, so searches and file lists cover only the files carrying it. Leave tags out to use the whole collection.",
    },
    web_search: {
      title: "Use Web Search",
      step1: "Open GWDG Tools in the prompt box.",
      step2: "Switch on Web Search and accept the disclaimer when it appears.",
    },
    image_generation: {
      title: "Generate images",
      step1: "Open GWDG Tools in the prompt box.",
      step2: "Switch on Image Generation, then describe the image you want.",
    },
    image_modification: {
      title: "Modify images",
      step1: "Open GWDG Tools in the prompt box.",
      step2: "Switch on Image Modification, then attach or describe the image.",
    },
    browser_storage: {
      title: "Enable browser storage",
      step1: "Open Browser & local tools from the prompt box.",
      step2:
        "Select Browser storage so the assistant can read and write files in this chat's browser workspace.",
    },
    image_analysis: {
      title: "Analyze images",
      step1: "Open GWDG Tools in the prompt box.",
      step2: "Switch on Analyze images so the assistant can analyze image files with SAIA's Gemma vision model.",
    },
    audio_generation: {
      title: "Generate audio",
      step1: "Open GWDG Tools in the prompt box.",
      step2: "Switch on Audio Generation, then describe the audio you want.",
    },
    arcana_tools: {
      title: "Use Arcana Tools",
      step1: "Open GWDG Tools in the prompt box.",
      step2:
        "Switch on Arcana Tools so the assistant can inspect Arcana collections, manage their files and indexes, and handle sharing.",
    },
    arcana_manager: {
      title: "Manage your Arcanas",
      step1:
        "The Arcanas section lists the document collections you own or that were shared with you. Files are stored on the server and indexed there. You can upload any file; PDFs, Word, PowerPoint, Excel, HTML, Markdown and images are converted through the docling service first, so they become searchable too. A format docling cannot read is marked failed on its row, with the reason.",
      step2:
        "Create a collection with the + button. You become its owner and can share it later.",
      step3:
        "Click a collection to open its page: upload files, edit per-file tags, start indexing, search inside it and share it. The tag chips above the file list filter it; click one or several tags to show only the files carrying all of them, and the same filter narrows a search in the Search tab. The Arcana chat beside it can inspect the collection, answer questions from its files and — after asking you first — upload, write, delete, index and tag. That chat is not saved to your chat list.",
      step4:
        "Click a file to open it in the preview panel on the right: a PDF or image keeps its original bytes, and a text file opens as text. Next to its download button, Edit Markdown opens the indexed text in that panel. Saving keeps the uploaded file — a PDF or Word document is not replaced — and rebuilds its index entries, so search returns the new text instead of the old one.",
    },
    arcana_share: {
      title: "Share an Arcana",
      step1:
        "Open an Arcana that you own. Collections shared with you show who shared them and your role under the name in the sidebar.",
      step2:
        "The Share tab lists everyone who can open this Arcana, with their role.",
      step3:
        "Owners add a person by username or e-mail address and choose Can edit or Read only. Only the owner can add or remove people.",
      step4:
        "Turn on Publicly readable so every signed-in SAIA user can read and search this Arcana. Only then does the chat link appear: it opens a new chat whose Arcana Tools already search and read this Arcana. GWDG Tools → Arcana Tools lists the collections that chat is wired to, so you can check or remove the connection there.",
    },
    diagram_renderers: {
      title: "Render diagrams from code blocks",
      step1: "Ask for a fenced code block: ```dot for Graphviz, ```vega-lite for Vega-Lite, or ```chart for a Chart.js JSON config.",
      step2: "Send the message. The block is rendered locally as an SVG or canvas chart.",
    },
    mcp_server: {
      title: "Connect an MCP server",
      step1: "Add an MCP server in the sidebar's MCP Servers section (choose Intermediate or Advanced under Settings → Experience if it is hidden).",
      catalog:
        "The public catalog lists external servers for research, teaching and development with a short description and the account or key they need. Servers without an account are added with one click; for servers that need a key, use the entry, paste the key and save. OAuth servers open their sign-in page in a popup. These servers are operated by third parties, so only add ones you trust.",
      oauth:
        "For a server that uses OAuth, switch on OAuth sign-in here instead of pasting an Authorization header. Save adds the server and opens the server's login page in a popup; the tokens stay unencrypted in this browser and can be removed with Sign out.",
      manual_tab:
        "The manual tab is for your own server URL and for the local scan. The public tab stays the default view.",
      scan: "Or let the app search for local servers: Scan probes every port above 5000 on this machine for a /mcp endpoint and adds what it finds.",
      step2: "Enter the server URL and test the connection.",
      details:
        "Double-click a configured server, or open its options menu and choose Details, to see the name, version, protocol version, capabilities and tools it reports.",
      step3: "Open GWDG Tools in the chat and switch on MCP Servers, then pick the configured server.",
      policy:
        "In a server's settings, mark it as Trusted to run its tools without confirmation, or use Load tools to require confirmation for individual tools. In Settings → Experience, choose whether chat turns may call tools of your MCP servers: Ask (the default, confirm each call), Always, or Never. This only affects your MCP servers; Chat AI's own file, workspace and agent tools stay available.",
    },
    tools_overview: {
      title: "Use GWDG Tools",
      step1: "Open GWDG Tools in the prompt box.",
      step2:
        "Every tool is a row with its own switch. Choose the one you need; the browser agent shows its Agentic mode switch above the list, a deployment without one shows a master switch there.",
    },
    search_chats: {
      title: "Search chats",
      step1: "Click search in the sidebar.",
      step2: "Type part of a chat title to filter your conversations.",
    },
    manage_topics: {
      title: "Organize chats with topics",
      step1: "Click Create topic in the sidebar.",
      step2: "Name the topic and choose an icon and color.",
      step3:
        "Drag chats into topics, or use the conversation menu to move them.",
      step4:
        "Use the button next to Create topic to collapse or expand all topics at once.",
    },
    attach_chat_to_workspace: {
      title: "Attach a chat to a workspace",
      step1:
        "Drag a chat from the sidebar onto a workspace row to attach it.",
      step2:
        "The attached chat appears under the workspace. Its files are available there too.",
      step3:
        "Drag the chat out of the workspace onto a topic to detach it again.",
    },
    sort_organize: {
      title: "Smart Sort",
      step1: "Click Smart Sort in the sidebar header.",
      step2:
        "Review the suggested topics, titles, and deletions. Nothing changes until you apply them.",
      step3:
        "Select the suggestions you want and click Apply to reorganize your chats.",
    },
    sort_group_chats: {
      title: "Sort and group chats",
      step1: "Open the sort menu in the sidebar.",
      step2:
        "Choose grouping by topic, date, creation date, or browser storage size.",
    },
    pin_chat: {
      title: "Pin a chat",
      step1: "Open the conversation menu of a chat in the sidebar.",
      step2:
        "Choose Pin chat. Pinned chats stay in their own area at the top, regardless of the selected grouping.",
    },
    pin_topic: {
      title: "Pin a topic",
      step1: "Open the options menu of a topic in the sidebar.",
      step2:
        "Choose Pin topic. Pinned topics stay in the pinned area at the top, regardless of the selected grouping.",
    },
    pin_workspace: {
      title: "Pin a workspace",
      step1: "Open the options menu of a workspace in the sidebar.",
      step2:
        "Choose Pin workspace. It is added to the pinned section at the top, above the chats, and stays in the workspace list.",
      step3:
        "Click the pin again in the pinned section to unpin the workspace.",
    },
    pin_agent: {
      title: "Pin an agent",
      step1: "Open the options menu of an agent in the sidebar (choose Intermediate or Advanced under Settings → Experience if the Agents section is hidden).",
      step2:
        "Choose Pin agent. It is added to the pinned section at the top, above the chats, and stays in the agent list.",
    },
    close_chat: {
      title: "Close a chat",
      step1:
        "Use the close button at the top right. It removes the chat from your conversations; in the Meta chat it clears the conversation instead.",
    },
    export_conversation: {
      title: "Export a chat",
      step1: "Open the conversation menu in the sidebar.",
      step2: "Choose Export and select the export options.",
    },
    import_conversation: {
      title: "Import a chat",
      step1:
        "Click Import in the sidebar and choose a JSON chat file. You can also import from the Data tab in user settings.",
    },
    chat_with_persona: {
      title: "Chat with Persona",
      step1:
        "Click Chat with Persona in the sidebar to open the persona library.",
      step2:
        "Choose a category on the left, or use Quick Import to start right away.",
      step3:
        "Click a persona to start a new chat with its title, model, and system prompt.",
    },
    courses_sidebar: {
      title: "Find your courses in the sidebar",
      step1:
        "The Courses section lists the courses you subscribed to. Click a course to open its page with the Learn and Review views.",
      step2:
        "Click + next to the section title to subscribe to another course from the persona library. The row menu also opens the course and ends the subscription.",
    },
    course_view: {
      title: "Open a course",
      step1:
        "Click Chat with Persona in the sidebar to open the persona library.",
      step2: "Choose the Courses folder on the left.",
      step3:
        "Click a course persona. The course page opens in the view that fits the account role.",
      step4:
        "Open the Course material tab to see the files of the Arcanas linked to the course, with their tags. Open a collection to read or download a file.",
      step5:
        "Open the Skill tree tab to see which skills build on each other. Select a skill to highlight its prerequisites and dependents.",
    },
    course_meta_chat: {
      title: "Plan across all courses",
      step1:
        "Open Course Meta in the sidebar's Courses section. It answers questions that span every course you follow.",
      step2:
        "Use Planner to enter exams, deadlines and the next steps; the same list is visible in the chat.",
      step3:
        "In the chat, ask it to add an exam or a next step. It stores the entry in this browser and confirms the course and date.",
    },
    course_learning_path: {
      title: "Follow the learning path",
      step1:
        "Open the Learning path tab. It recommends what to learn next: a ready new skill after its prerequisites, a due or weak skill to strengthen, or a skill you choose yourself.",
      step2:
        "Use a card to start the learning page, practise the skill, open its details and materials, or ask the course tutor.",
      step3:
        "Open Practice for a short adaptive session: five questions chosen from your profile, with a summary at the end.",
      step4:
        "Open Mistakes to retry wrong answers from this browser; a correct retry removes the question from the notebook.",
    },
    course_analytics: {
      title: "Read the course analytics",
      step1:
        "In the teaching view open the Analytics tab. It shows participation, the score distribution, per-skill levels and question quality.",
      step2:
        "Filter the questions by quality or competency, open one with its answers and explanation, and jump into practice for that skill.",
    },
    course_quiz_chat: {
      title: "Practise inside the course chat",
      step1:
        "Open a course chat first (see the Open a course tutorial), then click Ask for a quiz question in its banner. The tutor answers with an interactive quiz question that you can answer right here.",
      step2:
        "Click Show a learning page in the banner. The tutor embeds one of the course's own learning pages in its reply, where you can read and interact with it without leaving the chat.",
    },
    share_conversation: {
      title: "Share conversation settings",
      step1: "Open the conversation settings panel.",
      step2: "Click Share to copy a link with these settings.",
    },
    fork_conversation: {
      title: "Fork a conversation",
      step1:
        "Use Fork on an assistant message to continue in a new chat from that point.",
    },
    summarize_conversation: {
      title: "Summarize a chat",
      step1: "Open the conversation menu in the sidebar.",
      step2: "Choose Summarize. A new conversation containing the summary is created.",
    },
    settings_overview: {
      title: "Change settings",
      step1: "Open your user settings from the profile or the sidebar.",
      step2: "Choose the Chat tab. Usage, Experience and Memories hold the other settings; Data and Encryption appear from Intermediate.",
      step3: "Change a preference such as document conversion. Changes are saved automatically.",
      step4: "Rendering engines and the reasoning indicator sit in the Chat tab.",
    },
    settings_search: {
      title: "Find a setting",
      step1: "Open your user settings.",
      step2:
        "Type into the search field above the tabs to find an option by name or description, then choose a result to jump to it.",
    },
    institution: {
      title: "See what your institution restricts",
      step1: "Open your user settings from the profile or the sidebar.",
      step2: "Choose the Profile tab.",
      step3: "Open the Institution tab beside User.",
      step4:
        "The Institution section names who provides this installation and lists every limitation that applies here, such as a fixed model, disabled features and blocked external communication, with the contact and links.",
    },
    memories: {
      title: "Manage memories",
      step1: "Open your user settings.",
      step2:
        "Use the Memories tab to manage saved memories and the memory mode.",
    },
    chat_preferences: {
      title: "Open chat preferences",
      step1: "Open your user settings.",
      step2:
        "Choose the Chat tab to change the default model, send key, summaries, timestamps, document conversion and rendering.",
    },
    advanced_mode: {
      title: "Choose your experience level",
      step1: "Open your user settings.",
      step2: "Choose the Experience tab.",
      step3:
        "Pick Beginner, Intermediate or Advanced. Intermediate adds workspaces, rendering, encryption and read-only Arcanas and MCP servers; Advanced adds Agents, the edit switches, Agentic mode and temperature.",
    },
    e2ee: {
      title: "Encrypt a model end to end",
      step1: "Open your user settings.",
      step2: "Choose the Encryption tab.",
      step3:
        "Import the model's public key: paste it, choose a .pub file, load it from a URL, import a key directory, or pick a local folder and read every .pub file in it.",
      step_published:
        "Or load the keys the deployment publishes: the key base URL is prefilled from the configuration, and Load keys for all models imports and verifies every published .pub file.",
      step4:
        "Enter the models the key applies to when you add it. They then show a green lock and every request through them is encrypted in this browser.",
      step_test:
        "Test a key again against the models it is bound to. A key that answers the sealed test is marked green; an untested or failed key is not.",
    },
    message_timestamps: {
      title: "Show message timestamps",
      step1: "Open your user settings.",
      step2: "Choose the Chat tab.",
      step3:
        "In the Messages section, turn on Show message timestamps to see when each message was sent.",
    },
    rendering: {
      title: "Configure rendering",
      step1: "Open your user settings.",
      step2: "Choose the Chat tab.",
      step3:
        "Enable Typst or LaTeX rendering. HTML rendering and external references are configured here too.",
    },
    reasoning_streaming: {
      title: "Follow the reasoning process",
      step1: "Open your user settings.",
      step2: "Choose the Chat tab.",
      step3:
        "The option is enabled by default. Keep it on to see a moving dot while the model reasons. Click the header to open the reasoning while it is streaming, or turn the option off if you prefer the box to open automatically.",
    },
    document_conversion: {
      title: "Choose document conversion",
      step1: "Open your user settings.",
      step2: "Choose the Chat tab.",
      step3: "Select Server only, Browser only, or By choice.",
    },
    data_management: {
      title: "Manage your data",
      step1: "Open your user settings.",
      step2: "Choose the Data tab.",
      step3:
        "Export local data or clear chats, memories, settings, and attachments.",
    },
    sync_setup: {
      title: "Encrypted server synchronization",
      step1: "Open your user settings.",
      step2: "Choose the Data tab.",
      subtab: "Open the Server synchronization section.",
      step3:
        "The encrypted server synchronization keeps settings, conversations, workspaces and agents in step across your devices. Everything is encrypted in this browser before it is uploaded, and the passphrase is never stored.",
      step4:
        "Switch the server synchronization on, then create it with a passphrase you can remember, or unlock the copy another device already created for this account. Once it is open, you can add a passkey on this device so a reload does not ask for the passphrase again.",
    },
    backup_create: {
      title: "Create an encrypted backup",
      step1: "Open your user settings.",
      step2: "Choose the Data tab.",
      subtab: "Open the Encrypted backup section.",
      step3:
        "Under Encrypted backup, one file carries all chats, topics, settings, workspaces and agents. It is encrypted in this browser and stamped with the date and time.",
      step4:
        "Create it with a passphrase you can remember. The same passphrase restores the file later; matching items are overwritten and nothing is deleted.",
    },
    backup_restore: {
      title: "Restore an encrypted backup",
      step1: "Open your user settings.",
      step2: "Choose the Data tab.",
      subtab: "Open the Encrypted backup section.",
      step3:
        "Choose the backup file and type the passphrase it was created with. Confirm that matching items may be overwritten, then restore: items with the same id are replaced, new ones are added, and nothing is deleted.",
    },
    language_picker: {
      title: "Change the language",
      step1:
        "Open the language menu in the footer. English and German switch the interface immediately; Automatic follows your browser language again.",
    },
    pwa_install: {
      title: "Install the app",
      step1:
        "Use the install button in the footer to open your browser's installation dialog. The app then starts in its own window, without the address bar.",
    },
    bug_report: {
      title: "Report a problem",
      step1:
        "Open the bug report from the footer: choose a type, describe what happened and attach a screenshot if it helps.",
    },
    dark_mode: {
      title: "Switch theme",
      step1: "Use the theme toggle in the footer to switch between light and dark mode.",
    },
    brand_consent: {
      title: "Review your consents",
      step1: "Open your user settings.",
      step2: "Choose the Privacy tab, then its consents section.",
      step3:
        "Change the voluntary consents here; the terms of use and privacy links sit below the switches.",
    },
    feedback: {
      title: "Send feedback",
      step1:
        "Use the feedback buttons under an assistant message to rate an answer. A changed conversation is also sent to the feedback service for analysis while chat transcripts are on; a deployment that asks for chat-content consent collects it in Privacy → Consents first.",
      step2:
        "Under Profile → Feedback you can switch answer ratings and chat transcripts on or off. Transcripts are sent as only the new messages, which the feedback service appends to the chat it already holds; switched off, a rating carries no chat text, only the thumbs value and your comment.",
      step3:
        "The same section lists everything this account sent, and deletes it again.",
    },
    speech_output: {
      title: "Read answers aloud",
      step1:
        "Click the speaker icon under an assistant message when the speech module is enabled.",
    },
    meta_chat_catalogs: {
      title: "Find tutorials and settings in Meta chat",
      step1: "Browse all available tutorials and replay completed ones.",
      step2: "Browse complete workflows that combine several features. The Meta chat can also start either option for you.",
      step3: "You can also ask me to find a tutorial or recommend a persona. For example: “Find a tutorial about uploading a file.”",
      step4: "Ask about settings, or ask me to take you to a chat, message, topic, or setting. I can also search your chats for decisions and action items.",
    },
    meta_chat_actions: {
      title: "Rename and organize chats with the Meta chat",
      step1: "Open the Meta chat from the AI icon in the sidebar.",
      step2:
        "Ask it to rename a chat or move it to another topic. For example: “Rename ‘Pricing discussion’ to ‘Pricing strategy’.”",
      step3:
        "Review the proposed changes and click Accept changes. Nothing is applied before you accept.",
    },
    meta_chat_search: {
      title: "Search message contents with the Meta chat",
      step1: "Open the Meta chat from the AI icon in the sidebar.",
      step2:
        "Ask it to find something from your chats, for example: “Find where we decided the pricing model” or “What are the action items?”",
      step3:
        "Click a cited message to jump to the exact message and highlight it.",
    },
    meta_chat_pins: {
      title: "Pin chats, topics, workspaces and agents with the Meta chat",
      step1: "Open the Meta chat from the AI icon in the sidebar.",
      step2:
        "Ask it to pin or unpin a chat, topic, workspace or agent, for example: “Pin the Pricing discussion chat” or “Unpin the Research topic.”",
      step3:
        "Review the proposed pin change and click Accept changes. Nothing is applied before you accept.",
    },
    meta_chat_navigation: {
      title: "Navigate and search with the Meta chat",
      step1: "Open the Meta chat from the AI icon in the sidebar.",
      step2:
        "Ask it to take you somewhere, for example: “Take me to chat settings” or “Open the chat about pricing.”",
      step3:
        "Ask it to search your chats, for example: “Find where we decided the pricing model” or “What are the action items?”. Click a cited message to jump to it.",
    },
    meta_chat_agents: {
      title: "Work with agents from the Meta chat",
      step1: "Open the Meta chat from the AI icon in the sidebar.",
      step2: "Ask for agent status or history, for example: “Check all agents and show recent files.”",
      step3: "Ask it to fetch a file, for example: “Show random.png from Research agent,” or review a prompt/interrupt proposal before accepting.",
    },
    meta_chat_workspaces: {
      title: "Attach workspaces from the Meta chat",
      step1: "Open the Meta chat from the AI icon in the sidebar.",
      step2: "Ask it to list workspaces and attach one, for example: “Attach Research workspace to agent 1.”",
      step3: "Review the workspace-link proposal and click Accept changes.",
    },
    meta_chat_changes: {
      title: "Use the What's New panel",
      step1:
        "Open the Meta chat from the AI icon in the sidebar. The What's New panel sits next to the conversation.",
      step2:
        "Hover the info icon next to “What's New” to read what the panel reports: chats, topics, memories, agents, sessions and files changed since the last check.",
      step3:
        "Click Check now to refresh the report. The timestamp below shows the date and time of the last check, and the links in the report open the changed chat, session or file.",
    },
    meta_chat_digest: {
      title: "Get a what's-new digest",
      step1: "Open the Meta chat from the AI icon in the sidebar.",
      step2: "The banner shows when the last check ran. It is updated after each what's-new answer.",
      step3: "Ask “What's new?” to see changed chats, new topics and memories, agent status across all sessions and subagents, new or changed sessions, and recently modified agent files.",
    },
    meta_chat_mcp: {
      title: "Manage MCP servers from the Meta chat",
      step1: "Open the MCP Servers section in the sidebar (choose Intermediate or Advanced under Settings → Experience if it is hidden) or add a server there.",
      step2: "Return to the Meta chat from the AI icon.",
      step3: "Ask it to test servers, list their tools, or add/update/remove one. Sidebar changes require Accept.",
    },
    meta_chat_usage: {
      title: "Use the Meta chat",
      step1:
        "Click the AI icon in the sidebar to open the Meta chat. Ask it about features or where a chat is.",
    },
  },
  use_cases: {
    common: {
      start_new_chat: "Start a new chat for this workflow.",
    },
    catalog: {
      open: "Browse use cases",
      close: "Hide use cases",
      search: "Search use cases",
      hide_completed: "Hide completed",
      completed_successfully: "Completed successfully",
      empty: "No use cases found.",
      walk_through_again: "Walk me through again",
      start_walkthrough: "Walk me through",
      show_tutorial: "Show tutorial",
    },
    categories: {
      research: "Research",
      organize: "Organize",
      create: "Create",
      workflows: "Workflows",
    },
    analyze_paper: {
      title: "Analyze a research paper",
      description: "Upload a PDF, process it, then ask questions about its content.",
      step1: "Attach the paper with the paperclip.",
      step2: "Process the PDF in the browser or on the server.",
      step3: "Ask: “What are the references?”",
      step4: "Ask: “Summarize the methodology and main findings.”",
    },
    web_research: {
      title: "Research current information",
      description: "Enable Web Search, then ask a question that needs up-to-date sources.",
      step1: "Open GWDG Tools from the prompt box.",
      step2: "Enable tools and select Web Search.",
      step3: "Ask about a recent development and mention that you need current sources.",
      step4: "Follow the cited sources in the answer and ask follow-up questions.",
    },
    rag_documents: {
      title: "Answer questions from your own documents",
      description: "Use Arcana (RAG) to answer from a document collection you control.",
      step1: "Open GWDG Tools from the prompt box.",
      step2: "Enable tools and select Arcana Tools.",
      step3: "Add a collection: the owner in the first field, its Arcana name in the second.",
      step4: "Ask: “What does our internal policy say about this?”",
      step5: "Ask: “Which document supports this answer?”",
      step6:
        "Narrow it down with a tag: “Search only the files tagged finance and tell me the budget.” The agent passes the tag to the service instead of searching the whole collection.",
    },
    organize_topics: {
      title: "Organize chats by project",
      description: "Create topics and group related chats so a project stays together.",
      step1: "Create a topic such as “Thesis” or “Client work”.",
      step2: "Drag related chats into the topic, or group the sidebar by topic.",
    },
    find_chat: {
      title: "Find an old chat",
      description: "Search chat titles or ask the Meta chat where a conversation is.",
      step1: "Search the sidebar for part of the title.",
      step2: "Or ask: “Where is my chat about the paper analysis?”",
    },
    summarize_chat: {
      title: "Turn a long chat into notes",
      description: "Create a new conversation containing a summary of a long chat for your notes.",
      step1: "Open the conversation menu in the sidebar.",
      step2: "Choose Summarize and review the result.",
      step3: "Export the chat if you need a file for your notes.",
    },
    generate_image: {
      title: "Create an image for a slide",
      description: "Enable Image Generation and describe the visual you need.",
      step1: "Open Tools and enable Image Generation.",
      step2: "Ask: “Create a clean diagram of a three-stage research workflow.”",
      step3: "Refine the prompt until the image fits your slide.",
    },
    share_setup: {
      title: "Share a reusable setup",
      description: "Share the system prompt, model, and settings as a link.",
      step1: "Open conversation settings and choose Share.",
      step2: "Send the copied link to a colleague who needs the same setup.",
    },
    compare_models: {
      title: "Compare two models",
      description: "Fork a conversation, change the model, and ask the same question.",
      step1: "Fork the conversation from the message you want to compare.",
      step2: "Select a different model.",
      step3: "Send the same prompt and compare the two answers.",
    },
    local_conversion: {
      title: "Keep document conversion local",
      description: "Convert PDFs and DOCX files in the browser instead of on the server.",
      step1: "Open Chat preferences in user settings.",
      step2: "Choose Browser only under Document conversion.",
      step3: "Attach a PDF or DOCX file.",
      step4: "Process the file from the attachment card.",
    },
    memories: {
      title: "Remember preferences across chats",
      description: "Save context and preferences in memories so future chats can recall them.",
      step1: "Open user settings and add a memory.",
      step2: "Enable Recall or Learn for the conversations where it should be used.",
      step3: "Ask: “What do you remember about my preferences?”",
    },
    read_aloud: {
      title: "Listen to an answer",
      description: "Use the speech button to have an assistant answer read aloud.",
      step1: "Click the speaker icon under an assistant message.",
      step2: "Use the stop button to end playback at any time.",
    },
    backup_migration: {
      title: "Move your chats to a new device",
      description:
        "Carry chats, topics, settings, workspaces and agents to another browser with one encrypted backup file.",
      step1:
        "Create the backup under Encrypted backup, with a passphrase you can remember.",
      step2: "Copy the downloaded file to the other device or browser.",
      step3:
        "Restore it there with the same passphrase. Matching items are overwritten, new ones are added, and nothing is deleted.",
    },
  },
  // Chat settings
  settings: {
    memory_mode: {
      label: "Memories",
      description: "Choose how this conversation uses your saved memories.",
      help_label: "Learn about memories",
      default_group_name: "Default",
      group_label: "Memory group",
      group_default: "Default ({{group}})",
      group_workspace_default: "Workspace {{workspace}} ({{group}})",
      group_workspace_hint:
        "This chat follows the memory group of workspace “{{workspace}}” ({{group}}). Pick a group above to override it for this chat.",
      group_topic_default: "Topic {{topic}} ({{group}})",
      group_topic_hint:
        "This chat follows the memory group of topic “{{topic}}” ({{group}}). Pick a group above to override it for this chat.",
      options: {
        default: {
          label: "Default",
          description:
            "Use the global memory preference (currently {{mode}}).",
        },
        none: {
          label: "Off",
          description: "Do not use saved memories in this conversation.",
        },
        recall: {
          label: "Recall",
          description:
            "Use saved memories to personalize responses in this conversation.",
        },
        learn: {
          label: "Learn",
          description:
            "Use saved memories and learn new details from this conversation.",
        },
      },
    },
    tools_enabled: "Tools are enabled",
    tools_disabled: "Tools are disabled",
    label_agentic_mode: "Agentic mode",
    agentic_mode_on: "Agentic mode is on",
    agentic_mode_off: "Agentic mode is off",
    agentic_mode_hint:
      "Runs the pi agent. When off, the same tools run through the plain chat path.",
    agentic_mode_fixed_at:
      "Agentic mode is on from Intermediate. Choose the Advanced level to switch it off.",
    web_search_enabled: "Web search is enabled",
    web_search_disabled: "Web search is disabled",
    close_panel: "Close Settings",
    system_prompt_placeholder: "Enter the system prompt here",
    reasoning_effort: {
      title: "Reasoning",
      subtitle: "Configure the reasoning effort",
      options: {
          none: {
            label: "Off",
            description: "Reasoning is switched off",
          },
          off: {
            label: "Off",
            description: "Reasoning is switched off",
          },
          on: {
            label: "On",
            description: "Reasoning is switched on",
          },
          minimal: {
            label: "Minimal",
            description: "Minimal reasoning effort",
          },
          low: {
            label: "Low",
            description: "Low reasoning effort",
          },
          medium: {
            label: "Medium",
            description:
              "Medium reasoning effort",
          },
          high: {
            label: "High",
            description:
              "High reasoning effort",
          },
          xhigh: {
            label: "High+",
            description:
              "High reasoning effort",
          },
          max: {
            label: "Max",
            description:
              "Maximum reasoning effort",
          }
        },
    },
    audio_title: "Voice output",
    audio_description: "Voice and language for speech mode and read-aloud.",
    audio_unavailable: "Speech output is not configured.",
    label_audio_voice: "Voice",
    label_audio_language: "Language",
    audio_option_auto: "Automatic",
    audio_language_english: "English",
    audio_language_german: "German",
    audio_preview: "Preview voice",
    audio_preview_stop: "Stop preview",
    audio_sample_text_en: "Hi, this is how I sound in a conversation.",
    audio_sample_text_de: "Hallo, so klinge ich in einem Gespräch.",
    audio_voice_af_bella: "Bella — US English, female",
    audio_voice_af_nicole: "Nicole — US English, female",
    audio_voice_af_sarah: "Sarah — US English, female",
    audio_voice_am_adam: "Adam — US English, male",
    audio_voice_am_michael: "Michael — US English, male",
    audio_voice_bf_emma: "Emma — UK English, female",
    audio_voice_bm_george: "George — UK English, male",
    audio_voice_bm_lewis: "Lewis — UK English, male",
    reset_default: "Reset default",
    default: "Default",
    tools_title: "GWDG Tools",
    tools_enable_all: "Enable all",
    tools_disable_all: "Disable all",
    tools_enable_to_configure: "Turn this tool on to configure it.",
    tool_details: "{{name}} settings",
    chat_settings: "Chat settings",
    label_web_search: "Web Search",
    label_image_generation: "Image Generation",
    label_image_modification: "Image Modification",
    label_image_analysis: "Analyze images",
    label_audio_generation: "Audio Generation",
    label_arcana_tools: "Arcana Tools",
    label_arcana: "Arcana",
    arcana_legacy_badge: "Legacy",
    arcana_legacy_notice:
      "Legacy: this row sends a single collection id with the request and lets the server run the retrieval. The chat's collections and the tools that read them now live under Arcana Tools.",
    label_mcp_server: "MCP Server",
    label_write_access: "Allow write",
    label_browser_storage: "Browser storage",
    label_create_docx: "Word document",
    tools_requires_browser_storage: "Enable browser storage or share a local folder first",
    tools_requires_workspace: "Attach a workspace first",
    tools_agent_unavailable: "Not available in agent mode",
    label_tool_limit: "Limit tool calls per response",
    tool_limit_hint: "Maximum tool invocations per response; calls made together count once",
    tools_agent_external: "This model runs without tools",
    model_no_tools_warning:
      "This model does not support tools. The chat runs without file access, web search, or MCP tools.",
    placeholder_arcana_id: "Arcana id",
    arcana_in_use: "Arcanas this chat uses",
    arcana_in_use_tool: "Arcana tool",
    arcana_in_use_readonly: "Read-only tools",
    arcana_in_use_remove: "Remove {{name}}",
    arcana_add_title: "Add an Arcana",
    arcana_add_owner_placeholder: "owner, e.g. alice",
    arcana_add_name_placeholder: "arcana, e.g. papers",
    arcana_add_button: "Add",
    arcana_invalid_ref: "Enter the owner and the Arcana name, e.g. alice and papers.",
    arcana_already_added: "This Arcana is already in the chat.",
    placeholder_mcp_url: "http://localhost:3000/mcp",
    placeholder_mcp_auth: "Authorization header (optional)",
    mcp_add: "Add MCP server",
    mcp_remove: "Remove server",
    mcp_test: "Test the server by establishing a direct connection from your computer",
    mcp_test_success: "{{name}} is reachable ({{count}} tools).",
    mcp_test_failed: "MCP test failed: {{error}}",
    mcp_test_invalid_url: "Enter a valid MCP server URL first.",
    mcp_toggle: "Use this server",
  },

  // Conversation
  conversation: {
    meta_tokens: "tokens",
    meta_cost: "cost",
    local_tools: "Browser & local tools",
    mount_folder: "Share local folder",
    folder_mounted: "Folder available to the assistant at {{path}}",
    tool_failed: "failed",
    codemode_running: "Running code…",
    codemode_output: "Code output",
    close_chat: "Close chat",
    data_classification: {
      title: "Data classification",
      confidential: "Confidential data",
      public: "Public data",
      confidential_hint:
        "All options that could send data to external services are disabled.",
      public_hint: "External model and tools may be used.",
      fix: "Set safe settings",
      fix_hint:
        "Turn off external model, web search and MCP so this chat can be sent.",
      model_locked:
        "Confidential data: only non-external models are offered.",
      confidential_switch_warning:
        "This cannot be undone for this chat.",
      public_locked:
        "Once a chat is confidential it stays confidential, so earlier messages are never sent outside the boundary again.",
      locked: "This deployment fixes the data classification.",
      send_blocked:
        "Confidential data: turn off external options before sending.",
      send_blocked_short: "Not allowed with confidential data",
      no_safe_model:
        "No non-external model is available on this deployment.",
    },
    speech_mode_title: "Voice conversation",
    speech_mode_button: "Start voice conversation",
    speech_mode_close: "Close voice conversation",
    speech_mode_listening: "Listening",
    speech_mode_capturing: "I'm listening",
    speech_mode_thinking: "Thinking",
    speech_mode_speaking: "Speaking",
    speech_mode_error: "Voice mode needs attention",
    speech_mode_hint_listening: "Speak naturally. I'll send your message when you pause.",
    speech_mode_hint_capturing: "Pause when you're done, or send now.",
    speech_mode_hint_interrupt: "Start talking at any time to interrupt.",
    speech_mode_hint_error: "Check microphone access and try again.",
    speech_mode_hint_start: "Microphone is live",
    speech_mode_send_now: "Send now",
    speech_mode_interrupt: "Interrupt",
    speech_mode_retry: "Try again",
    speech_mode_didnt_catch: "I didn't catch that. Please try again.",
    speech_mode_output_unavailable: "Speech output is unavailable, but the reply is in the chat.",
    speech_mode_error_insecure: "Microphone access requires HTTPS or localhost.",
    speech_mode_error_permission: "Microphone permission was denied. Allow access and try again.",
    speech_mode_error_no_microphone: "No microphone was found.",
    speech_mode_error_microphone: "The microphone could not be started.",
    speech_mode_error_timeout: "The response took too long. Please try again.",
    speech_mode_error_conversation: "This conversation is no longer available.",
    prompt: {
      placeholder: "Ask me",
      attach: "Attach File",
      attach_device: "From device",
      attach_workspace: "From workspace",
      attach_media: "Attach Media",
      attachments: "Attachments",
      clear_attachments: "Clear all",
    },
    attachment: {
      image_unsupported: "Switch model to process image",
      audio_unsupported: "Switch model to process audio",
      file_unsupported: "Switch model to process {{filetype}}",
      unprocessed: "Unprocessed file",
      transcript_of: "Transcript of {{name}}",
      converting: "Converting…",
      transcribing: "Transcribing…",
      process_browser: "Process (browser)",
      process_server: "Process (server)",
      must_process: "File must be processed",
      optional_process: "Optional: convert to text",
    },
    reasoning: "Reasoning Process",
    code: "Code",
    code_lines: "{{count}} lines",
    show_code: "Show code",
    hide_code: "Hide code",
    copy_reasoning: "Copy reasoning process",
    reasoning_streaming: "Reasoning in progress",
    reasoning_streaming_label: "Thinking",
    reasoning_received_words_one: "{{count}} word received",
    reasoning_received_words_other: "{{count}} words received",
    action: "Action",
    download_rendered: "Download rendered document",
    html_block: {
      render: "Render HTML",
      show_code: "Show code",
    },
    typst_block: {
      render: "Render as Typst",
      show_code: "Show code",
    },
    graphviz_block: {
      render: "Render as Graphviz",
      show_code: "Show code",
    },
    vega_block: {
      render: "Render as Vega-Lite",
      show_code: "Show code",
    },
    chartjs_block: {
      render: "Render as Chart.js",
      show_code: "Show code",
    },
    latex_block: {
      render: "Render as LaTeX",
      show_code: "Show code",
    },
    sources: "Sources and References",
    references: "References",
    empty_message: "Your conversations are never stored on our servers",
    fork_empty: "No messages found to copy.",
    fork_created: "New conversation created.",
    fork_failed: "Conversation could not be copied.",
    untitled: "Untitled Chat",
  },
  // Footer
  footer: {
    sitemap: "Sitemap",
    help: "Help",
    offline_notice:
      "You are offline. Learning pages, course material and the local quiz keep working; adaptive recommendations and teaching analytics need the progress service.",
    imprint: "Imprint",
    terms: "Terms of Use",
    docs: "Docs",
    privacy: "Data Privacy",
    faq: "FAQ",
    contact: "Contact Us",
    about: "About",
    copyright: "{{year}} GWDG  ©  All Rights Reserved",
    iso_certified: "ISO 27001 Certified",
  },
  // User Settings Modal
  user_settings: {
    title: "User Profile Settings",
    search: {
      label: "Search settings",
      placeholder: "Search settings",
      clear: "Clear search",
      results_label: "Setting results",
      no_results: "No setting matches “{{query}}”.",
      hidden_at_level: "From {{level}}",
      level_hint:
        "This part of the settings is hidden at your experience level ({{level}}). Change the level in Experience to show it again.",
    },
    tabs: {
      navigation_label: "Profile settings sections",
      profile: {
        label: "Profile",
        title: "Profile",
        description: "Review your account details.",
      },
      usage: {
        label: "Usage",
      },
      advanced: {
        label: "Experience",
        title: "Experience",
        description:
          "Choose how much of the product is visible and which areas you may edit. Integration areas appear from Intermediate and stay read-only until you allow editing.",
      },
      chat: {
        label: "Chat",
        title: "Chat preferences",
        description:
          "Choose defaults that apply to every conversation on this device.",
      },
      privacy: {
        label: "Privacy",
        title: "Privacy",
        description:
          "Control the data-protection options for your chats and review the voluntary consents of this service.",
      },
      memories: {
        label: "Memories",
        title: "Saved memories",
        description: "Review and manage details Chat AI has learned.",
      },
      encryption: {
        label: "Encryption",
        title: "End-to-end encryption",
        description:
          "Manage the public keys of encryption-capable models and choose which models use them.",
      },
      data: {
        label: "Data",
        title: "Data",
        description:
          "Manage local data, download an encrypted backup, and keep your devices in step with encrypted server synchronization.",
      },
    },
    profile: {
      sections: {
        label: "Profile sections",
        user: "User",
        institution: "Institution",
        feedback: "Feedback",
        consents: "Consents",
      },
      feedback: {
        label: "Feedback sent from this account",
        description:
          "See the ratings, reports and conversations this account sent to the feedback service, and delete them.",
        open: "View collected feedback",
        modal_title: "Collected feedback",
        modal_intro:
          "Everything this account sent to the feedback service, newest first. Only your own submissions are listed.",
        loading: "Loading feedback…",
        load_failed: "The feedback could not be loaded.",
        retry: "Try again",
        empty: "This account has not sent any feedback yet.",
        count: "{{count}} entries",
        kind_report: "Report",
        kind_rating: "Rating",
        type_bug: "Bug",
        type_feedback: "Feedback",
        type_accessibility: "Accessibility",
        type_other: "Other",
        rating_up: "Thumbs up",
        rating_down: "Thumbs down",
        delete_all: "Delete all feedback",
        delete_confirm:
          "Delete all {{count}} entries? Ratings, reports and the conversations sent for analysis are removed permanently.",
        delete_confirm_action: "Delete permanently",
        deleting: "Deleting…",
        deleted: "Deleted {{count}} entries.",
        delete_failed: "The feedback could not be deleted: {{error}}",
      },
    },
    account: {
      username: "Username",
      email: "Email address",
      institute: {
        title: "Institution",
        description:
          "This Chat AI installation is provided by your institution, which may narrow the options available here.",
        limitations: "Limitations for this institution",
        links: "Links",
        contact: "Contact",
        model: "Model choice",
        model_fixed: "Fixed to {{model}}",
        model_allowed: "Limited to {{models}}",
        modules_label: "Disabled modules",
        features_label: "Disabled features",
        external_label: "Blocked external communication",
        locks_label: "Fixed settings",
        ui_label: "Hidden controls",
        modules: {
          tools: "Tools",
          feedback: "Feedback",
          choices: "Follow-up suggestions",
          agent: "Browser agent",
          agents: "Agents",
          arcanas: "Arcana Tools",
          speech: "Speech output",
          sync: "Server synchronization",
        },
        features: {
          meta_chat: "Meta chat",
          workspaces: "Workspaces",
          mcp_servers: "MCP servers",
          e2ee: "End-to-end encryption",
          tutorials: "Tutorials",
          import_git: "Cloning Git repositories",
        },
        external: {
          web_search: "Web search",
          external_models: "External models",
          mcp: "MCP servers",
          external_references: "External references in rendered content",
        },
        locks: {
          model: "Model choice",
          tools: "GWDG Tools",
          chat_settings: "Chat settings",
          html_rendering: "HTML rendering",
        },
        ui: {
          model_selector: "Model name",
          external_warning: "Data-safety warning",
        },
      },
    },
    usage: {
      title: "Usage",
      description:
        "Monitor your monthly usage and organization budget usage.",
      empty: "No usage limits are recorded for this account.",
      expand: "Show details",
      monthly: "Monthly",
      total: "Total",
      personal: "Personal",
      organization: "Organization",
      personal_monthly: "Personal monthly",
      personal_total: "Personal total",
      organization_monthly: "Organization monthly",
      organization_total: "Organization total",
      resets_at: "Resets {{time}}",
      rate_limits: {
        "10s": "10 s",
        hourly: "Hourly",
        daily: "Daily",
        monthly: "Monthly",
      },
      sections: {
        budget: "Budget",
        rate_limits: "Rate limits",
        requests: "Requests",
      },
      scopes: {
        external: "External",
        internal: "Internal",
      },
    },
    monthly_usage: "Monthly Usage",
    total_usage: "Total Usage",
    org_usage: "Organization Budget Usage",
    org_total_usage: "Organization Total Usage",
    sidebar_usage: {
      label: "Show usage in sidebar",
      description: "Keep your current usage visible while chatting.",
    },
    experience: {
      title: "Experience settings",
      description:
        "Choose how much of the product is visible. Integration areas appear from Intermediate and stay read-only until you allow editing.",
      capped: "Your institution caps the experience level at {{level}}.",
      manage_title: "Advanced features",
      manage_description:
        "Edit switches only affect areas that are visible. Turning one off makes that area read-only; it never deletes anything.",
      manage_role_restricted: "Your course role keeps this area read-only.",
      manage_brand_restricted: "Your institution does not allow editing this area.",
      manage_from_advanced:
        "Editing Arcanas and Agents, and managing MCP servers, starts at Advanced. Intermediate is read-only.",
      ui_title: "Visible interface",
      ui_description:
        "Hide parts of the interface you do not use. This only removes them from your view; it never removes data or changes permissions.",
      ui_reset: "Show all again",
      model_locked: "The model selector is hidden in your interface.",
      compare_levels: "Compare levels",
      read_only_until_advanced: "Read-only until Advanced",
      open_settings: "Open experience level",
      ui: {
        workspaces: "Workspaces section",
        arcanas: "Arcanas section",
        mcp_servers: "MCP servers section",
        agents: "Agents section",
        tools: "Tools button",
        model_selector: "Model selector",
        files: "Chat files panel",
        pinned: "Pinned section",
      },
      levels: {
        beginner: {
          label: "Beginner",
          description: "Chats and topics only; advanced settings stay hidden.",
        },
        intermediate: {
          label: "Intermediate",
          description:
            "Adds workspaces, rendering, encryption and read-only Arcanas and MCP servers.",
        },
        advanced: {
          label: "Advanced",
          description:
            "Adds Agents, editing switches, the Agentic toggle, temperature and the interface choices.",
        },
      },
      manage: {
        arcanas: {
          label: "Allow editing Arcanas",
          description: "Upload, delete, share and tag collections.",
        },
        mcp_servers: {
          label: "Allow configuring MCP servers",
          description: "Add, edit, sign in to or remove servers.",
        },
        agents: {
          label: "Allow adding and editing agents",
          description: "Add a server, edit its settings or remove it.",
        },
      },
    },
    chat_preferences: {
      title: "Chat preferences",
      description:
        "These preferences apply to every conversation on this device.",
      memory: {
        label: "Memory",
        description: "Choose how Chat AI uses your saved memories.",
        help_label: "Learn about memory",
        options: {
          none: {
            label: "None",
            description: "Do not use saved memories in responses.",
          },
          recall: {
            label: "Recall",
            description: "Use saved memories to personalize responses.",
          },
          learn: {
            label: "Learn",
            description:
              "Use saved memories and learn relevant new details.",
          },
        },
      },
      suggestions: {
        label: "Suggest follow-up prompts",
        description: "Show suggested ways to continue after each response.",
        title_once: {
          label: "Set title only on first prompt",
          description:
            "Only generate the conversation title once, from the first prompt.",
        },
      },
      summaries: {
        label: "Show summaries on hover",
        description:
          "Generate a short summary when you switch away from a chat, then show it when hovering over that chat in the sidebar.",
      },
      mcp_tools: {
        label: "MCP tool calls in chats",
        description:
          "Choose whether the assistant may call tools of the MCP servers you added. The app's own file, workspace and agent tools are not affected.",
        note: "This setting only covers your MCP servers; Chat AI's own read, write and workspace tools are always available.",
        options: {
          ask: {
            label: "Ask",
            description:
              "Ask before each MCP tool call. You can allow a tool for the current chat.",
          },
          always: {
            label: "Always",
            description:
              "Run MCP tools without asking. Only use this with servers you trust.",
          },
          never: {
            label: "Never",
            description:
              "Do not offer tools of your MCP servers in chats. The app's own tools stay available.",
          },
        },
      },
      messages: {
        timestamps: {
          label: "Show message timestamps",
          description:
            "Display the date and time each message was sent below the message.",
        },
      },
      data_classification: {
        label: "Show the data classification switch",
        description:
          "Show the confidential/public data switch at the top of every chat. The deployment or brand decides whether the switch exists and whether it can be changed. A chat that is already confidential always keeps its switch visible.",
      },
      feedback: {
        label: "Send answer feedback to the operator",
        description:
          "Show thumbs up/down under each answer. The operator's feedback service stores the rating and your comment; while chat transcripts are on below, it also receives the last two turns of the chat. Turning this off removes the buttons and stops transcript sending. Confidential chats never send feedback.",
        transcript: {
          label: "Send chat transcripts",
          description:
            "Send the chat for analysis whenever it changes, as only the new messages, which the feedback service appends to the stored conversation. Turned off, ratings carry no chat text: only the thumbs value and your comment are sent.",
          consent_required:
            "Chat transcripts need the \"Contents of chats and documents\" consent. Grant it under Privacy → Consents first.",
        },
      },
      submission: {
        label: "Send message with",
        options: {
          enter: {
            label: "Enter",
            description:
              "Enter sends the message. Shift+Enter adds a new line.",
          },
          shift_enter: {
            label: "Shift+Enter",
            description:
              "Shift+Enter sends the message. Enter adds a new line. This is the default on mobile devices.",
          },
        },
      },
      html_render: {
        label: "Render HTML blocks",
        description:
          "Choose how HTML fenced blocks in responses are shown by default.",
        options: {
          render: {
            label: "Render",
            description:
              "Render HTML blocks as live content. You can still switch to code per block.",
          },
          code: {
            label: "Code",
            description:
              "Show HTML blocks as code by default. You can still render them per block.",
          },
          off: {
            label: "Off",
            description:
              "Do not render HTML blocks automatically. They start as code; you can still render them per block.",
          },
        },
        external_references: {
          label: "Load external references",
          description:
            "Allow HTML blocks to load images and links from external hosts. Off by default: when disabled, external references are removed so the browser only contacts this server.",
        },
        sanitization: {
          label: "Sanitization",
          description:
            "Control how strictly HTML blocks are sanitized before being rendered.",
          options: {
            strict: {
              label: "Strict",
              description:
                "Block interactive and scriptable HTML (buttons, forms, iframes, scripts, inline styles). Safest for untrusted content.",
            },
            relaxed: {
              label: "Relaxed",
              description:
                "Allow interactive HTML with JavaScript (buttons, forms, iframes, scripts, inline styles). Warning: model output can execute code — only enable if you trust the source.",
            },
          },
        },
      },
      rendering: {
        label: "Rendering",
      },
      typst: {
        label: "Render Typst blocks",
        description:
          "Choose whether Typst code blocks are rendered by default. You can still render or show code for each block.",
      },
      latex: {
        label: "Render LaTeX blocks",
        description:
          "Choose whether LaTeX code blocks are rendered by default. You can still render or show code for each block.",
      },
      graphviz: {
        label: "Render Graphviz diagrams",
        description:
          "Render ```dot and ```graphviz blocks locally. The first render downloads the Graphviz engine (about 1.4 MB) after your confirmation.",
      },
      vega: {
        label: "Render Vega-Lite charts",
        description:
          "Render ```vega-lite and ```vega blocks locally. External data URLs stay blocked unless external references are enabled.",
      },
      chartjs: {
        label: "Render Chart.js charts",
        description:
          "Render ```chart and ```chartjs blocks locally from a Chart.js JSON configuration.",
      },
      reasoning_streaming: {
        label: "Keep reasoning collapsed while streaming",
        description:
          "Keep the reasoning box closed while the model is streaming and show a small moving activity dot instead. Click the header to open it while streaming, or open it after the response is complete.",
      },
      document_conversion: {
        label: "Document conversion",
        options: {
          server: {
            label: "Server only",
            description:
              "Always process attached PDF and DOCX files on the server.",
          },
          browser: {
            label: "Browser only",
            description:
              "Always process attached PDF and DOCX files locally in your browser.",
          },
          choice: {
            label: "By choice",
            description:
              "Choose per document whether it is processed in the browser or on the server.",
          },
        },
      },
    },
    chat_settings_presets: {
      search_label: "Search saved settings by name",
      search_placeholder: "Search saved settings",
      no_matches: "No saved settings match this name",
      saved_title: "Saved Chat Settings",
      edit_named: "Edit preset",
      model_label: "Model",
      title: "Standard Chat Settings",
      description: "Select a saved set to edit its model, tools and chat settings.",
      standard: "Standard",
      standard_not_set: "No standard saved yet",
      saved_at: "Saved {{date}}",
      named: "Named presets",
      none: "No presets saved yet",
      remove: "Remove",
      delete_named: "Delete preset {{name}}",
      field_label: "Chat settings (load or save)",
      controls_title: "Standard Chat Settings",
      controls_description: "Load or save the current chat settings.",
      load_label: "Chat settings to load",
      load: "Load into this chat",
      loaded: "Settings loaded",
      name_label: "Save chat settings as",
      name_placeholder: "Name",
      save: "Save current settings",
      saved: "Settings saved",
      overwrite: "Overwrite",
      overwrite_confirm: "Overwrite the existing setting \"{{name}}\"?",
    },
    default_model: {
      title: "Default Model",
      current: "Current: {{currentModel}}",
      description: "Select the default model for new chats.",
      list_label: "Available default models",
    },
    timeout: {
      title: "Request Timeout",
      description: "Set how long to wait for AI responses before timing out.",
      seconds: "Timeout (seconds)",
      seconds_short: "sec",
      range: "Range: 5-900 seconds",
    },
    data: {
      title: "Manage Data",
      description:
        "Export a copy of your local data or permanently remove chats, memories, settings, and attachments from this browser.",
      sections: {
        label: "Data sections",
        manage: "Manage data",
        backup: "Encrypted backup",
        sync: "Server synchronization",
      },
      export_success: "Local data exported successfully.",
      export_error: "Local data could not be exported.",
      storage_title: "Browser storage",
      storage_unavailable: "Storage information is not available in this browser.",
      storage_persisted:
        "Persistent storage is enabled. The browser should keep your chats when storage is low.",
      storage_not_persisted:
        "Persistent storage is not enabled. The browser may remove local chats when storage is low or the site is inactive. Export a backup regularly.",
      storage_usage: "Using {{used}} of {{quota}}.",
      storage_request: "Request persistent storage",
      storage_requesting: "Requesting…",
      storage_request_granted:
        "Persistent storage was granted. The browser should keep your chats when storage is low.",
      storage_request_denied:
        "The browser did not make storage persistent. Chrome grants this only to installed apps or sites you use regularly; Firefox may ask for permission. See the browser console for details.",
      storage_request_unsupported:
        "This browser does not support requesting persistent storage.",
      storage_request_failed: "Persistent storage request failed: {{error}}",
      backup: {
        title: "Encrypted backup",
        description:
          "Download one encrypted file of all chats, topics, settings, workspaces and agents, and restore it later with the same passphrase.",
        notice:
          "The backup is encrypted in this browser before it is downloaded. The passphrase is never stored and cannot be recovered; without it the file cannot be opened. Keep the file and the passphrase somewhere safe.",
        create_title: "Create a backup",
        create_description:
          "The file is stamped with the current date and time. Files larger than 8 MB are left out and reported.",
        passphrase: "Passphrase",
        passphrase_confirm: "Repeat passphrase",
        passphrase_hint: "At least {{count}} characters.",
        create_button: "Create and download backup",
        creating: "Creating backup…",
        created: "Backup {{file}} downloaded ({{records}} items).",
        missing_passphrase: "Enter a passphrase.",
        mismatch: "The passphrases do not match.",
        create_error: "The backup could not be created: {{error}}",
        restore_title: "Restore a backup",
        restore_description:
          "Choose a backup file and enter its passphrase. The backup is merged into this browser: items with the same id are overwritten and nothing is deleted.",
        choose_file: "Backup file",
        choose_file_first: "Choose a backup file first.",
        file_summary: "Backup from {{date}} · {{records}} items",
        inspect_error: "This is not a readable Chat AI backup: {{error}}",
        restore_passphrase: "Backup passphrase",
        restore_confirm:
          "I understand that matching chats, topics, workspaces, agents and settings are overwritten.",
        confirm_required: "Confirm that the restore may overwrite matching items.",
        restore_button: "Restore backup",
        restoring: "Restoring…",
        restored: "Backup restored: {{records}} items.",
        restore_error: "The backup could not be restored: {{error}}",
        unknown_namespaces: "Data from a newer version was skipped: {{namespaces}}.",
      },
      sync: {
        title: "Encrypted server synchronization",
        description:
          "Keep conversations, settings, workspaces and agents in step across your devices by storing an encrypted copy on your SAIA filesystem.",
        notice:
          "Everything is encrypted in this browser before it is uploaded. The passphrase never leaves your device, the server cannot read the copy, and without the passphrase the data cannot be recovered. Use a passphrase you can remember and keep it safe.",
        enable_label: "Store an encrypted copy on my SAIA filesystem",
        enable_description:
          "Off by default. Nothing is uploaded until you create or unlock the copy below.",
        create_title: "Create the encrypted copy",
        create_description:
          "The passphrase protects the key that encrypts the archive. Losing it means losing access to the copy.",
        unlock_title: "Unlock the existing copy",
        unlock_description:
          "Another device already created a copy for this account. Enter its passphrase to use it here.",
        passphrase: "Passphrase",
        passphrase_confirm: "Repeat passphrase",
        passphrase_hint: "At least {{count}} characters.",
        create_button: "Create encrypted copy",
        unlock_button: "Unlock",
        checking: "Checking the server…",
        check_again: "Check again",
        exists_hint:
          "A copy already exists. Unlock it, or replace it with a new vault and re-upload everything.",
        replace_warning:
          "Replacing the vault makes every uploaded file unreadable. This device uploads its data again.",
        replace_button: "Replace the vault",
        unlocked_title: "Connected",
        vault: "Vault",
        device: "This device",
        last_sync: "Last sync",
        never: "Not synced yet",
        conflicts: "Conflicts",
        skipped: "Skipped files",
        skipped_hint:
          "Files larger than 8 MB are not uploaded. The chat or workspace keeps a placeholder.",
        conflict_hint:
          "Conflicts keep both versions. A conversation is copied with “ (conflict copy)” in its title.",
        sync_now: "Sync now",
        syncing: "Syncing…",
        lock: "Lock vault",
        auto_label: "Sync automatically",
        auto_description:
          "Runs every five minutes while this tab is open and the vault is unlocked.",
        change_title: "Change the passphrase",
        change_button: "Change passphrase",
        changed: "The passphrase was changed. The archive was not re-encrypted.",
        rotate_title: "Replace the vault",
        rotate_description:
          "Creates a new vault key and a new key derivation salt. Every uploaded file becomes unreadable, then this device uploads its data again. Use this to revoke a device that should no longer read the copy.",
        rotate_button: "Replace vault and re-upload",
        rotated: "The vault was replaced. Run a sync to upload this device again.",
        cleanup: "Clean up remote files",
        cleanup_description:
          "Deletes record revisions and attachments that no device index references any more.",
        cleanup_done: "Removed {{records}} revisions and {{assets}} attachments.",
        disable_hint:
          "Turning the server synchronization off stops syncing and locks the vault. The encrypted files stay on your filesystem until you clean them up or delete them there.",
        passkey_title: "Passkey on this device",
        passkey_description:
          "Keep the vault unlocked across reloads without saving the passphrase. The passkey stores only a wrapped copy of the vault key; the key itself stays in your browser's memory.",
        passkey_add: "Add a passkey",
        passkey_default_label: "Sync vault",
        passkey_label: "Passkey name",
        passkey_label_placeholder: "e.g. Work laptop",
        passkey_enrolled: "Enrolled: {{label}}",
        passkey_forget: "Forget this passkey",
        passkey_unlock: "Unlock with passkey",
        passkey_unlock_hint:
          "Your browser asks for the passkey (fingerprint, face or device PIN) and the vault opens without the passphrase.",
        passkey_session_hint:
          "This session unlocked with a passkey. After a reload it is requested again automatically; your browser may need a click first.",
        passkey_click_hint:
          "Browsers may require a click before showing the passkey prompt.",
        passkey_added:
          "The passkey was added. This device can unlock the vault after a reload.",
        passkey_unlocked: "Unlocked with the passkey.",
        passkey_forgotten:
          "The passkey was forgotten. The passphrase still opens the vault.",
        passkey_unsupported:
          "This browser cannot use passkeys. The passphrase remains the only way to unlock the vault here.",
        onboarding_title: "Keep your chats in step across devices",
        onboarding_intro:
          "Chat AI can keep an encrypted copy of your conversations, topics, settings, workspaces and agents in your SAIA filesystem. Your other devices read that copy, so a chat you start here continues there.",
        onboarding_point_encrypted:
          "Encrypted before upload: everything is encrypted in this browser, the passphrase never leaves your device, and the server cannot read the copy.",
        onboarding_point_passphrase:
          "One passphrase protects the key. Without it the copy cannot be recovered, so use a passphrase you can remember and keep safe (at least {{min}} characters).",
        onboarding_point_passkey:
          "Optional passkey: once the copy is open, a passkey on this device (fingerprint, face or device PIN) opens it again after a reload without asking for the passphrase. Only a wrapped copy of the vault key is stored in this browser.",
        onboarding_point_nothing:
          "Nothing is uploaded until you create the copy, and you can switch the synchronization off whenever you want.",
        onboarding_where:
          "The copy lives in your SAIA filesystem account folder. If another device already created one for this account, unlock that copy instead of creating a second one.",
        onboarding_privacy:
          "The passphrase and the vault key are never stored. The Meta chat cannot read them and cannot create or unlock the copy; that stays in Data settings.",
        onboarding_setup: "Set up synchronization",
        onboarding_existing_title:
          "An encrypted synchronization already exists for this account",
        onboarding_existing_intro:
          "Another device already stores an encrypted copy of your conversations, topics, settings, workspaces and agents in your SAIA filesystem. Set that copy up on this device to read it — you need the passphrase it was created with.",
        onboarding_existing_point_passphrase:
          "Enter the passphrase that copy was created with on the other device. Without it the copy cannot be read here, and there is no recovery.",
        onboarding_existing_point_nothing:
          "Nothing is uploaded from this device until you unlock that copy, and you can switch the synchronization off whenever you want.",
        onboarding_existing_setup: "Set it up on this device",
        onboarding_later: "Not now",
        onboarding_footer:
          "You can find this later in User settings → Data → Server synchronization.",
        missing_passphrase: "Enter the passphrase.",
        mismatch: "The passphrases do not match.",
        session_expired: "The vault was locked. Enter the passphrase again.",
        error: "Sync failed: {{error}}",
      },
    },
    clear_data_button: "Delete All Local Data",
    import_data_button: "Import Data",
    export_data_button: "Export Data",
    memory: {
      title: "User Memories",
      description:
        "Manage your personal memories that help the AI remember important details about you. You currently have {{count}} memories saved.",
      manage: "Manage Memory",
      groups: {
        title: "Memory groups",
        description:
          "Group memories like folders. The default group is used unless a chat selects another group.",
        default_name: "Default",
        default_label: "Default group",
        default_badge: "Default",
        name_placeholder: "New group name",
        add: "Add",
        rename: "Rename group",
        delete: "Delete group",
      },
    },
    logout: "Logout",
  },
  // Import Persona Modal
  persona: {
    selectPersona: "Select Persona",
    browsePersonas: "Browse and import AI personas",
    personas: "Personas",
    back: "Back",
    errorLoading: "Error loading personas",
    retry: "Retry",
    noPersonas: "No personas found in this folder",
    configuration: "Persona configuration",
    folder: "Folder",
    createOwn: "Create Your Own",
    importFromClipboard: "Import from Clipboard",
    importFromClipboardErrorInvalidJson:
      "Failed to import persona from clipboard. No valid JSON found.",
    importFromClipboardErrorInvalidPersona:
      "Failed to import persona from clipboard. Invalid persona data.",
    personaLibrary: "Persona Library",
    categories: "Categories",
    quickImport: "Quick Import",
    selectFolder: "No category selected",
    selectFolderDescription:
      "Select a category from the sidebar to view personas",
    emptyFolder: "This folder is empty",
    workspaceSources: "From workspaces",
    workspace_origin: "From workspace: {{name}}",
    workspaceSourcesEmpty: "In a workspace, create a folder personas/ and place a JSON persona file there with a messages array and optionally title, model and tool settings. It appears here automatically. A workspace or chat AGENTS.md is offered too.",
    categoryCount: "{{folders}} categories • {{files}} personas",
    chat_label: "Persona chat",
    category_label: "Category",
    startChat: "Start chat",
    startChatWith: "Start a chat with {{title}}",
    startingChat: "Starting…",
    startError: "Could not load this persona. Please try again.",
  },
  course: {
    title: "Course",
    help: "Help",
    badge: "Course",
    open_course: "Open course",
    open_named: "Open the course {{title}}",
    banner_label: "Course chat",
    loading: "Loading course…",
    load_error: "The course could not be loaded.",
    load_error_detail: "Details:",
    not_a_course: "This persona is not a course.",
    retry: "Retry",
    chat_error: "The course chat could not be started.",
    start_chat: "Start course chat",
    starting_chat: "Starting…",
    mode_label: "View",
    mode_learn: "Learn",
    mode_review: "Review",
    role_label: "View as",
    role_student: "Student view",
    role_trainer: "Trainer view",
    role_student_hint: "Learning view: skills, quiz and learning pages.",
    tabs_label: "Course sections",
    tab_skills: "Skills",
    tab_tree: "Skill tree",
    tab_path: "Learning path",
    tab_session: "Practice",
    tab_mistakes: "Mistakes",
    tab_quiz: "Quiz",
    tab_lernseiten: "Learning pages",
    tab_material: "Course material",
    tab_analytics: "Analytics",
    tab_skills_review: "Skills (review)",
    tab_quiz_review: "Quiz (review)",
    tab_lernseiten_review: "Learning pages (review)",
    stat_topics: "{{n}} topics",
    stat_skills: "{{n}} skills",
    stat_questions: "{{n}} questions",
    stat_lernseiten: "{{n}} learning pages",
    skills: {
      search: "Search skills",
      empty: "No skills found.",
      questions: "{{n}} questions",
      needs: "Needs: {{names}}",
      lernseite: "Learning page",
      open_lernseite: "Open learning page",
      quiz: "Practise",
      chat: "Ask",
      chat_about: "Ask the course tutor about this skill",
      chat_prompt:
        "Explain the skill “{{name}}” from this course to me.\n\n{{description}}",
      level_unavailable: "No level available",
    },
    learning_review: {
      title: "Learning pages",
      description:
        "Click a learning page to preview it; the columns show how often it was opened and by how many learners.",
      stats_unavailable: "Usage statistics are not available right now.",
      page: "Page",
      material_usage: "Course material usage",
      views_learners: "{{views}} views · {{learners}} learners",
      preview_hint: "Select a learning page to preview it here.",
    },
    gaps: {
      title: "Content gaps",
      description:
        "{{pages}} skills still need a learning page and {{questions}} need a quiz question. Export the list for the course team.",
      export: "Export CSV",
      none: "Every skill has a learning page and at least one question.",
      page: "No learning page",
      questions: "No question",
    },
    planner: {
      title: "Course planner",
      description:
        "Exams and the next steps across all your courses. Stored in this browser; the Course Meta chat reads and writes the same entries.",
      notes: "Note",
      notes_placeholder: "Focus, exam form, open questions…",
      add_exam: "Add an exam",
      exam_title: "Exam or deadline",
      date: "Date",
      add_action: "What's next",
      action_text: "Next step",
      due: "Due",
      course: "Course",
      all_courses: "All courses",
      add: "Add",
      upcoming: "Upcoming",
      empty: "Nothing planned yet.",
      mark_done: "Mark as done",
      remove: "Remove",
      no_date: "no date",
      days_left: "{{n}} days",
      overdue: "{{n}} days overdue",
      exam_row: "Exam: {{title}}",
    },
    meta: {
      title: "Course Meta",
      subtitle: "Plan across all courses",
      banner_description:
        "Ask about all your courses together: what is next, how to fit an exam date, which course needs attention. Enter exams and next steps here or in the planner; everything stays in this browser.",
      open_planner: "Planner",
      no_model: "No model is configured for the course Meta chat.",
      error: "The course Meta chat could not answer.",
      saved: "Course planner updated.",
      suggestion_course_fallback: "my courses",
      suggestion_progress: "What can I already do in {{course}}?",
      suggestion_progress_prompt:
        "What can I already do in {{course}}? Name the skills with my level.",
      suggestion_week: "What is due this week?",
      suggestion_week_prompt:
        "What is due this week across my courses? Use the planner and the deadlines.",
      suggestion_attention: "Which course needs attention?",
      suggestion_attention_prompt:
        "Which of my courses needs attention right now, and what should I do first?",
    },
    plan: {
      goal: "Exam / goal date",
      weekly: "Sessions / week",
      days_left: "{{n}} days to go",
      goal_passed: "Goal date passed",
      continue: "Continue learning",
      last_session: "Last session: {{date}}",
    },
    session: {
      title: "Adaptive practice",
      description:
        "Five questions chosen from your profile: weak and due skills first, then new material.",
      description_skill: "Five questions for {{skill}}, chosen from your profile.",
      close: "Back",
      start: "Start {{n}} questions",
      size: "Questions",
      confidence: "How sure are you?",
      confidence_sure: "Sure",
      confidence_unsure: "Unsure",
      loading: "Choosing the next question…",
      progress: "Question {{current}} of {{total}}",
      next: "Next question",
      finish: "Finish",
      summary: "{{correct}} of {{total}} correct",
      wrong_hint:
        "Wrong answers are in your mistake notebook; retry them from there.",
      again: "Practise again",
      empty: "No question is available for this selection.",
    },
    mistakes: {
      title: "Mistake notebook",
      description:
        "Wrong answers from this browser. Retry them here; resolving a question removes it from the notebook.",
      retry_all: "Retry all ({{n}})",
      retry_due: "Due now ({{n}})",
      due_now: "due now",
      scheduled: "next {{date}}",
      retry_one: "Retry",
      resolve: "Done",
      clear: "Clear notebook",
      empty: "No wrong answers stored. Nice.",
      no_skill: "No skill assigned",
    },
    skill_detail: {
      material_title: "Course material for this skill",
      all_material: "All course material",
      material_loading: "Loading material…",
      material_error: "The material could not be loaded.",
      material_empty: "No material is tagged for this skill yet.",
      focus: "Work on this skill",
    },
    path: {
      title: "Learning path",
      description:
        "Built from your levels and the prerequisite graph: new material after its prerequisites, due reviews first, and a skill you choose yourself.",
      intent_label: "What do you want to do?",
      intent_auto: "Recommendation",
      intent_weak: "Work on weaknesses",
      intent_new: "Learn new",
      intent_strengthen: "Strengthen",
      intent_focus: "Choose a skill",
      choose_skill: "Skill to work on",
      choose_skill_empty: "Choose a skill",
      empty: "Nothing is ready right now. Practise a skill or ask the tutor to explain one.",
      start: "Start",
      details: "Details",
      reason_new: "New skill in {{topic}}; its prerequisites are ready.",
      reason_review_due: "Due for review in {{topic}}.",
      reason_weak: "Strengthen this {{topic}} skill.",
      reason_practice: "Practise this {{topic}} skill.",
      reason_prerequisite: "Prerequisite for your chosen skill.",
      reason_chosen: "Your chosen skill.",
    },
    tree: {
      topic_filter: "Topic",
      all_topics: "All topics",
      legend: "{{nodes}} skills · {{edges}} prerequisites",
      hint: "Select a skill to see its prerequisites and the actions available for it.",
      legend_strong: "Strong",
      legend_progress: "In progress",
      legend_weak: "Needs practice",
      legend_not_started: "Not started",
      show_all: "Show all skills",
      view_tree: "Tree",
      view_list: "List",
      aria_node: "{{name}}, {{level}}",
      unlocked: "{{n}} of {{total}} skills unlocked",
      locked_hint: "{{n}} more unlock at 4/10 in their prerequisites.",
      clear: "Clear selection",
      empty: "This course has no skills to draw yet.",
    },
    quiz: {
      empty: "There are no questions for this filter.",
      filter_label: "Skill:",
      all_skills: "All skills",
      progress: "Question {{current}} of {{total}}",
      question_label: "Answer",
      sample_answer: "Sample answer",
      open_note:
        "Open questions are not graded automatically. Compare your answer with the sample answer.",
      correct: "Correct.",
      incorrect: "Not correct yet.",
      explanation: "Explanation",
      check: "Check",
      show_solution: "Show solution",
      reset: "Reset",
      previous: "Previous",
      next: "Next",
      type_single: "Single answer",
      type_multiple: "Multiple answers",
      type_open: "Open question",
    },
    material_chat: {
      suggestion_progress: "What can I already do?",
      suggestion_progress_prompt:
        "What can I already do in this course? Name the skills with my level.",
      suggestion_next: "What's next?",
      suggestion_next_prompt:
        "What should I learn next in this course, and why?",
      suggestion_explain: "Explain an open topic",
      suggestion_explain_prompt:
        "Explain a topic from this course that I have not mastered yet, in three sentences.",
    },
    quiz_chat: {
      button: "Ask for a quiz question",
      prompt: "Please give me an example quiz question from this course to practise.",
      block_error: "This quiz question could not be loaded.",
      block_missing: "This question is no longer part of the course.",
      block_loading: "Loading quiz question…",
    },
    page_chat: {
      button: "Show a learning page",
      prompt: "Please show me an example learning page from this course.",
      block_loading: "Loading learning page…",
      block_error: "This learning page could not be loaded.",
      block_missing: "This learning page is no longer part of the course.",
    },
    lernseiten: {
      title: "Learning pages",
      description:
        "Interactive explanations that build a skill step by step.",
      empty: "This course has no learning pages yet.",
      loading: "Loading learning page…",
      load_error: "The learning page could not be loaded.",
      belongs_to: "Belongs to: {{name}}",
      unknown_skill: "No skill assigned",
      close: "Close",
      complete: "Mark as read",
      pick: "Pick a learning page above.",
    },
    progress: {
      title: "Competences",
      overall: "Overall level",
      loading: "Loading levels…",
      load_error: "The learning progress could not be loaded.",
      retry: "Reload levels",
      range: "{{min}}–{{max}}",
      not_started: "not started",
      range_label:
        "Competency range {{range}}; {{practiced}} of {{total}} skills practised",
      range_hint:
        "Range of the subskills: {{range}}. {{practiced}} of {{total}} practised.",
      consent_required:
        "Skill levels need your consent to “Contents of chats and documents”. You can grant it in Privacy → Consents; the course works without it.",
    },
    material: {
      title: "Course material",
      description:
        "The files of the Arcanas linked to this course, with their tags. Open a collection to read or download a file.",
      empty: "This course is not linked to any course-material Arcana.",
      loading: "Loading course material…",
      load_error: "The course material could not be loaded.",
      not_available: "This Arcana is not available in the document service.",
      no_files: "This Arcana has no files.",
      no_tags: "No tags",
      open_collection: "Open collection",
      retry: "Reload",
      preview: "Preview file",
      preview_error: "The file could not be opened: {{reason}}",
    },
    analytics: {
      description:
        "Aggregate participation, scoring and question quality from saia-gaia. No learner identities are shown.",
      loading: "Loading course analytics…",
      load_error: "The analytics could not be loaded.",
      retry: "Retry",
      participants: "Participants",
      attempts: "Attempts",
      correct_rate: "Correct",
      average_level: "Average level",
      skills: "Skills",
      heatmap_title: "Topic heatmap",
      heatmap_description:
        "Average level, correct rate and material use per topic; the weakest topics come first.",
      export_csv: "Export CSV",
      score_bands: "Level distribution",
      band: "{{min}}–{{max}}",
      no_participants: "No participation yet.",
      skills_title: "Competencies",
      skills_description:
        "Sorted by weakest average; click a competency to filter its questions.",
      skill: "Competency",
      students: "Learners",
      clear_filter: "Clear filter",
      filter_skill: "Filter questions for {{name}}",
      questions_title: "Question quality",
      questions_description:
        "Correct rate and usage per question. “Too easy”, “too hard” and “good” follow the correct rate; too few answers means no judgement yet.",
      question: "Question",
      served: "Served",
      quality: "Quality",
      quality_filter: "Quality",
      quality_all: "All",
      quality_good: "Good",
      quality_too_easy: "Too easy",
      quality_too_hard: "Too hard",
      quality_insufficient: "Too few answers",
      sort: "Sort",
      sort_quality: "Notable first",
      sort_attempts: "Most used",
      sort_correct: "Lowest correct rate",
      search_questions: "Search questions",
      no_questions: "No questions for this filter.",
      served_attempts: "{{served}} served · {{attempts}} answered",
      correct_answer: "correct",
      answer_distribution: "Where learners click",
      selected_share: "{{count}}× chosen ({{percent}} %)",
      close: "Close",
      practice_skill: "Practise competency",
      small_cohort:
        "Fewer than five learners have participated. Counts are shown, but rates and correlations are withheld to protect individuals.",
      distractor_hint:
        "Answer {{letter}} is the most-chosen wrong option ({{percent}} % of attempts).",
      review_label: "Review",
      review_open: "Open",
      review_ok: "Okay",
      review_rewrite: "Rewrite",
      review_retire: "Retire",
      review_note: "Note for the course team",
      review_save: "Save review",
      review_saved: "Saved",
      material_usage_title: "Learning pages and material usage",
      material_usage_description:
        "How often learners opened a learning page or a course-material file. Only openings are counted, never the content.",
      material_item: "Item",
      material_kind: "Kind",
      material_kind_lernseite: "Learning page",
      material_kind_material: "Course material",
      views: "Views",
      completed: "Completed",
      learners: "Learners",
      last_viewed: "Last viewed",
      no_usage: "No usage recorded yet.",
      correlation_title: "Learning path, material and outcomes",
      correlation_description:
        "Per skill in the traced path order: material usage, quiz results, and the correct rate of learners who viewed its material versus those who did not. The correlation is indicative, not causal.",
      correlation_value: "Material ↔ correct rate: r = {{value}}",
      correlation_not_enough: "Not enough data for a correlation yet",
      path_position: "Path",
      material_views_short: "Views / learners",
      viewer_rate: "With material",
      non_viewer_rate: "Without material",
      lift: "Difference",
    },
    review: {
      description:
        "The review view shows the solutions and the course coverage. It is meant for lecturers, not for practising.",
      coverage: "Coverage",
      skills_with_lernseite: "{{with}} of {{total}} skills have a learning page.",
      questions_by_type:
        "{{single}} single choice, {{multiple}} multiple choice, {{open}} open questions.",
      no_explanations:
        "No question has an explanation, so checking only shows correct/incorrect.",
      missing: "This course has no review view yet.",
      loading: "Loading review view…",
      load_error: "The review view could not be loaded.",
    },
  },
  courses: {
    section_title: "Courses",
    tooltip:
      "Your subscribed courses. Open one to learn with its skills, quiz and learning pages. Use + to subscribe to another course.",
    add: "Subscribe to a course",
    add_empty: "Subscribe to your first course",
    loading: "Loading courses…",
    load_error: "Courses could not be loaded: {{error}}",
    retry: "Retry",
    options: "Course options",
    open: "Open course",
    collapse: "Collapse course",
    expand: "Expand course",
    unsubscribe: "Unsubscribe",
    unsubscribe_warning:
      "Unsubscribing from “{{title}}” deletes every course chat of this course. This cannot be undone.",
    unsubscribe_confirm: "Unsubscribe and delete chats",
    subscribe_title: "Subscribe to a course",
    subscribe_hint:
      "Choose a course from the persona library. It appears in the sidebar and opens on its own course page.",
    search_placeholder: "Search courses",
    subscribe: "Subscribe",
    subscribed: "Subscribed",
    no_results: "No course matches your search.",
    none_available: "No courses are available right now.",
    subscribed_to: "Subscribed to “{{title}}”.",
    unsubscribed_from: "Unsubscribed from “{{title}}”.",
    meta: "Course Meta",
    meta_hint: "Plan across all courses",
  },
  // Memory Modal
  memory: {
    userMemory: "User Memory",
    userMemoryGroup: "User Memory (Group: {{group}})",
    memoryCount_one: "{{count}} memory stored",
    memoryCount_other: "{{count}} memories stored",
    addNew: "Add New Memory",
    add: "Add",
    savedMemories: "Saved Memories",
    deleteAll: "Delete All",
    noMemories: "No memories saved yet.",
    addFirst: "Add your first memory above!",
    save: "Save",
    cancel: "Cancel",
    created: "Created: {{date}}",
    edit: "Edit",
    delete: "Delete",
    clearAllTitle: "Clear All Memories",
    clearAllWarning:
      "Are you sure you want to delete all {{count}} memories? This action cannot be undone and will permanently remove all your saved memories.",
    warningTitle: "Warning",
    warningText:
      "You will lose all personal memories that help the AI understand your preferences and context. Consider exporting them first if needed.",
    dontShowAgain: "Don't show this warning again",
    clearAll: "Clear All Memories ({{count}})",
  },
  // Export Conversation Modal
  export_conversation: {
    title: "Export Options",
    // File format
    json: "JSON file",
    pdf: "PDF file",
    text: "TXT file",
    export: "Export",
    export_settings: "Include model and options",
    export_files: "Include files",
    export_arcana: "Include Arcana details",
    export_mcp_servers: "Include MCP server",
  },
  // Rename Conversation Modal
  rename_conversation: {
    title: "Rename chat",
    enter_name: "Enter chat title",
    alert_empty: "Title is required",
  },
  // Delete Conversation Modal
  delete_conversation: {
    title: "Delete Chat",
    description: "Are you sure you want to delete this chat?",
  },
  // Share Settings Modal
  share_settings: {
    description:
      "This feature creates a shareable link containing your model, system prompt, and settings (including tool configuration). Anyone who opens this link can use the same setup in their own conversations. Your conversation history will not be shared.",
    warn_arcana:
      "Warning: Sharing arcana details may compromise data uploaded in the arcana.",
    warn_mcp:
      "Warning: Sharing an MCP server may route prompts or data to that server when MCP is used.",
  },
  // Help modals
  onboarding: {
    experience: {
      title: "How much would you like to see?",
      intro:
        "Chat AI can stay simple or show workspaces, integrations and editing controls. You can change this at any time from the level icon in the sidebar or Settings → Experience.",
      stay: "Stay at Beginner",
      footer:
        "Your choice only changes what is visible. A deployment or institution can still narrow the options.",
    },
  },
  help: {
    experience: {
      title: "What each experience level shows",
      intro:
        "A level is a view preset. It changes what is visible and which areas may be edited; it never grants access, and a deployment module, brand restriction or course role can still remove an option.",
      beginner_chat: "Chats and topics, without the integration sections.",
      beginner_defaults:
        "Follow-up suggestions and message timestamps start on; the standard memory group is fixed.",
      beginner_hidden:
        "No rendering, encryption, Data, tools, chat files or Agentic mode.",
      intermediate_adds:
        "Adds workspaces, rendering, encryption, Data, tools and the chat file rail.",
      intermediate_readonly:
        "Arcanas and MCP servers are visible but read-only; Agents stay hidden.",
      intermediate_agentic:
        "Agentic mode is on and fixed; temperature and top-p remain hidden.",
      advanced_adds:
        "Adds Agents, the per-area edit switches and the interface visibility list.",
      advanced_edits:
        "Arcanas, MCP servers and Agents become editable again.",
      advanced_sampling:
        "Adds the Agentic toggle, temperature/top-p and the title-once switch.",
      footer:
        "The level only narrows. Service permissions and the deployment's own gates remain authoritative.",
    },
    title: "Help",
    choiceproposer:
      "When enabled, Chat AI suggests relevant follow-up prompts after each response. This preference applies to every conversation on this device.",
    arcana:
      "Arcana is a unique feature of our service that empowers the LLM with specialized knowledge. When you enter a valid Arcana ID and its corresponding key, the LLM gains access to the knowledge contained within that Arcana. This enables the model to generate responses that are more informed and relevant to your needs. Leave the ID empty to use the model without any specialized knowledge.",
    mcp: "Enter the URL of your MCP (Model Context Protocol) Server (e.g., https://...). The MCP Server is a service that can provide the Chat AI with additional tools, data sources, or processing capabilities beyond its built‑in knowledge. By connecting to your specified MCP Server, the AI can interact with external systems, retrieve up‑to‑date or specialized information, and perform custom tasks according to the capabilities offered by that server.",
    models:
      "Chat AI provides access to a range of state-of-the-art Large Language Models (LLMs), each with distinct capabilities and performance characteristics. This allows you to explore and select the model that best aligns with your research goals and requirements. \
      Larger models typically offer higher-quality responses, but may have longer response times due to their increased complexity. Conversely, smaller models provide faster response times, but may sacrifice some accuracy and depth. With the list of available models, you can balance trade-offs between response quality and speed to suit your specific needs. For more details",
    reasoning:
      "The reasoning setting determines how deeply the model processes and analyzes information before generating a response. A higher reasoning effort level means the model will spend more time carefully considering the context, weighing possible interpretations, and refining its internal thought process to produce a more accurate, nuanced, and well-structured answer. A lower reasoning effort prioritizes speed over depth, resulting in faster but potentially less thorough responses. Adjust this setting based on whether you need quick replies or more deliberate, high-quality outputs",
    memory:
      "Memory is a global preference for all conversations on this device. 'None' does not use saved memories. 'Recall' uses saved memories to personalize responses. 'Learn' also stores relevant new details from your conversations. Memories are stored only in your browser.",
    system_prompt:
      "The system prompt is a special command or instruction given at the beginning of a conversation to set the tone, context, or constraints for our interaction. It's a way to guide the model's behavior and ensure that it responds in a helpful and appropriate manner.",
    temperature:
      "A low temperature (e.g., 0-1) produces more predictable and logical responses, while higher temperatures (e.g., above 1) increase the possibility of more creative and unconventional responses. You can adjust the temperature setting to achieve different levels of predictability and creativity.",
    tools:
      "Tools are a new and experimental feature designed to extend the capabilities of Chat AI. They allow the model to perform additional actions or access additional resources in order to provide more useful, accurate, or specialized responses. Current tools include Arcana, Arcana Tools, Web Search, image and audio generation, and MCP servers. Arcana Tools lets the assistant inspect and manage Arcana collections, their files, indexes, and sharing. As this feature is still evolving, functionality and available tools may change over time.",
    web_search:
      "The web search tool allows the AI to look up the latest information from the internet to improve its responses. When enabled, the AI can generate search queries based on your question and the full conversation history, send them to a search engine (such as Google), and use the retrieved results to provide more accurate and up-to-date answers. This is especially useful for topics where current or rapidly changing information is important.",
    top_p:
      "top_p is a slider from 0 to 1 which adjusts the total population of probabilities considered for the next token. A top_p of 0.1 would mean only the top 10% of cumulative probabilities is considered. Variating top_p has a similar effect on predictability and creativity as temperature.",
  },
  model_selector: {
    change_model: "Change model",
    locked: "The model is set by your institution",
    unavailable:
      "The configured model is not available from this server. Please contact your administrator.",
    docs_hint_text: "Need help deciding which model fits best?",
    docs_hint_link: "Read the model overview.",
    scope_filter: "Filter models",
    scope_all: "All models",
    scope_internal: "Internal only",
    scope_external: "External only",
  },
  // Tour
  tour: {
    welcome_message: "Welcome to {{app}}",
    start_tour: "Start Tour",
    skip_tour: "Skip tour",
    description:
      "Click the button below to begin the guided tour and explore the new user interface.",
    prompt:
      "Simply enter your message here to start the conversation with Chat AI. You can attach files; the model will use it if it supports the file type.",
    model:
      "Pick the model to chat with here. Each model has its own strengths, speed and reasoning options.",
    sidebar:
      "Create, search and organize your chats here — with topics, personas, and workspaces that group chats, agents and files in one place.",
    sidebar_no_workspaces:
      "Create, search and organize your chats here — with topics and pre-defined personas.",
    chatty:
      "Chatty, the Help/Meta Assistant, answers questions about Chat AI itself: features, settings and how-tos.",
    settings:
      "Adjust conversation settings here: system prompt, temperature, top_p, reasoning level, and GWDG tools such as Arcana, image generation and web search.",
    profile:
      "Open your profile to set preferences, manage saved memories, and export or delete your data.",
    interface:
      "In this corner you can switch the theme and language of Chat AI.",
    memory: {
      off: "Memory - None: Chat AI won't remember anything from previous conversations, like before.",
      recall:
        "Recall: Chat AI can use relevant memories about you from previous conversations, but won't memorize anything from the current conversation.",
      on: "Learn: Chat AI actively learns stuff about you from the current conversation and also recalls memories it gained previously.",
      settings:
        "You can always view, add, edit, and remove memories from the User Profile panel in the top-right corner. Memories are only stored locally in your browser.",
    },
    back: "Back",
    close: "Close",
    last: "Finish",
    next: "Next",
    skip: "Skip Tour",
  },
  // Alerts and warnings
  alert: {
    mcp_unreachable: "MCP server {{url}} is not reachable. Make sure it is running, or turn it off in the tool settings to continue.",
    mcp_name_changed_title: "MCP server name changed",
    mcp_name_changed:
      "The server at {{server}} now reports the name \"{{actualName}}\" instead of \"{{previousName}}\". Connect to it and update the saved name?",
    mcp_name_changed_connect: "Connect and update",
    folder_access:
      "The assistant wants to use the local folder <strong>{{name}}</strong> again. Your browser needs you to allow access after a reload.",
    title: "Warning",
    bad_request:
      "Bad request was sent: Please clear conversation, reattempt within the limit, and save your chat history for future reference.",
    clear_data:
      "Caution! This permanently deletes all conversations, attachments, and local settings from this browser. Export a backup first if you may need them. Are you sure?",
    clear_messages:
      "Are you sure you want to erase all messages in this conversation?",
    clear_agent_history:
      "Clear this agent's history? This deletes the OpenCode session and starts a new one without the previous context.",
    clear_agent_history_yes: "Clear history",
    close_chat:
      "Close this chat? It will be removed from your conversations.",
    close_chat_yes: "Close chat",
    close_agent_session: "Close this session? It will be removed from OpenCode.",
    close_agent_session_yes: "Close session",
    close_agent_group_sessions:
      "Close all {{count}} sessions in “{{group}}”? Running turns are interrupted and the sessions are removed from OpenCode.",
    close_agent_group_sessions_yes: "Close all sessions",
    restore_agent_sessions:
      "Create new sessions on the agent server and write each cached transcript into its instructions? The old sessions are not recreated, and the cached history is sent to this agent's server.",
    restore_agent_sessions_yes: "Restore sessions",
    regenerate_confirm:
      "Regenerating will delete this response and every message after it, and will apply your current settings. This cannot be undone. To keep this conversation intact, use “Continue in a new chat” instead.",
    regenerate_yes: "Regenerate",
    fork_confirm:
      "This copies the conversation up to this message into a new chat. The current conversation stays as it is, so you can try a different answer or different settings without losing anything.",
    fork_yes: "Create copy",
    regenerate_fork: "Fork",
    regenerate_fork_success: "Chat forked successfully",
    regenerate_fork_fail: "Chat could not be forked",
    summarize_replace:
      "This will create a new chat containing a summary. Your current chat stays unchanged. Continue?",
    summarize_in_progress:
      "Your conversation is being summarized. Please wait while the summary is generated.",
    no: "No, go back",
    yes: "Yes, clear everything",
    system_prompt_empty: "System prompt is empty. Model may not respond.",
    data_security_notice: "Your data will be processed securely within our servers. No information will be transmitted outside of the GWDG.",
    data_security_notice_e2ee:
      "Your data will be processed securely within our servers. No information will be transmitted outside of the GWDG. This model is additionally end-to-end encrypted: your messages are sealed in this browser.",
    data_security_warning: 
      "You are using an external model or external tools. Your messages may be processed outside of GWDG. Custom settings and GWDG tools may not be available. Please refrain from entering confidential or personal data.",
    data_security_warning_mpg:
      "You are using an external model or external tools. Your messages may be processed outside of GWDG. Custom settings and GWDG tools may not be available. Please refrain from entering confidential or personal data. External models can only be used by scientific employees for scientific work, provided that no personal data is entered.",
    arcana_usage:
      "Keep temperature at 0 and top_p at 0.05 for optimal arcana results",
    arcana_create_collection_prefix:
      "Create your own Document Collection",
    arcana_create_collection_link: "here",
    web_search_usage:
      "PRIVACY WARNING: Your chat history may be sent to a search engine (e.g., Google)",
    mcp_usage: "PRIVACY WARNING: Your data may be sent to external servers.",
    arcana_export:
      "Warning: Exporting Arcana details to a file may compromise your private data, as it can be accessed by others.",
    mcp_export:
      "Warning: Exporting MCP server details to a file may expose external endpoints and can lead to data being sent to third-party servers.",
    model_offline:
      "The model you selected is currently offline. By pressing OK below, the model starts up and will be online in a few minutes. In the meantime, feel free to choose another model.",
    session_expired: "Your session has expired. Please refresh the webpage.",
    unsent_files:
      "You have attached files that will be lost. Are you sure you want to leave?",
    unprocessed_files:
      "You have an unprocessed file. Please process or remove it first.",
    migrate_data:
      "It looks like you're using an older version of Chat AI. To continue, your previous conversations and data need to be upgraded. Please back up your data first if needed, then press 'Upgrade' to start the process.",
    // Hallucination warning
    hallucination: {
      note1: "Note: Chatbots are prone to",
      note2: "and their responses should not be considered accurate.",
      note3: "Hallucination",
    },
    // External models
    settings_external:
      "These settings will not affect external (OpenAI) models.",
    import_settings_title: "Review imported settings",
    import_settings_intro:
      "This shared settings link includes options that may send parts of your conversation to external services. Select what to import.",
    import_web_search_disclaimer:
      `When Web Search is enabled, the AI may generate search queries based on your message and conversation history and send them to a search engine (e.g., Google).\n\nOnly allow this if you are comfortable with your data being processed externally and you will not share any confidential, personal, or sensitive information while Web Search is active.`,
    import_mcp_disclaimer:
      `MCP servers can be hosted outside of GWDG. When enabled, the AI may send data to configured MCP servers to fulfill tool requests.\n\nOnly allow this if you trust the configured MCP servers and you will not share any confidential, personal, or sensitive information with them.`,
    web_search_disclaimer: `When web search is enabled, the AI may generate search queries based on your message and the full conversation history, and send them to a search engine (e.g., Google) to retrieve up-to-date information. This helps provide more accurate and current responses.\n\nBy clicking “I Understand,” you agree that your input may be processed in this way and acknowledge that you will not share any confidential, personal, or sensitive information while web search is active.`,
  },
  document_panel: {
    resize: "Resize preview",
    back_to_chat: "Back",
  },
  arcanas: {
    section_title: "Arcanas",
    tooltip:
      "Arcanas are your document collections in SAIA. Open one to upload files, edit per-file tags, start indexing and search its contents. Files are stored and indexed on the server, not in this chat.",
    add: "New Arcana",
    add_empty: "Create your first Arcana",
    no_collections: "No collections yet.",
    loading: "Loading Arcanas…",
    unavailable: "Not connected to the Arcana service.",
    retry: "Retry",
    reload: "Reload",
    options: "Arcana options",
    open_files: "Files and search",
    add_files: "Add files",
    search: "Search",
    delete: "Delete Arcana",
    delete_confirm:
      "Delete the Arcana “{{name}}” and every file in it? This cannot be undone.",
    delete_confirm_yes: "Delete Arcana",
    deleted: "Deleted Arcana “{{name}}”.",
    shared_by: "shared by {{owner}} · {{role}}",
    role_owner: "Owner",
    role_editor: "Can edit",
    role_reader: "Read only",
    create_title: "New Arcana",
    create_hint:
      "An Arcana is a document collection in SAIA. You can add files and tags after creating it.",
    name_label: "Name",
    name_placeholder: "e.g. lecture-notes",
    description_label: "Description for the agent",
    description_hint:
      "Stored with the collection. A chat's Arcana tools show it to the agent, so it can pick the right collection.",
    description_placeholder:
      "What is this collection for? e.g. Peer-reviewed papers on retrieval.",
    description_empty:
      "No description yet. The agent sees it when it chooses between collections.",
    description_edit: "Edit description",
    description_saved: "Description saved.",
    create: "Create",
    creating: "Creating…",
    created: "Created Arcana “{{name}}”.",
    tab_files: "Files",
    tab_search: "Search",
    refresh: "Refresh",
    index: "Index files",
    indexing: "Indexing…",
    index_started:
      "Indexing started. This dialog updates as files are processed.",
    index_done: "Indexing finished.",
    index_still_running:
      "Still indexing. Large documents take longer; the file list keeps updating while this dialog is open.",
    index_done_failed:
      "Indexing finished, but {{count}} file(s) could not be indexed. The file's status shows the reason.",
    index_done_failed_one: "“{{name}}” could not be indexed: {{reason}}",
    upload: "Upload",
    uploading: "Uploading {{sent}}/{{total}}",
    uploading_progress: "Uploading {{sent}}/{{total}} · {{percent}} %",
    uploading_name: "Uploading {{name}}",
    upload_done: "Stored {{count}} file(s).",
    read_only_hint:
      "You have read-only access to this Arcana, so files cannot be changed.",
    pending_hint:
      "{{count}} stored file(s) are not indexed yet. Use “Index files” to convert and index them; PDFs, Office documents and images go through the docling service first.",
    filter_by_tag: "Filter by this tag",
    remove_filter_tag: "Remove this tag filter",
    clear_filter: "Clear",
    filter_active: "{{shown}} of {{total}} file(s) match the selected tags.",
    loading_files: "Loading files…",
    no_files: "No files yet. Upload a file to get started.",
    no_tagged_files: "No file carries the selected tags.",
    chunks: "{{count}} chunks",
    edit_tags: "Edit tags",
    download: "Download",
    download_markdown: "Download indexed Markdown",
    preview_file: "Preview {{name}}",
    preview_failed: "“{{name}}” could not be opened: {{reason}}",
    edit_markdown: "Edit Markdown",
    markdown_close: "Close the editor",
    markdown_editor_label: "Markdown of {{name}}",
    markdown_loading: "Loading Markdown…",
    markdown_save: "Save and reindex",
    markdown_saved: "Saved {{name}} and reindexed it.",
    markdown_index_failed:
      "Saved {{name}}, but rebuilding its index failed: {{reason}}",
    markdown_empty: "The Markdown is empty; nothing was saved.",
    markdown_reindex_hint:
      "Saving keeps the stored file, replaces the Markdown the index reads and rebuilds its entries, so search stops returning the old text.",
    remove_file: "Remove file",
    tags_placeholder: "tag-one, tag-two",
    save_tags: "Save tags",
    remove_confirm:
      "Remove “{{name}}” from this Arcana? Its stored bytes and index entries are deleted.",
    remove: "Remove",
    file_removed: "Removed “{{name}}”.",
    status_stored: "Not indexed",
    status_indexed: "Indexed",
    status_failed: "Failed",
    index_current: "Index up to date",
    index_pending: "Not indexed yet",
    index_partial: "Partially indexed",
    index_unknown: "Index status unknown",
    search_placeholder: "Search this Arcana",
    mode_previews: "Document previews",
    mode_documents: "Document list",
    mode_chunks: "Text chunks",
    result_count: "{{count}} results",
    no_results: "No matching documents.",
    search_hint: "Type a query to search inside this Arcana.",
    result: "Result",
    tab_share: "Share",
    share_public_title: "Publicly readable",
    share_public_hint:
      "Every signed-in SAIA user can read and search this Arcana. The chat link below needs this, because somebody outside the list has no other way in.",
    share_public_unavailable:
      "This Arcana service cannot make a collection public, so only the people listed below can open it.",
    share_public_badge: "Publicly readable",
    share_public_enabled: "“{{name}}” is now publicly readable.",
    share_public_disabled: "“{{name}}” is no longer publicly readable.",
    share_link_title: "Chat link",
    share_link_hint:
      "Anyone signed in can use this link to start a chat whose Arcana Tools search and read this Arcana.",
    share_link_needs_public:
      "Turn on “Publicly readable” to get a link that works for people who are not in the list below.",
    share_link_needs_members:
      "This Arcana service cannot make a collection public, so the link only works for the members listed below.",
    share_link_copy: "Copy link",
    share_link_copied: "Copied",
    share_link_copy_failed: "Could not copy the link.",
    share_link_open: "Open chat",
    share_hint:
      "Everyone in this list can open this Arcana with the role shown. Share it with a username or an e-mail address.",
    share_owner_only:
      "This Arcana is shared with you. Only its owner can change who has access.",
    share_placeholder: "Username or e-mail",
    share_role: "Role",
    share_add: "Share",
    share_loading: "Loading people…",
    share_empty: "Only you can open this Arcana right now.",
    share_added: "Shared with {{name}}.",
    share_removed: "Removed {{name}}.",
    share_remove: "Remove",
    share_remove_confirm: "Remove {{name}} from this Arcana?",
    share_group: "Group",
    page_kind: "Arcana",
    page_file_count: "{{count}} file(s)",
    page_missing_title: "This Arcana is not available",
    page_missing_body:
      "It may have been deleted, or the list of your Arcanas could not be loaded.",
    page_unavailable_body:
      "The service did not answer. It may still be starting, or this deployment may not offer Arcanas yet — reload to ask again.",
    page_back_to_chat: "Back to chat",
    page_editor: "Files and settings",
    page_editor_show: "Show files and settings",
    page_editor_hide: "Hide files and settings",
    page_editor_resize: "Resize the Arcana panel",
  },
  arcana_chat: {
    subtitle:
      "This chat reads the Arcana through SAIA and proposes changes for you to approve. It is not saved to your chat list.",
    reset: "New chat",
    prompt_placeholder: "Ask about this Arcana, upload a file or test a search…",
    no_model: "No model is selected for this chat.",
    no_tools:
      "This chat needs a model that supports tools. Pick one in the chat settings.",
    error: "The Arcana chat could not answer.",
    done: "Done.",
    action_title: "Proposed changes",
    action_warning:
      "Nothing has changed yet. The Arcana chat only proposes these edits; accepting them is what writes to the collection.",
    action_upload: "Store “{{name}}” ({{size}}) in “{{collection}}”",
    action_write: "Write “{{name}}” ({{size}}) into this Arcana",
    action_delete:
      "Delete “{{name}}” from this Arcana and remove its index entries",
    action_index: "Index every stored file in “{{collection}}”",
    action_tags: "Set the tags of “{{name}}” to: {{tags}}",
    action_error: "The change could not be applied: {{reason}}",
    action_partial: "{{applied}} of {{total}} changes were applied. {{reason}}",
    sources: "Sources",
    source_page: "Page {{page}}",
    source_pages: "Pages {{from}}–{{to}}",
    source_text: "Text file",
    source_open: "Open the document at this page",
    source_markdown_open: "Open the cited pages as Markdown",
    source_failed: "The document could not be opened: {{reason}}",
  },
  mcp: {
    section_title: "MCP Servers",
    tab_public: "Public servers",
    tab_manual: "Manual server",
    catalog_remove: "Remove",
    catalog_removed_toast: "{{name}} removed from the MCP servers.",
    add: "Add MCP server",
    add_empty: "Add an MCP server",
    no_servers: "No MCP servers configured.",
    edit_title: "Edit MCP server",
    empty: "No MCP servers configured yet.",
    name_label: "Name",
    name_placeholder: "My file server",
    url_label: "Server URL",
    auth_label: "Authorization (optional)",
    auth_bearer_hint:
      "Paste the full header or just the token — a bare token is sent as “Bearer <token>”.",
    custom_headers_title: "Additional headers",
    custom_headers_hint:
      "Optional extra request headers for this server, for example X-API-Key. Values are stored unencrypted in this browser.",
    add_header: "Add header",
    header_name: "Header name",
    header_value: "Header value",
    remove_header: "Remove header",
    tool_filter_placeholder: "Filter tools…",
    tool_filter_empty: "No tools match this filter.",
    tool_permission_label: "Permission",
    tool_never: "Disabled",
    oauth_state_expired: "Sign-in expired",
    oauth_expires_at: "Token expires {{date}}",
    oauth_sign_in_again: "Sign in again",
    enable_server: "Enable server",
    disable_server: "Disable server",
    server_disabled: "Server disabled",
    test: "Test connection",
    remove: "Remove",
    options: "MCP server options",
    tooltip: "MCP servers expose extra tools and files to the assistant through the Model Context Protocol. This app connects to them directly from this device.",
    uses_credentials: "Uses stored credentials",
    transport_https: "Encrypted connection (HTTPS)",
    transport_https_hint:
      "Traffic to this MCP server is encrypted with HTTPS.",
    transport_http_local:
      "Local HTTP connection (localhost is exempt from the HTTPS warning)",
    transport_http_insecure: "Unencrypted connection (HTTP)",
    transport_http_insecure_hint:
      "This server uses plain HTTP, so headers, credentials and tool data are sent unencrypted. Use HTTPS unless the server runs on localhost.",
    transport_trusted: "Trusted server over HTTPS or localhost",
    trusted_label: "Trusted server",
    trusted_requires_secure:
      "Trusted mode is only available for HTTPS servers or localhost. Use HTTPS to mark this server as trusted.",
    trusted_hint:
      "Run all tools from this server without confirmation. You can still require confirmation for individual tools below.",
    tool_permissions_title: "Tool permissions",
    tool_permissions_hint:
      "Choose what happens when the model calls each tool: ask first, allow directly, or disable it. The server trust switch is the default.",
    tool_permissions_empty:
      "Load the server's tools to choose per-tool confirmations.",
    load_tools: "Load tools",
    load_tools_loading: "Loading tools…",
    load_tools_failed: "Could not load tools: {{error}}",
    confirm_required: "Ask first",
    confirm_auto: "Allow",
    configured: "Configured MCP Servers",
    policy_never_notice:
      "MCP tool calls in chats are set to Never in Settings → Experience, so these servers are not used in chats. Your selection is kept and applies again when you switch the setting. Chat AI's own file and workspace tools stay available.",
    invalid_url: "Invalid MCP server URL. Edit the server to fix it.",
    status_unchecked: "Not tested — click to test",
    status_checking: "Testing connection",
    status_ready: "Connected",
    status_error: "Not reachable — click to retry",
    details: "Details",
    details_title: "MCP server details",
    details_name: "Configured as",
    details_server_name: "Server name",
    details_address: "Address",
    details_version: "Version",
    details_protocol: "Protocol version",
    details_website: "Website",
    details_description: "Description",
    details_capabilities: "Capabilities",
    details_tools: "Tools ({{count}})",
    details_no_tools: "This server exposes no tools.",
    details_resources: "Resources ({{count}})",
    details_no_resources: "This server exposes no resources.",
    details_prompts: "Prompts ({{count}})",
    details_no_prompts: "This server exposes no prompts.",
    details_instructions: "Instructions",
    details_loading: "Reading what the server reports…",
    details_failed: "Could not read the server details.",
    details_retry: "Try again",
    details_none: "Not provided",
    none_configured: "Add a server in the MCP Servers section first.",
    catalog_title: "Public MCP servers",
    catalog_warning:
      "These servers are operated by third parties, not by GWDG. The model decides when to call them, so parts of your request and the tool arguments leave GWDG; treat their answers as untrusted. Add only servers you trust, and do not send confidential data. Keys and OAuth tokens are stored unencrypted in this browser.",
    catalog_loading: "Loading the public catalog…",
    catalog_error: "The public catalog could not be loaded.",
    catalog_retry: "Try again",
    catalog_search: "Search servers",
    catalog_reload: "Reload catalog",
    catalog_partial:
      "Part of the catalog could not be loaded; the entries below are complete.",
    catalog_empty: "No server matches this filter.",
    catalog_no_servers:
      "The public catalog is unavailable or empty. Check the connection and try again.",
    catalog_source: "gwdg/chat-ai-personas",
    catalog_source_hint:
      "Know a good public server? Add it to the list:",
    catalog_filter_all: "All",
    catalog_filter_research: "Research",
    catalog_filter_teaching: "Teaching",
    catalog_filter_development: "Development",
    catalog_show: "Show",
    catalog_auth_filter_all: "All sign-in types",
    catalog_auth_filter_none: "Ready to use",
    catalog_auth_filter_api_key: "API key required",
    catalog_auth_filter_token: "Token required",
    catalog_auth_filter_oauth: "OAuth sign-in",
    catalog_auth_none: "No account",
    catalog_auth_none_hint: "works right away",
    catalog_auth_api_key: "API key",
    catalog_auth_api_key_hint: "key required",
    catalog_auth_token: "Personal token",
    catalog_auth_token_hint: "token required",
    catalog_auth_oauth: "OAuth",
    catalog_added: "Added",
    catalog_add: "Add",
    catalog_add_hint: "Add this server to the global list",
    catalog_use: "Use",
    catalog_use_hint: "Fill the form, then paste the key and save",
    catalog_external: "External server",
    catalog_external_hint: "Operated by a third party; data leaves GWDG.",
    catalog_website: "Website",
    catalog_get_key: "Get a key",
    catalog_verified: "reachable {{date}}",
    catalog_added_toast: "{{name}} added to the MCP servers.",
    catalog_auth_oauth_hint: "sign-in in a popup",
    catalog_oauth_providers: "Sign in with: {{providers}}",
    catalog_signed_in: "Signed in",
    catalog_sign_in: "Sign in",
    catalog_add_oauth: "Add & sign in",
    catalog_oauth_action_hint: "Opens the server's sign-in page in a popup",
    catalog_key_hint: "Paste the key for {{name}} and save.",
    oauth_toggle: "OAuth sign-in",
    oauth_toggle_hint:
      "Use the server's login page instead of an Authorization header. The tokens are kept unencrypted in this browser.",
    oauth_state_connected: "Signed in",
    oauth_state_signed_out: "Not signed in",
    oauth_state_hint:
      "Save adds the server and opens the sign-in popup. A cancelled sign-in leaves the server in the list so you can retry.",
    oauth_sign_in: "Sign in",
    oauth_sign_out: "Sign out",
    oauth_signed_out: "Signed out of the MCP server.",
    oauth_sign_in_first: "Sign in to this MCP server first.",
    oauth_pending: "Waiting for the sign-in to finish…",
    oauth_check_provider: "Check provider",
    oauth_provider_label: "OAuth provider: {{provider}}",
    oauth_provider_scopes: "Scopes: {{scopes}}",
    oauth_provider_no_registration:
      "This provider does not support self-registration. Use an API key or token instead.",
    oauth_provider_not_found: "No OAuth provider found for this URL.",
    oauth_provider_failed: "Could not read the OAuth provider: {{error}}",
    oauth_connected: "Signed in to {{name}}.",
    oauth_failed: "The sign-in failed.",
    oauth_failed_reason: "The sign-in failed: {{error}}",
    oauth_missing_code:
      "The sign-in response did not contain an authorization code.",
    oauth_missing_verifier:
      "The sign-in request is no longer in this tab. Start the sign-in again.",
    oauth_popup_blocked:
      "The sign-in popup was blocked. Allow pop-ups for this site and try again.",
    oauth_popup_title: "MCP sign-in",
    oauth_popup_loading: "Opening the server's sign-in page…",
    oauth_cancelled: "The sign-in window was closed.",
    oauth_timeout: "The sign-in timed out. Try again.",
    scan_title: "Scan for local MCP servers",
    scan_hint:
      "Checks every port above 5000 on this device for a /mcp endpoint and adds every server it finds. Only works when this app is opened in a browser on the same machine.",
    scan_action: "Scan",
    scan_cancel: "Stop",
    scan_progress:
      "{{scanned}} of {{total}} ports checked · {{found}} found",
    scan_server_name: "Local MCP server (port {{port}})",
    scan_done: "Added {{servers}} local MCP server(s).",
    scan_empty: "No local MCP server found on ports above 5000.",
    scan_failed: "Scan failed: {{error}}",
  },
  agents: {
    section_title: "Agents",
    sessions: "Sessions",
    new_session: "New session",
    no_sessions: "No sessions yet.",
    no_workspace_sessions: "No sessions attached to this workspace yet.",
    unassigned_sessions: "Unassigned sessions",
    no_unassigned_sessions: "Every session is attached to a workspace.",
    sessions_in_workspace: "Sessions in {{workspace}}",
    detach_session: "Remove from workspace",
    attach_to_workspace: "Attach to workspace",
    offline_cached:
      "The agent is not reachable. Showing the history cached at {{time}}.",
    offline_no_cache:
      "The agent is not reachable and no history has been cached for this session yet.",
    sessions_cached:
      "The agent is not reachable. These sessions come from the local cache.",
    sessions_cached_short: "cached",
    restore_sessions_banner_one:
      "The agent is reachable, but 1 cached session no longer exists on its server. Restore it from the local cache?",
    restore_sessions_banner_other:
      "The agent is reachable, but {{count}} cached sessions no longer exist on its server. Restore them from the local cache?",
    restore_sessions_action: "Restore from cache",
    restore_sessions_busy: "Restoring…",
    restore_sessions_done_one:
      "Restored {{count}} session from the local cache.",
    restore_sessions_done_other:
      "Restored {{count}} sessions from the local cache.",
    restore_sessions_none: "There was no cached history to restore.",
    restored_history:
      "This transcript was restored into the session's instructions from the local cache. The agent server has no messages for it yet.",
    restore_session_title: "{{name}} (restored)",
    session_missing:
      "This session no longer exists on the agent server and no cached history is available. Clear the history to start a new session.",
    subagent_short: "sub",
    rename_session: "Rename session",
    close_session: "Close session",
    session_options: "Session options",
    session_renamed: "Session renamed",
    session_closed: "Session closed",
    close_group_sessions: "Close all sessions in this group",
    group_sessions_closed_one: "1 session closed.",
    group_sessions_closed_other: "{{count}} sessions closed.",
    group_sessions_failed_one: "1 session could not be closed: {{message}}",
    group_sessions_failed_other:
      "{{count}} sessions could not be closed: {{message}}",
    session_name_placeholder: "Session name",
    tooltip: "Remote agents running on GWDG infrastructure.",
    slurm_expires_in: "Slurm ends in {{time}}",
    slurm_expired: "Slurm job expired",
    last_user_message: "Last user message",
    status_ready: "Connected and idle",
    status_working: "Working",
    status_error: "Connection issue",
    status_checking: "Checking connection",
    bridge: {
      title: "Agent workspace access",
      none: "No workspace bridge",
      disabled_hint:
        "Off. The agent cannot see workspace files. Turn access on to provide the reverse proxy for this agent.",
      use_workspace: "Use for the bridge",
      working: "Agent bridge working",
      connecting: "Agent bridge connecting…",
      not_working: "Agent bridge not working",
      off: "Agent bridge off",
      unavailable: "Agent bridge not available",
      unavailable_detail: "No bridge endpoint at {{url}} (HTTP {{status}}).",
      disabled_by_server:
        "An older back service refuses bridge sessions when it has no shared secret (HTTP 503). Update it, or set bridgeSharedSecret in back.json (or BRIDGE_SHARED_SECRET) and the same value as bridgeKey in front.json, then restart both services.",
      key_rejected:
        "The back service rejected the bridge key (HTTP 401). bridgeKey in front.json must match bridgeSharedSecret in back.json (or BRIDGE_SHARED_SECRET).",
      unreachable:
        "The browser could not reach the bridge at {{url}}. Check that the service is running and that the app origin is allowed: a front end on another port is a different origin, so name it in corsOrigins in back.json (or CORS_ORIGINS).",
      unavailable_hint:
        "This deployment does not provide the agent bridge. It is served by the Chat AI back service (/bridge/*) or by the SAIA agent service (/agents/<id>/bridge).",
      offline_hint:
        "The browser lost its connection to the bridge. It reconnects automatically.",
      disabled_after_failure:
        "Access was switched off because the bridge could not start. Turn it on to try again.",
      needs_workspace:
        "Attach a workspace first. The bridge exposes only attached workspaces.",
      options: "Options",
      writable: "Allow writes",
      writable_hint:
        "Lets the agent create, change and delete files in the attached workspace. Without it the workspace stays read-only.",
      mcp: "MCP tools",
      mcp_hint:
        "Lets the agent call the configured MCP servers through this browser session; this needs agent workspace access. Their results and data leave the app through those servers.",
      mcp_servers: "MCP servers",
      inject: "Inject external MCP tools",
      inject_hint:
        "OpenCode connects to the MCP servers it can reach that need no password, so their tools work without this tab and without workspace access. The others stay on the local MCP relay.",
      inject_running: "Adding MCP servers to OpenCode…",
      inject_summary: "Direct in OpenCode: {{direct}} · via bridge: {{bridge}}",
      inject_fallback:
        "OpenCode could not connect {{servers}}, so they stay on the bridge relay",
      inject_relay_off_one:
        "The MCP tools switch above is off, so {{count}} server is not relayed in this session.",
      inject_relay_off_other:
        "The MCP tools switch above is off, so {{count}} servers are not relayed in this session.",
      inject_none: "No MCP server without a password is configured.",
      inject_error: "Could not add the MCP servers to OpenCode: {{message}}",
      wrapped_summary:
        "MCP servers with a stored token, as native stdio: {{count}}",
      wrapped_failed:
        "The stdio proxy for {{servers}} could not start, so they stay on the bridge relay",
      session_scope:
        "Both routes are limited to the session that is open: the entries carry its id and every other session of this agent is denied, including its subagents' siblings.",
      rescope_failed:
        "Could not move the bridge to this session: {{message}}",
      keep_open: "Keep this tab open. Workspace files and the MCP servers kept on the bridge are available only while the browser is connected.",
      tab_warning: "The agent bridge needs this tab to stay connected. Workspace files and the MCP servers kept on the bridge may stop until you return.",
      start_failed: "Could not start the workspace bridge: {{message}}",
    },
    spawn: "Spawn agent",
    add_empty: "Add an agent",
    no_agents: "No agents added.",
    add_title: "Add agent",
    name_label: "Agent name",
    name_placeholder: "e.g. Research assistant",
    edit_title: "Edit agent",
    options: "Agent options",
    pin_action: "Pin agent",
    unpin_action: "Unpin agent",
    connection_label: "Connection",
    mode_service: "GWDG HPC agentic service",
    mode_external: "OpenCode server",
    hpc_projects_loading: "Loading HPC projects…",
    hpc_project_hint: "Select one of the HPC projects available to you.",
    default_name: "OpenCode agent",
    service_hint:
      "The agent service starts an OpenCode container for this agent and stops it when you remove the agent. No server URL or password is needed.",
    service_unavailable:
      "The GWDG HPC agentic service is not enabled for your account.",
    service_request_access:
      "If you are eligible for an HPC account, you can request access to this service by sending a request to support@gwdg.de.",
    service_checking:
      "Checking whether the GWDG HPC agentic service is available for your account…",
    service_forced_hint:
      "In a deployment agents run through the agent service (SAIA). Direct OpenCode connections are only possible when Chat AI runs locally.",
    workspace_up: "Up one level",
    workspace_root: "Project root",
    workspace_folder: "Workspace folder",
    new_folder: "New folder",
    new_folder_prompt: "Folder name",
    no_subfolders: "No subfolders",
    workspace_overlap: 'This workspace overlaps the workspace of agent "{{name}}".',
    project_files: {
      title: "Project files",
      upload: "Upload",
      hide_dotfiles: "Hide dotfiles",
      loading: "Loading…",
      loading_more: "Loading more…",
      empty: "Empty folder",
      preview: "Preview file",
      download: "Download file",
      move: "Move file",
      open_root: "Open project root",
      move_to: "Move to",
      move_confirm: "Move",
      move_prompt_hint: "Enter a destination relative to {{path}}. The current name is filled in.",
      move_placeholder: "Path relative to this folder",
      too_large: "{{name}} is larger than 100 MB",
      transfer_limit: "File is larger than 100 MB.",
      quota: "Project: {{used}} MB / {{limit}} MB",
      quota_unavailable: "Quota data unavailable",
    },
    hpc_project_label: "HPC project",
    server_url_label: "opencode server",
    server_password_label: "Server password",
    connect_hint:
      "The agent connects directly to your opencode serve instance with these credentials.",
    connect_failed: "Could not connect to the opencode server: {{error}}",
    connecting: "Connecting…",
    add: "Add agent",
    empty: "No agents yet.",
    not_found: "Agent not found.",
    close_action: "Close agent",
    start_action: "Start agent",
    remove: "Remove agent",
    clear_history: "Clear agent history",
    removed_locally: "Agent removed locally; its server could not be reached or authenticated.",
    service_conflict_removed:
      "Agent {{name}} was removed: the agent service can no longer run it ({{status}}). Add a new agent to continue.",
    service_conflict_unknown: "unusable state",
    workspaces: "Workspace",
    workspaces_hint:
      "Attach this agent to workspaces. The first attached workspace becomes the active bridge unless another is selected.",
    workspaces_empty: "No workspaces available.",
    workspace_active: "Active",
    plan: "Plan",
    shell: "Shell",
    shell_tooltip: "Send this input directly to the terminal. Output appears in the chat.",
    shell_placeholder: "Enter a shell command…",
    shell_running: "Running command…",
    shell_status_running: "Running",
    shell_status_done: "Done",
    shell_status_failed: "Failed",
    shell_status_aborted: "Aborted",
    shell_exit: "Exit code {{code}}",
    shell_timeout: "The shell command did not finish in time.",
    shell_copy: "Copy output",
    shell_copied: "Shell output copied.",
    shell_abort: "Abort shell command",
    plan_tooltip: "Switch the OpenCode agent between Plan mode and its normal build mode.",
    commands_tooltip: "Run an OpenCode command in this session.",
    tools: {
      title: "OpenCode tools",
      tabs: {
        changes: "Changes",
        permissions: "Permissions",
        policies: "Policies",
        stats: "Usage",
        mcp: "MCP",
        connection: "Connection",
        recovery: "Recovery",
      },
      workspace: "Workspace / Git",
      tracked_files: "Tracked files",
      export_md: "Export MD",
      export_json: "Export JSON",
      exported: "Agent history exported.",
      exported_cached:
        "Agent server unreachable — exported cached history.",
      export_no_cache:
        "The agent server is unreachable and no cached history is available.",
      recovery_hint:
        "Exports fall back to the local cache when the agent server is unreachable. A cached transcript can also be restored into a new session.",
      cache_messages: "Cached messages: {{count}}",
      cache_synced: "Last cached: {{date}}",
      cache_never: "No cached history for this session yet.",
      restore_action: "Restore into new session",
      restore_hint:
        "Writes the cached transcript into the instructions of a new session.",
      restore_confirm_title: "Create a new session from the cache?",
      restore_warning:
        "This creates a new session and writes {{size}} of cached transcript into its instructions. The current session is not changed. Chat data is sent to this agent's server.",
      restore_cancel: "Cancel",
      restore_confirm: "Create session",
      restore_created: "Restored the cached history into a new session.",
      restore_empty: "No cached history is available to restore.",
      restore_session_title: "{{name}} (restored history)",
      restore_failed: "The new session could not be created.",
      policies_hint:
        "Policies automatically answer future permission requests for this agent. Use a wildcard such as bash* or * carefully.",
      policy_action: "Action pattern",
      policy_decision: "Decision",
      policy_once: "Allow once",
      policy_always: "Always allow",
      policy_reject: "Reject",
      policy_add: "Add policy",
      no_policies: "No permission policies.",
      test_connection: "Test connection",
      copy_diagnostics: "Copy diagnostics",
      copied: "Copied.",
      no_diagnostics: "No diagnostics loaded.",
      mcp_reconnected: "MCP server reconnected.",
      reconnect: "Reconnect",
      unsupported_field: "Unsupported field: {{field}}",
      working: "Working…",
      submit: "Submit",
      mcp_synced: "MCP server added to OpenCode.",
      mcp_removed: "MCP server removed from OpenCode.",
      reverted: "Session reverted.",
      revert: "Revert to message",
      revert_cleared: "Staged revert cleared.",
      clear_revert: "Clear revert",
      no_changes: "No file changes.",
      no_messages: "No messages available",
      no_saved_permissions: "No saved permissions.",
      permission_removed: "Permission removed.",
      remove: "Remove",
      no_stats: "No statistics available.",
      opencode_mcp: "OpenCode MCP servers",
      no_mcp: "No MCP servers configured in OpenCode.",
      chatai_mcp: "Chat AI MCP servers",
      no_chatai_mcp: "No MCP server with an address is configured in Chat AI.",
      add_to_opencode: "Add to OpenCode",
      added: "Added to OpenCode",
      mcp_transfer_hint:
        "Adding a server sends its name, URL and configured headers (including authorization) to your local OpenCode server. Chat data is not copied.",
    },
    hpc_project: "HPC project {{n}}",
    remote_hint: "Runs on GWDG infrastructure",
    chat_empty: "No messages yet. Ask the agent something.",
    form_result_title: "Form results",
    form_submitted: "Submitted",
    form_yes: "Yes",
    form_no: "No",
    form_not_answered: "Not answered",
    form_custom_answer: "Type your own answer",
    tool_call: "Tool call",
    tool_input: "Input",
    tool_output: "Output",
    open_preview: "Preview",
    open_preview_of: "Preview {{name}}",
    reasoning: "Reasoning",
    files: "Files",
    search_files: "Search files",
    search: "Search",
    no_search_results: "No matching files.",
    send: "Send",
    working: "Agent is working…",
    package_message: "Message from the package owner",
    session_busy: "This agent is still working. Wait for it to finish or stop it before sending another message.",
    chat_timeout: "The agent did not finish in time.",
    aborted_by_user: "Aborted by user",
    permission_title: "Permission required",
    permission_once: "Allow once",
    permission_always: "Always allow",
    permission_reject: "Reject",
    commands: "Commands",
    compact_command: "Compact the conversation",
  },
  workspace_instructions: {
    title: "Workspace instructions",
    badge: "{{count}} instruction file(s)",
    badge_attention: "Instructions",
    badge_title: "View the instructions loaded when this chat started",
    chat_folder: "Chat folder",
    chat_source: "chat file",
    workspace_source: "workspace file",
    loaded: "Loaded",
    not_present: "Not present",
    too_large: "Too large",
    over_total_limit: "Over total limit",
    unsupported: "Unsupported",
    error: "Could not read",
    large_warning: "Large",
    empty_file: "The file is empty.",
    missing_hint: "No AGENTS.md was found when this chat started.",
    too_large_hint: "The file is larger than 32 KiB and was not loaded.",
    over_total_limit_hint: "The file did not fit the remaining instruction budget and was not loaded.",
    unsupported_hint: "Only UTF-8 text files can be loaded.",
    error_hint: "The file could not be read when this chat started.",
    frozen_note: "This is the snapshot loaded when the chat started. Later edits apply only to new chats unless you reload them here or the assistant reads the file again itself.",
    not_loaded: "Not loaded yet",
    not_loaded_title: "AGENTS.md was found, but it has not been loaded into this chat yet.",
    not_loaded_hint: "The file is loaded with the first message or through Reload instructions.",
    unload: "Unload",
    load_saved: "Load saved instructions",
    unloaded: "Unloaded",
    unloaded_note: "The saved instructions are not sent to the model in this chat. Load them again or reload the current files.",
    unloaded_title: "AGENTS.md is unloaded for this chat",
    reload: "Reload instructions",
    reloading: "Reloading…",
    not_captured: "Instructions are captured when this chat sends its first message.",
    captured_at: "Captured {{date}}",
  },
  prompt_trace: {
    button: "Show the appended prompt",
    title: "Appended system prompt",
    intro:
      "Read-only: the blocks appended to this chat's system prompt in its last request, with the feature that added each.",
    readonly: "read-only",
    empty:
      "Nothing has been sent in this chat yet, so there is no composed prompt to show.",
    other:
      "The last request belonged to another chat. Send a message here to see this chat's prompt.",
    base: "Chat instructions",
    agent: "Agent and tools",
    arcana: "Arcana tools",
    workspace: "Workspace",
    team: "AI team in the room",
    connected_agents: "Connected agents",
    mounts: "Mounted folders",
    write_access: "Write access",
    date: "Date",
    memory: "Memories",
    voice: "Voice mode",
  },

  team: {
    tab: "Team",
    title: "AI team",
    run: "Run now",
    run_hint:
      "Start a round on the conversation as it stands, without a new message",
    this_chat: "This chat",
    stop: "Stop",
    consultation_title: "Consultation",
    challenge: "Challenge",
    challenge_hint: "Ask for the strongest objection to the current answer",
    second_opinion: "Second opinion",
    second_opinion_hint: "Ask another active character for an independent second opinion",
    consultation_brief: "Decision brief",
    consultation_brief_hint:
      "Turn the conversation into a recommendation, options, assumptions and open questions",
    consultation_hint:
      "On demand only — the team will not run these automatically.",
    devil_advocate_name: "Devil's Advocate",
    consultation_lead_name: "Consultation Lead",
    reason_dissent: "asked to challenge the current answer",
    "reason_second-opinion": "asked for a second opinion",
    reason_brief: "asked for a decision brief",
    consultation_badge_dissent: "challenge",
    "consultation_badge_second-opinion": "second opinion",
    consultation_badge_brief: "decision brief",
    add: "Add a team member",
    suggest: "Suggest team members",
    empty:
      "No team yet. Members share this chat and the workspace, and answer one after another.",
    active_label: "Team active",
    share_output_label: "Share team output with the chat model",
    share_output_hint:
      "When on, teammates' earlier answers are included in the chat model's context for later turns.",
    suggest_replies_label: "Suggest replies for characters",
    suggest_replies_hint:
      "When on, characters propose clickable replies automatically after their answers. The lightbulb still asks one character for a reply suggestion manually while this is off.",
    paused_hint: "Team paused. Members keep their own switches.",
    language_label: "Answer language",
    language_auto: "Automatic ({{language}})",
    language_de: "German",
    language_en: "English",
    paradigm_label: "Discussion paradigm",
    paradigm_memory: "Shared (memory)",
    paradigm_memory_hint:
      "The chair picks who speaks next; every member sees the full transcript and previous answers.",
    paradigm_relay: "Relay",
    paradigm_relay_hint:
      "Members answer in a chain; each sees the conversation and only the previous answer.",
    paradigm_report: "Independent reports",
    paradigm_report_hint:
      "Enabled members report one after another without seeing each other's answers; no chair call is made.",
    paradigm_debate: "Debate",
    paradigm_debate_hint:
      "The chair alternates speakers; each member responds to and challenges the previous answer.",
    reason_report: "giving an independent report",
    reason_debate_alternate: "alternating the debate",
    max_turns_label: "Answers per round",
    round_cost: "Up to {{count}} answers per round, plus the chair call each time.",
    round_cost_report: "Up to {{count}} independent reports per round, without chair calls.",
    bundle_science: "Science",
    bundle_teaching: "Teaching",
    bundle_data: "Data",
    catalogue: "Add teammates",
    catalogue_hint:
      "Search the catalogue by type and add teammates",
    catalogue_title: "Add teammates",
    catalogue_intro:
      "Filter by type, search, and pick the teammates you want. The presets tick a whole team at once; each person becomes its own team member with its own prompt.",
    catalogue_search: "Search by name, role or keyword",
    catalogue_kind_all: "All",
    catalogue_kind_named: "Named",
    catalogue_kind_role: "Roles",
    catalogue_all: "All",
    catalogue_in_team: "In team",
    catalogue_add: "Add selected ({{count}})",
    catalogue_tab_catalogue: "Catalogue",
    catalogue_tab_free: "Free text",
    catalogue_tab_suggest: "Suggestion",
    catalogue_tab_character: "Famous character",
    famous_title: "Create a famous character",
    famous_intro:
      "Type the name of a famous person, historical figure or fictional character. The proposal model writes a complete system prompt, role and reply style that you can review and edit before adding.",
    famous_name_label: "Character name",
    famous_name_placeholder: "e.g. Albert Einstein, Hypatia, Gandalf",
    famous_name_hint:
      "Uses the proposal model, falling back to the chat or default model.",
    famous_generate: "Create profile",
    famous_generating: "Writing profile…",
    famous_failed: "The character profile could not be generated.",
    famous_preview_label: "System prompt",
    famous_another: "Try another name",
    famous_add: "Add to team",
    catalogue_added: "{{count}} teammates added.",
    catalogue_empty: "No entry matches this filter.",
    catalogue_preset: "{{name}} ({{count}})",
    type_science: "Science",
    type_teaching: "Teaching",
    type_data: "Data",
    type_writing: "Writing",
    type_advisory: "Advisory",
    type_characters: "Characters",
    model_label: "Model",
    model_same_as_chat: "Same as the chat",
    model_hint: "A member with its own model does not follow the chat's model.",
    model_badge: "model: {{model}}",
    external_model_warning:
      "This member uses an external model; replies and prompts may leave GWDG.",
    reason_mentioned: "mentioned by the user",
    reason_assistant: "asked by the assistant",
    reason_teammate: "mentioned by a teammate",
    reason_suggest_reply: "suggesting a reply",
    reason_direct: "asked to reply",
    save_to_workspace: "Save to workspace",
    save_title: "Save the artifact",
    save_name_label: "File name",
    save_folder_hint: "Saved under design/ in the workspace of this chat.",
    save_confirm: "Save",
    save_done: "Saved to {{path}}.",
    save_failed: "The file could not be saved.",
    save_no_workspace: "This chat has no workspace to save into.",
    add_starter: "Add the starter team ({{count}})",
    hint: "Members share this chat's tools and work in this workspace.",
    speaking: "{{name}} is answering ({{turn}})",
    choosing: "Choosing the next speaker…",
    toggle_member: "Enable {{name}}",
    edit_member: "Edit {{name}}",
    remove_member: "Remove {{name}}",
    member_removed: "{{name}} removed.",
    duplicate_member: "{{name}} is already in this team.",
    member_run: "Ask {{name}} to reply",
    member_suggest: "Ask {{name}} to suggest a reply",
    mention_hint: "Mention a team member",
    members_partial: "{{added}} added; {{skipped}} already in the team.",
    members_none: "Every suggested member is already in the team.",
    add_title: "Add a team member",
    edit_title: "Edit team member",
    name_label: "Name",
    name_placeholder: "e.g. Data reviewer",
    prompt_label: "System prompt",
    prompt_placeholder:
      "# Name\n\nWhat this member produces ...\n\n## Rules\n- ...",
    prompt_hint: "Saved with this workspace's team, not as a file in the workspace.",
    save_failed: "The team member could not be saved.",
    save: "Save",
    suggest_title: "Suggested team",
    suggest_intro:
      "Reads this chat and the workspace's file tree, then proposes members with a complete system prompt.",
    suggest_loading: "Reading the chat and the workspace…",
    suggest_empty: "No suggestion fits this chat yet.",
    suggest_failed: "The suggestion could not be generated.",
    suggest_preview: "Show system prompt",
    suggest_accept: "Add selected ({{count}})",
    suggest_added: "{{count}} team members added.",
    skipped_pass: "{{name}} had nothing new to add (PASS) and was skipped.",
    skipped_empty: "{{name}} returned an empty reply and was skipped.",
    follow_up_title: "Suggested follow-ups",
    follow_up_hint: "Click to put this in the prompt",
  },
  workspace: {
    new_folder: "New folder",
    new_file: "New file",
    upload_file: "Upload file",
    add_file: "Add file",
    upload_success: "Uploaded {{count}} file(s)",
    upload_not_supported: "This source does not support uploads.",
    uploading_files: "Uploading files…",
    uploading_name: "Uploading {{name}}…",
    uploading_progress: "Uploading {{name}} · {{percent}} %",
    drop_files_hint: "Drop files to upload them here.",
    trash: "Trash",
    trash_hint: "Drag files or folders here to delete them.",
    create_in: "Create in {{path}}",
    folder_name_placeholder: "Folder name",
    file_name_placeholder: "File name",
    entry_name_invalid: "Names cannot contain slashes.",
    rename_entry: "Rename entry",
    rename_in: "Rename in {{path}}",
    rename_success: "Renamed to {{name}}.",
    git_log: "Git log",
    git_log_empty: "No Git log entries found.",
    root_empty_hint: "Create a folder or file, or mount a folder from a source.",
    edit_title: "Manage Workspace",
    edit_storage: "Edit storage",
    manage_workspace: "Manage Workspace",
    file_manager: "File manager",
    resize_files_split: "Resize file tree and preview",
    back_to_workspace: "Back to workspace",
    edit_storage_hint:
      "Storage locations of {{name}}. Every change is applied immediately.",
    edit_storage_hint_no_name: "Every change is applied immediately.",
    workspace_options: "Workspace options",
    pin_action: "Pin Workspace",
    unpin_action: "Unpin Workspace",
    workspace_root: "Workspace Root",
    tab_preview: "Preview",
    tab_agents: "Agents",
    root_hint: "Files and folders kept in this workspace.",
    storage: "Storage",
    available_storage: "Available storage",
    add_folder: "Add folder",
    clone_repo_url: "Public repository URL",
    clone_branch: "Branch or tag (optional)",
    clone_default_branch: "Default branch",
    clone_folder: "Target subfolder",
    clone_agent: "Agent for git clone",
    clone_agent_required: "Select a local agent to run the clone.",
    clone_configure_agent_soon: "Configure another agent (coming soon)",
    clone_remote_agent_soon: "Remote agent (coming soon)",
    clone_target: "Clone into storage",
    clone_target_browser: "Browser storage",
    clone_target_local: "Choose a local folder…",
    clone_target_agent: "Agent storage ({{name}})",
    clone_target_agent_selected: "Agent storage: {{name}}",
    clone_target_local_selected: "Local folder: {{name}}",
    clone_target_required: "Select a writable storage target.",
    clone_target_missing: "The selected storage is no longer available.",
    clone_target_exists: "The target subfolder already exists.",
    clone_no_agent: "No local OpenCode agent is configured. Add a local agent before cloning.",
    mount_local_hint: "The selected folder is mounted read-write at its folder name.",
    mount_local_action: "Mount folder",
    choose_local_folder: "Choose local folder…",
    clone_prepare: "Clone and inspect",
    clone_preparing: "Preparing clone…",
    clone_progress_clone: "Cloning repository with the agent…",
    clone_progress_manifest: "Reading manifest…",
    clone_progress_measure: "Measuring repository…",
    clone_progress_copy: "Copying repository into storage…",
    clone_progress_files: "Copying {{files}} files · {{size}}",
    clone_progress_agent_storage: "Keeping clone in agent storage…",
    clone_progress_agent: "Creating agent…",
    clone_progress_chats: "Creating chats…",
    clone_progress_mount: "Mounting folder…",
    clone_applying: "Applying workspace setup…",
    clone_confirm_title: "Confirm repository import",
    clone_confirm_intro: "Review what will be created. Nothing has been copied into your workspace yet.",
    clone_summary_repo: "Repository",
    clone_summary_workspace: "Workspace",
    clone_summary_agent: "Agent",
    clone_summary_chats: "Chats",
    clone_summary_files: "{{files}} files{{size}}",
    clone_manifest_warning: "The manifest is untrusted repository content. It can configure chats and an agent, but cannot provide commands, scripts, credentials, or server URLs.",
    clone_manifest_present: "A workspace manifest was found. This clone copies repository files only; it does not create chats or agents.",
    clone_manifest_none: "No workspace manifest was found. Only repository files will be copied.",
    clone_browser_hint: "The repository is copied into this workspace's browser storage.",
    clone_review_action: "Copy into workspace",
    clone_confirm_action: "Create workspace",
    clone_new_session: "New session",
    clone_agent_connection: "Create the agent using this local connection",
    clone_continue: "Continue",
    clone_discard: "Discard",
    clone_discarded: "Clone discarded.",
    kind_git: "Git repository",
    sources_included: "Included",
    source_included_hint:
      "Created automatically with the workspace and cannot be removed here.",
    row_pending: "Pending",
    row_working: "Working…",
    row_done: "Done",
    row_failed: "Failed · {{message}}",
    clone_row_remove: "Remove source",
    advanced: "Advanced",
    create_applying: "Creating workspace…",

    mounts: "Folders",
    no_mounts: "Add a folder from any source to this workspace.",
    remove_mount: "Remove folder",
    mount_source: "Source",
    mount_source_path: "Folder in the source",
    mount_parent: "Folder in the workspace",
    make_read_only: "Make read-only",
    make_writable: "Make writable",
    make_source_read_only: "Make source read-only",
    make_source_writable: "Make source writable",
    source_read_only_error: "This source is read-only.",
    source_read_only: "Read-only source",
    source_unavailable: "This source is unavailable.",
    source_read_only_hint: "Block writes and deletions in this source.",
    mount_read_only_error: "This mount is read-only.",
    cannot_move_mount: "Mounted folders cannot be moved.",
    mount_read_only: "Read-only",
    mount_read_only_hint: "Do not allow changes through this mount.",
    folder_picker_up: "Up one level",
    folder_picker_loading: "Loading folders…",
    folder_picker_empty: "No subfolders here.",
    folder_picker_result: "Mounts at {{path}}",
    folder_picker_error: "Could not load folders.",
    mount_source_required: "Select a source.",
    mount_target_folder: "The workspace already has a folder at {{path}}.",
    mount_target_nonempty: "The folder {{path}} already contains files.",
    mount_target_file: "A file already exists at {{path}}.",
    mount_target_covers: "The folder {{path}} already contains a mounted folder.",
    mount_target_nested: "{{path}} is inside the mounted folder {{mount}}.",
    mount_target_reserved: "The folder {{path}} is reserved for chat uploads.",
    attached_chats: "Chats",
    attached_items: "Attached chats, agents and sessions",
    no_attached_chats: "No chats attached yet.",
    attach_chat: "Attach chat",
    attach_chat_error: "Could not attach the chat to the workspace",
    attach_session_error: "Could not attach the session to the workspace",
    new_chat: "New chat in this workspace (inherits its settings)",
    detach_chat: "Detach chat",
    attach_chat_hint: "Attach any chat to this workspace.",
    attach_agent: "Attach agent",
    attach_agent_hint:
      "Attach an agent to this workspace. The agent can then use it as a bridge workspace.",
    attach_agent_session: "Attach Agent Session",
    attach_agent_session_hint:
      "Pick the sessions of this agent that belong to this workspace. Other workspaces keep their own list.",
    attach_agent_session_picker_hint:
      "Pick a session to attach to this workspace. Its agent is attached too when it is not in the workspace yet.",
    no_unattached_sessions: "Every session is already attached to this workspace.",
    session_attached: "{{name}} attached to this workspace.",
    no_available_agents: "No unattached agents available.",
    agents: "Agents",
    agent: {
      title: "Agent",
      current: "Current choice: {{agent}}",
      read_only:
        "Adding or editing agents needs the Advanced experience level. The current agent stays connected.",
      browser_title: "In-browser Pi agent",
      browser_description:
        "Runs in the browser. No shell, but it can read and write files in the workspace.",
      opencode_title: "OpenCode server",
      opencode_description:
        "Connect to an OpenCode server by address and use it with Chat AI.",
      remote_title: "Remote agent",
      remote_description:
        "The GWDG HPC agentic service agent that also appears in the sidebar.",
      choose_existing: "Choose an existing agent",
      add_new: "Add new agent",
      no_agents: "No agents of this kind yet.",
      in_use: "In use",
      available: "Available",
      back: "Back",
    },
    no_attached_agents: "No agents attached yet.",
    detach_agent: "Detach agent",
    chat_workspaces: "Workspace",
    chat_workspaces_attached_hint:
      "This chat is attached to {{names}} and can use all files there.",
    access_storage: "Access storage",
    access_storage_hint:
      "The model may read the files of this chat and of its attached workspaces. It may always write in this chat; an attached workspace has its own switch below.",
    access_storage_off_hint:
      "The model gets no file tools. Attachments are still included in the message where their text can be read.",
    workspace_write_access_hint:
      "Let the model change files in the attached workspaces.",
    memory_group_title: "Memory",
    memory_group_hint:
      "New chats in this workspace inherit this memory group unless they choose their own group.",
    memory_group_label_for: "Memory group for {{workspace}}",
    settings_title: "Local agent",
    attach_from_workspace: "Attach from workspace",
    attach_from_workspace_hint:
      "Pick a file from an attached workspace and add it to this message.",
    attach_from_workspace_loading: "Loading files…",
    sidebar_title: "Workspaces",
    new_workspace: "New workspace",
    empty_sidebar_title: "Create a workspace",
    create_title: "Create workspace",
    name_label: "Workspace name",
    name_placeholder: "e.g. Research",
    create_workspace: "Create workspace",
    apply_changes: "Apply Changes",
    apply_applying: "Saving…",
    create_tree_title: "Workspace",
    create_add: "Add to workspace",
    create_empty_hint:
      "Nothing added yet — pick a folder or a repository on the left.",
    create_sources_hint:
      "Pick a folder or clone a repository — it appears in the workspace.",
    name_required: "Enter a workspace name",
    name_prompt: "Select a name for your workspace",
    name_taken: "A workspace with this name already exists",
    create_error: "Could not create the workspace",
    update_error: "Could not save the workspace",
    not_found: "Workspace not found",
    files_title: "Workspace files",
    detach: "Detach",
    detach_hint: "Detach this folder from the workspace",
    detach_mount_only:
      "Only a folder mounted into this workspace can be detached",
    kind: "Workspace",
    chat_count_one: "{{count}} chat",
    chat_count_other: "{{count}} chats",
    empty_title: "No chats in this workspace yet",
    empty_body: "Write a prompt below to start the first chat here.",
    composer_placeholder: "Ask anything — starts a new chat in {{name}}",
    files_tab: "Files",
    preview_tab: "Preview",
    storage_browser_private: "Private to this workspace",
    repositories: "Repositories",
    repositories_count_one: "{{count}} repository",
    repositories_count_other: "{{count}} repositories",
    storage_mcp_servers: "MCP servers",
    connect_mcp: "Connect MCP server",
    clone_repository: "Clone repository",
    mcp_transport_streamable_http: "Streamable HTTP",
    mcp_transport_sse: "SSE",
    delete_workspace: "Delete Workspace",
    delete_confirm:
      "Delete this workspace? Its source list and transfer history are removed. Device files stay on this device; Arcana files stay in their collection.",
    delete_error: "Could not delete the workspace",
    sources: "Sources",
    source_browser: {
      title: "Storage locations",
      source_broken: "{{name}} is not working right now.",
      source_needs_permission:
        "{{name}} has lost access permission — reconnect the folder and allow access. After a browser restart, choose “Allow on every visit” so the permission persists.",
      permission_expired_hint:
        "Browser permission for this folder expired. Reconnect and choose “Allow on every visit” in the browser prompt so it stays accessible after a restart.",
      reconnect: "Reconnect",
      source_unreachable:
        "{{name}} could not be reached — the service is not answering right now.",
      source_error_detail: "{{name}} could not be opened: {{detail}}",
      device: "Your Device",
      chats: "Browser",
      mcp: "MCP",
      saia_fs: "SAIA-FS",
      saia_hint: "Your cloud HPC storage",
      rag: "SAIA RAG",
      rag_hint: "Your document collections",
      rag_empty: "No collections yet",
      rag_new_collection: "New collection",
      rag_new_collection_placeholder: "Collection name",
      rag_create: "Create",
      rag_delete_confirm: "Delete collection and all its files",
      rag_manage_members: "Share / manage access",
      rag_role_owner: "owner",
      rag_role_editor: "editor",
      rag_role_reader: "reader",
      rag_kind_user: "user",
      rag_kind_group: "group",
      rag_members_title: "Access to {{name}}",
      rag_members_hint:
        "The owner can appoint editors and share the collection with groups.",
      rag_members_empty: "Only you have access so far.",
      rag_add_member: "Add a person or group",
      rag_member_placeholder: "Username, e-mail or group",
      rag_member_kind: "Principal",
      rag_member_role: "Role",
      rag_add_member_action: "Add",
      rag_remove_member: "Remove access",
      rag_members_close: "Close",
      add_to_workspace: "Add to Workspace",
      add_to_workspace_count: "Add to Workspace ({{count}})",
      unmount: "Unmount",
      unmount_count: "Unmount ({{count}})",
      unmount_hint:
        "Remove this folder from Chat AI entirely — every workspace stops using it and it leaves this list. You can add it again at any time.",
      selected_one: "{{count}} selected",
      selected_many: "{{count}} selected",
      empty: "Nothing here yet",
      add_current_folder: "Add this folder to the workspace",
      add_current_dir: "Add current dir to workspace",
      empty_folder_hint:
        "The folder is empty now, but it stays linked: files you create or upload here later appear in it.",
      loading: "Loading...",
      unavailable: "This source is unavailable.",
      back: "Back",
      select_all: "Select all",
      clear: "Clear",
      add_device_folder: "Add folder from this device",
      device_empty_title: "There's nothing here yet.",
      device_empty_body:
        "Drag and drop a folder here, or click to mount one from this device.",
      device_drop_rejected:
        "That drop did not carry a folder. Click to mount a folder from this device.",
      in_workspace: "In workspace",
      untitled_chat: "Untitled chat",
      pick_source: "Pick a source on the left to browse its files.",
      added: "Added {{count}} items",
      added_one: "Added {{count}} item",
      added_other: "Added {{count}} items",
      add_failed: "{{count}} items failed",
      add_failed_one: "{{count}} item failed",
      add_failed_other: "{{count}} items failed",
      adding_progress: "Adding {{done}} of {{total}}…",
      folders_one: "{{count}} folder",
      folders_other: "{{count}} folders",
      chats_count_one: "{{count}} chat",
      chats_count_other: "{{count}} chats",
      collections_one: "{{count}} collection",
      collections_other: "{{count}} collections",
      servers_one: "{{count}} server",
      servers_other: "{{count}} servers",
      usage: "{{used}} of {{quota}} used",
      chat_usage: "{{used}} of {{quota}} used — shared with this app",
    },
    storage_badge_browser: "browser",
    storage_badge_device: "device",
    storage_badge_mcp: "MCP",
    storage_badge_agent: "agent",
    storage_badge_saia: "SAIA",
    storage_badge_rag: "RAG",
    add_source: "Add source",
    source_kind: "Source type",
    choose_folder: "Choose folder…",
    choose_folder_import: "Import folder (copy)…",
    no_sources: "Add a local folder, a Git repository, or an MCP server.",
    select_source: "Select a source to browse its files.",
    source_label: "Label",
    source_folder: "Folder",
    choose_folder_required: "Choose a folder first.",
    no_folder_chosen: "No folder chosen yet.",
    source_browser_label: "Browser storage",
    kind_browser: "Browser",
    kind_local: "Local folder",
    kind_agent: "Agent filesystem",
    kind_chat: "Chat folder",
    "kind_arcana-filesystem": "Arcana filesystem",
    kind_mcp: "MCP",
    "kind_saia-fs": "SAIA filesystem",
    "kind_saia-rag": "SAIA document collections",
    local_hint:
      "The browser asks for access to the folder. The folder stays on this device and is never uploaded.",
    local_import_hint:
      "Firefox does not allow live access to a local folder. The folder will be copied into this workspace's browser storage; later changes in the original folder are not synced back.",
    import_progress: "Importing files… {{done}} / {{total}}",
    local_unsupported: "This browser cannot open local folders.",
    local_insecure:
      "Opening local folders needs a secure page: use https:// or http://localhost.",
    local_aborted:
      "No folder was taken over. If no dialog appeared, Chrome blocked the folder dialog or the system file dialog could not open. Check the site permission for editing files and use a normal project folder, not your whole home or downloads folder.",
    mcp_endpoint: "MCP endpoint",
    mcp_transport: "Transport",
    mcp_allowlist: "Tool allowlist (comma separated, optional)",
    mcp_hint:
      "Use an MCP server with streamable-HTTP or SSE transport and CORS headers. Only file tools it advertises are used.",
    mcp_required: "Enter an MCP endpoint",
    device_only_hint: "This source is available on this device only.",
    device_only: "This device only",
    unavailable_on_device: "Unavailable on this device",
    reconnect: "Reconnect folder",
    status_error: "Error",
    root: "Root",
    retry: "Retry",
    refresh: "Refresh",
    empty_folder: "This folder is empty.",
    folder_open_failed: "Could not open “{{name}}”",
    drop_hint: "Drop files here to copy them into this source.",
    load_more: "Load more",
    select_all: "Select all",
    clear_selection: "Clear selection",
    selected_count_one: "{{count}} item selected",
    selected_count_other: "{{count}} items selected",
    download: "Download",
    downloading: "Saving files…",
    preview_too_large: "This file is too large to preview.",
    preview_too_large_hint:
      "Preview is limited to {{limit}}. Download the file to open it.",
    preview_unavailable: "No preview is available for this file type.",
    mode_preview: "Preview",
    mode_edit: "Edit",
    render_typst: "Render Typst",
    show_source: "Show source",
    unsaved_changes: "Unsaved changes",
    no_unsaved_changes: "All changes saved",
    revert_changes: "Revert changes",
    read_only_file: "This file is read-only.",
    read_only_badge: "Read-only",
    save_failed: "Could not save: {{message}}",
    remove_source: "Remove source",
    remove_source_confirm:
      "Remove this source from the workspace? Files themselves are not deleted.",
    transfer_title: "Transfer files",
    transfer_summary:
      "{{strategy}} {{count}} item(s) ({{size}}) from {{from}} to {{to}}?",
    transfer_move_note:
      "The original is deleted only after the copy is verified.",
    transfer_copy_note: "The original stays in the source.",
    transfer_move: "Move",
    transfer_copy: "Copy",
    move_to: "Move to…",
    move_selection_hint_one:
      "Move the selected item to another source? The original is deleted only after the copy is verified.",
    move_selection_hint_other:
      "Move the {{count}} selected items to another source? The original is deleted only after the copy is verified.",
    delete_file_confirm: "Delete this file? This cannot be undone.",
    delete_folder_confirm:
      "Delete this folder and everything inside it? This cannot be undone.",
    delete_selection_confirm_one:
      "Delete the selected item? This cannot be undone.",
    delete_selection_confirm_other:
      "Delete the {{count}} selected items? This cannot be undone.",
    delete_success: "Deleted {{name}}.",
    delete_selection_success_one: "Deleted {{count}} item.",
    delete_selection_success_other: "Deleted {{count}} items.",
    move_to_hint: "Move “{{name}}” to another source? The original is deleted only after the copy is verified.",
    move_to_target: "Destination source",
    move_to_no_targets: "Add another source first.",
    transferring: "Transferring…",
    transfer_success_one: "Transferred {{count}} item.",
    transfer_success_other: "Transferred {{count}} items.",
    transfer_blocked: "This transfer cannot be started.",
    transfer_conflict: "“{{name}}” already exists at the destination.",
    transfer_conflict_many:
      "{{count}} items already exist at the destination.",
    transfer_multiple_sources: "several sources",
    git: {
      button: "Git",
      button_hint: "Git actions for {{path}}",
      button_unsupported: "Git needs a writable browser, device or SAIA filesystem folder.",
      menu_title: "Git",
      folder_label: "Folder",
      reading_status: "Reading repository…",
      unsupported_source:
        "Git works in the workspace's own storage, a folder from this device and the SAIA filesystem.",
      not_a_repository: "This folder is not a Git repository yet.",
      changes: "Changes",
      changes_hint: "Stage, discard and commit",
      branches: "Branches",
      branches_hint: "Create, switch and delete branches",
      remote: "Remote",
      remote_hint: "URL, credentials, fetch, pull and push",
      history: "History",
      history_hint: "Commits of this branch",
      refresh: "Refresh",
      refresh_hint: "Read the status again",
      init: "Initialise repository",
      init_hint: "Create a new .git folder here",
      init_done: "Repository initialised.",
      clone: "Clone repository",
      clone_hint: "Copy an existing repository into this folder",
      clone_action: "Clone",
      clone_done: "Repository cloned.",
      folder_scope:
        "Git acts on the folder selected in the file manager, not on a single file.",
      detached: "detached HEAD",
      clean: "Nothing to commit, working tree clean.",
      change_count_one: "{{count}} change",
      change_count_other: "{{count}} changes",
      working: "Working…",
      staged_section_one: "Staged ({{count}})",
      staged_section_other: "Staged ({{count}})",
      unstaged_section_one: "Changes ({{count}})",
      unstaged_section_other: "Changes ({{count}})",
      stage: "Stage",
      unstage: "Unstage",
      stage_all: "Stage all",
      unstage_all: "Unstage all",
      nothing_staged: "Nothing is staged.",
      nothing_unstaged: "No unstaged changes.",
      discard: "Discard",
      discard_confirm: "Discard the changes in “{{name}}”?",
      discard_untracked_confirm:
        "Delete the untracked file “{{name}}”? This cannot be undone.",
      commit_message: "Commit message",
      commit_message_placeholder: "Describe the change",
      author_name: "Author name",
      author_email: "Author email",
      commit: "Commit {{count}}",
      commit_done: "Committed.",
      repository_url: "Repository URL",
      branch_optional: "Branch (optional)",
      shallow: "Shallow clone",
      credentials_optional: "Credentials (optional)",
      credentials_this_session: "Credentials for this session",
      credentials_remembered:
        "Credentials are kept in memory until you close the app.",
      forget_credentials: "Forget",
      credentials_memory_only:
        "Credentials stay in memory for this session and are never stored.",
      public_proxy_no_credentials:
        "A public CORS proxy is configured, so credentials cannot be sent. Set gitCorsProxy to your own proxy to use a token.",
      username: "Username",
      token: "Token or password",
      current_branch: "Current branch:",
      local_branches: "Local branches",
      remote_branches: "Remote branches",
      no_branches: "No local branches yet.",
      head: "current",
      delete_branch: "Delete branch",
      new_branch: "Create a branch",
      create_branch: "Create",
      checkout_new_branch: "Switch to it right away",
      branch_created: "Created branch {{name}}.",
      branch_checked_out: "Switched to {{name}}.",
      branch_deleted: "Deleted branch {{name}}.",
      remote_url: "Remote URL",
      remote_saved: "Remote saved.",
      no_remote: "Add a remote URL to fetch, pull or push.",
      fetch: "Fetch",
      pull: "Pull",
      push: "Push",
      fetch_done: "Fetched the remote.",
      pull_done: "Pulled the remote.",
      push_done: "Pushed the branch.",
      commit_total_one: "{{count}} commit",
      commit_total_other: "{{count}} commits",
      history_empty: "This branch has no commits yet.",
      no_message: "(no message)",
      unknown_author: "Unknown author",
      error: {
        generic: "The Git operation failed.",
        unsupported_provider: "This source does not support Git.",
        read_only_provider: "This folder is read-only, so Git cannot write to it.",
        not_a_repository: "This folder is already a Git repository.",
        empty_folder: "Clone needs an empty folder.",
        auth_required: "The remote rejected the credentials.",
        proxy_credentials:
          "Credentials are not sent through the public CORS proxy. Configure your own proxy first.",
        empty_commit: "There is nothing staged to commit.",
        provider_error: "The source reported an error.",
        git_unavailable:
          "The Git client cannot be loaded: this front-end build is missing its Git library. Reload after the deployment has been rebuilt.",
      },
    },
  },

  // Landing page
  landing: {
    title: "You are not logged in",
    description: "Please login to use Chat AI.",
    reasonsTitle: "You can login if you are:",
    reasons: {
      deleted: "• member of a German university or research institution",
      outdatedLink: "• member of an organization in DFN",
      incorrectId: "• a registered user in AcademicCloud",
      historyCleared: "• granted access by the GWDG",
    },
    reassurance: "Simply use the button below to log in.",
    buttonText: "Login with AcademicCloud SSO",
  },
  not_found: {
    title: "404: Conversation Not Found",
    description:
      "Oops! It seems like you're trying to access a conversation that doesn't exist in your chat history.",
    reasonsTitle: "This might happen because:",
    reasons: {
      deleted: "• The conversation was deleted",
      outdatedLink: "• You're using an outdated or invalid link",
      incorrectId: "• The conversation ID in the URL is incorrect",
      historyCleared: "• Your chat history was cleared",
    },
    reassurance:
      "Don't worry! You can start a new conversation by clicking the button below.",
    buttonText: "Go to chat",
  },
  file_preview: {
    no_file: "No file to preview",
    no_data: "No data available",
    no_content: "No content available",
    unsupported: "Unsupported file type",
    error: "Error: {{message}}",
    error_display: "Error displaying content: {{message}}",
    csv_parse_failed: "Failed to parse CSV content",
    image_failed: "Failed to load image",
    video_failed: "Failed to load video",
    video_unsupported: "Your browser does not support the video tag.",
    show_source: "Show source",
    show_preview: "Show preview",
    html_mode: "HTML rendering",
    html_strict: "Strict",
    html_relaxed: "Relaxed",
    html_relaxed_hint:
      "Strict only shows the page; relaxed also runs its scripts. Network access follows the \"Load external references\" preference, as in rendered HTML blocks.",
    html_relaxed_warning:
      "This page can run scripts and load external resources.",
    pdf_failed: "Failed to display PDF",
    pdf_mobile_title: "PDF preview is not available on mobile devices",
    pdf_mobile_hint: "Please use a desktop browser to preview PDF files",
    pdf_original_title: "Original PDF Preview",
    pdf_page: "Opened at page {{page}}",
    pdf_original_hint: "This PDF hasn't been processed yet. Click \"Process\" to extract text content.",
    pdf_missing_title: "PDF content not available",
    pdf_missing_hint: "The original PDF file data is not available for preview",
    zoom_in: "Zoom in",
    zoom_out: "Zoom out",
    zoom_reset: "Reset zoom to 100%",
    docx_failed: "Failed to display Word document",
    describe_image: "Describe image",
    describe_unavailable: "No vision model is available for this deployment",
    describe_byline: "Automatically described with {{model}}",
    describe_opened: "Opened {{name}}",
    describe_saved: "Saved {{name}}",
    describe_downloaded: "Downloaded {{name}}",
    describe_failed: "Could not describe the image: {{message}}",
    save: "Save to device",
    save_failed: "Failed to download file",
    download_aria: "Download file",
    close_aria: "Close",
  },
  typst: {
    rendering: "Rendering Typst document...",
    render_error:
      "Failed to render Typst document. Showing source instead:",
    missing_files:
      "These referenced files could not be read: {{files}}",
    files_truncated:
      "Some referenced files were skipped because the document loads too many or too large files.",
  },
  latex: {
    download_failed: "Failed to download the LaTeX document.",
    rendering: "Rendering LaTeX document...",
    render_error:
      "Failed to render LaTeX document. Showing source instead:",
  },
  wasm_download: {
    title: "Download {{feature}} renderer?",
    body: "Rendering this block downloads WebAssembly and fonts the first time. They stay in your browser cache afterwards.",
    size: "About {{size}} MB",
    confirm: "Download and render",
    keep_code: "Keep as code",
    feature_typst: "Typst",
    feature_latex: "LaTeX",
    feature_tikz: "TikZ",
    feature_graphviz: "Graphviz",
  },
  graphviz: {
    rendering: "Rendering Graphviz diagram...",
    render_error: "Failed to render Graphviz diagram.",
  },
  vega: {
    rendering: "Rendering chart...",
    render_error: "Failed to render Vega-Lite chart.",
    external_blocked: "This chart loads external data from {{url}}. Enable external references to render it.",
  },
  chartjs: {
    rendering: "Rendering chart...",
    render_error: "Failed to render Chart.js chart.",
  },
  // Announcement
  announcement: "",
  // Editable tool forms
  tool_form: {
    submit: "Run tool",
    sending: "Running...",
    reset: "Reset",
    edit: "Edit",
    tool_call: "Tool call",
    select_placeholder: "Select…",
  },
  // Theme selector (footer): light/dark plus any extra brand themes
  theme: {
    label: "Switch theme",
    light: "Light",
    dark: "Dark",
    brand_themes: "Brand themes",
  },
  // Brand consent gate and its later settings section
  consent: {
    terms_checkbox: "I have read the terms of use.",
    terms_required: "Please accept the terms of use to continue.",
    continue: "Continue",
    back: "Back",
    save: "Save and continue",
    settings_title: "Your consents",
    settings_intro:
      "Participation is voluntary. You can change these choices at any time.",
    accepted_on: "Accepted on {{date}}.",
    not_accepted_yet: "Not accepted yet on this device.",
  },
  // Dev-only preview at /dev/tool-form
  tool_form_demo: {
    title: "Tool form test",
    description:
      "Development-only preview of the form that tool results render in a chat. Submitting shows the values here instead of sending a message.",
    submitted: "Submitted values",
  },

  // Footer: language picker, PWA install, bug report
  language: {
    label: "Language",
    automatic: "Automatic (browser language)",
    auto_short: "Auto",
    english: "English",
    german: "German",
  },
  pwa: {
    install: "Install this app",
  },
  // Brand-owned information pages (/about, /accessibility) and the sitemap
  info: {
    back_to_chat: "Back to chat",
    page_external: "This page is provided by the institution behind this app.",
    open_page: "Open the page",
  },
  about: {
    title: "About",
  },
  accessibility: {
    title: "Accessibility",
  },
  sitemap: {
    title: "Sitemap",
    general: "General",
    pages: "Information",
  },
  bug_report: {
    title: "Report a problem",
    intro:
      "Describe what happened. The report goes to the operators of this service, together with the page address and your browser version.",
    type_label: "Type",
    type_bug: "Bug",
    type_feedback: "Feedback",
    type_accessibility: "Accessibility",
    type_other: "Other",
    message_label: "Description",
    message_placeholder:
      "What did you do, what did you expect, and what happened instead?",
    screenshot_label: "Screenshots (optional)",
    screenshot_hint: "Up to {{count}} files, {{size}} each (PNG, JPEG or WebP).",
    email_label: "Contact address (optional)",
    email_placeholder: "you@example.org",
    diagnostics_label: "Diagnostics that will be sent",
    unavailable:
      "This deployment has no feedback receiver, so the report cannot be sent. You can copy it and pass it on to the operator instead.",
    copy: "Copy report",
    copied: "Copied",
    sent: "Thank you — the report was sent.",
    success: "Report sent.",
    sending: "Sending…",
    submit: "Send report",
    error_type: "Only PNG, JPEG and WebP images can be attached.",
    error_size: "Each screenshot may be at most {{size}}.",
    error_count: "You can attach at most {{count}} screenshots.",
    error_description: "Please describe the problem.",
    error_rejected:
      "The report was rejected. Please shorten it or remove an attachment.",
    error_failed: "The report could not be sent. Please try again later.",
  },
};
