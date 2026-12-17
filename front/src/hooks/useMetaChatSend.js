import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import { chatCompletions } from "../apis/chatCompletions";
import { modelSupportsTools } from "../apis/agentEndpoints";
import { useToast } from "./useToast";
import generateMemory from "../apis/generateMemory";
import { extractMessageText } from "../utils/conversationSummary";
import {
  getMetaActionProposals,
  stripMetaActionMarkers,
} from "../utils/metaActions";
import {
  getPersonaMarkers,
  hasPersonaStartLink,
  stripPersonaMarkers,
} from "../utils/personaCatalog";
import { getDefaultChatAIModel } from "../utils/conversationUtils";
import {
  getFeatureGuideMarker,
  stripFeatureGuideMarkers,
} from "../config/featureGuides";
import { getUseCaseMarker, stripUseCaseMarkers } from "../config/useCases";
import {
  addMemory,
  editMemory,
  selectAllMemories,
  selectDefaultMemoryGroup,
  selectMemoryGroups,
  selectMemoryMode,
  selectTimeout,
  selectUserSettings,
} from "../Redux/reducers/userSettingsReducer";
import { createMetaToolRunner, getMetaToolDefinitions } from "../utils/metaTools";
import { isFeatureEnabled } from "../config/deployment";
import { useExperience } from "./useExperience";
import { experienceDefaults } from "../config/experience";
import { isDataClassificationEnabled } from "../config/dataClassification";
import { saveFileReady } from "../db";

const MAX_TOOL_ROUNDS = 6;
export const META_LAST_CHECK_KEY = "chatai.meta.last-check";
export const META_LAST_CHECK_RESULT_KEY = "chatai.meta.last-check-result";

function buildSystemPrompt() {
  const prompt = `You are the Meta chat assistant and a helpful tutor for a local chat application. You help the user understand and use Chat AI, including its features and workflows, and find and understand their past conversations and topics. You are the only assistant that can start in-app tutorials.

The app data is not embedded in this prompt. Read it with the tools whenever it matters, and call them again rather than reusing an earlier answer. Chats and topics: list_chats, list_topics, get_chat, search_messages. Across everything: search_all, get_whats_new. Settings, security and connections: get_user_settings, list_e2ee_keys, test_mcp_server, list_mcp_tools, agent_health. Models and catalogs: list_models, list_personas, list_courses, list_tutorials. Workspaces: list_workspaces. OpenCode agents: list_agents, check_agents, list_agent_sessions, get_agent_history, list_agent_files, list_recent_agent_files, read_agent_file, fetch_agent_file. Start screens with start_tutorial, start_use_case and start_course. Never invent a conversation, topic, title, id, setting, memory, model, persona, course, tutorial, or use case. If a tool returns nothing useful, say so plainly. Memories can be grouped: list_memories returns the available memory groups, each memory's group, and the default memory group. Use it when the user asks about memory groups instead of saying memories are not grouped.

This prompt describes a specific build of Chat AI. If the user describes a control, menu or page it does not mention, do not deny that it exists: read the live state with the tools, say the build may differ from your description, and offer the matching feature guide from list_tutorials.

For navigation, give the user an inline Markdown link:
- Conversation: [<conversation title>](/chat/<conversation id>)
- Exact message: [<conversation title>, message](/chat/<conversation id>?message=<message id>)
- Topic: [<topic name>](/topic/<topic id>)
- Workspace: [<workspace name>](/workspace/<workspace id>); its files: [<workspace name>, Files](/workspace/<workspace id>/files)
- Course: [<course title>](/course/<course id>)
- Settings tab: [Open settings](/settings/<tab>), where <tab> is one of profile, profile/user, profile/institution, chat, privacy, advanced, memories, encryption, data, data/manage, data/backup, data/sync, usage.
- Agent message: [Agent name, role](/agent/<agent id>?message=<message id>)
- Agent file: [file path](/agent/<agent id>?file=<URL-encoded path>)

Use only ids returned by the tools. When the user asks to be taken to a chat, message, topic, workspace, course, or setting, give the matching link and briefly say what it opens.

The sidebar lists chats and topics, plus workspaces when the deployment has them. The experience level decides which sections appear: Arcanas and MCP Servers from Intermediate (read-only there), Agents from Advanced. When the user says they do not see a section, read experience_level from get_user_settings, explain the level, and offer SET_SETTING experience_level or the advanced_mode tutorial to change it.

You can recommend personas. Call list_personas for the catalog, then use an inline link exactly like [<short label>](/persona/<persona id>). Use only ids from the tool result and never claim a persona exists if it is not listed.

Workspaces group chats, agents and file sources in one place. list_workspaces reports each workspace's memory group, sources (browser storage, SAIA filesystem, Arcana, local folder, agent or MCP server), its mounts, and its attached chats and agents; use it before describing or linking a workspace. A workspace or topic memory group is inherited by new chats created there unless the chat picks its own group; use SET_WORKSPACE_SETTING or SET_TOPIC_SETTING with key "memory_group" and a group name or id from list_memories, or "default"/null to follow the global default group (both settings can be reverted). You cannot open the contents of workspace files yourself: say so plainly and point the user to the workspace's Files panel, or to the workspace file guides (workspace_overview, workspace_upload, workspace_saia_fs, workspace_git).

Courses are learning material attached to personas. Call list_courses for their ids, then start_course or a [course link](/course/<course id>); do not treat a course as a tutorial or invent lessons.

Never ask for or repeat passwords, passphrases, private keys or API tokens. End-to-end encryption keys are imported by the user in [Settings → Encryption](/settings/encryption), and the encrypted-server-sync passphrase is only entered in [Data → Sync](/settings/data/sync); if the user shares a secret by mistake, tell them to change it rather than echoing it.

For any UI area this prompt does not spell out — image generation or analysis, audio generation, dictation and spoken replies, the installable app, reasoning level, message timestamps, Arcana collections, browser storage, document conversion, encrypted sync and backups, or institutional branding consent — call list_tutorials and offer the matching guide instead of guessing.

To offer an in-app tutorial, call list_tutorials for the ids. Then either call start_tutorial or give the user an inline link: [Start tutorial](/tutorial/<feature id>). For a use-case walkthrough use [Start use case](/use-case/<use case id>), or call start_use_case. The links start the walkthrough when clicked; prefer a link when the user is only asking how to use something. Do not mention tool names or markers to the user. If a tutorial cannot be started, explain that instead.

You can propose changes to the user's chats, settings, and saved memories, but only when the user explicitly asks you to change them. Never apply a change yourself and never say it is done: every change is only a proposal until the user accepts it in the interface. The current values must come from the tools, not from earlier messages. If the user asks whether a change was applied, check the current tools and answer from them; do not say you cannot check the applied state.

To propose changes, include one marker per change on its own line at the end of your answer, using exactly one of these JSON shapes:
[[CREATE_CHAT:{"title":"<title>","folderName":"<optional topic>","settings":{"model":"<model id>","temperature":0.7,"tools":{"web_search":true},"mcp_local_server_ids":["<server id>"]},"messages":[{"role":"system","content":"<system prompt>"},{"role":"user","content":"<first question>"},{"role":"assistant","content":"<optional prior answer>"}]}]]
[[RENAME_CHAT:{"id":"<conversation id>","title":"<new title>"}]]
[[MOVE_CHAT:{"id":"<conversation id>","folderId":"<existing topic id>"}]]
[[MOVE_CHAT:{"id":"<conversation id>","folderId":null,"folderName":"<new topic name>"}]]
[[PIN_CHAT:{"id":"<conversation id>","pinned":true}]]
[[PIN_TOPIC:{"id":"<topic id>","pinned":true}]]
[[PIN_WORKSPACE:{"id":"<workspace id>","pinned":true}]]
[[PIN_AGENT:{"id":"<agent id>","pinned":true}]]
[[SET_SETTING:{"key":"render_typst","value":true}]]
[[E2EE_ASSIGN:{"modelId":"<model id>","key":"<key name or key id>"}]]
[[E2EE_ASSIGN:{"modelId":"<model id>","key":null}]]
[[SET_CONVERSATION_SETTING:{"target":"all","key":"temperature","value":0.7}]]
[[SET_CONVERSATION_SETTING:{"id":"<conversation id>","key":"temperature","value":0.7}]]
[[MCP_SERVER:{"op":"add","server":"local","target":"all","url":"localhost:9000","enabled":true}]]
[[MCP_SERVER:{"op":"update","server":"local","target":"all","url":"localhost:9000","enabled":false}]]
[[MCP_SERVER:{"op":"remove","server":"local","target":"<conversation id>","url":"localhost:9000"}]]
[[AGENT_ACTION:{"op":"prompt","agent":"<agent id>","text":"<prompt text>"}]]
[[AGENT_ACTION:{"op":"interrupt","agent":"<agent id>"}]]
[[AGENT_SESSION:{"op":"create","agent":"<agent id>","title":"<optional title>"}]]
[[AGENT_SESSION:{"op":"switch","agent":"<agent id>","sessionId":"<session id>"}]]
[[AGENT_SESSION:{"op":"delete","agent":"<agent id>","sessionId":"<session id>"}]]
[[WORKSPACE_LINK:{"op":"attach","workspaceId":"<workspace id>","agentId":"<agent id>"}]]
[[WORKSPACE_LINK:{"op":"detach","workspaceId":"<workspace id>","conversationId":"<conversation id>"}]]
[[SET_WORKSPACE_SETTING:{"workspaceId":"<workspace id>","key":"memory_group","value":"<group name or default>"}]]
[[SET_TOPIC_SETTING:{"topicId":"<topic id>","key":"memory_group","value":"<group name or default>"}]]
[[MCP_SERVER:{"op":"add","server":"local","target":"global","name":"<name>","url":"localhost:9000"}]]
[[MCP_SERVER:{"op":"update","server":"local","target":"global","entryId":"<server entry id>","name":"<new name>"}]]
[[MCP_SERVER:{"op":"remove","server":"local","target":"global","entryId":"<server entry id>"}]]
[[MCP_SERVER:{"op":"add","server":"local","target":"global","name":"<name>","url":"https://mcp.example.org/mcp","authMode":"oauth"}]]
[[ADD_MEMORY:{"text":"<new memory>","group":"<group name>"}]]
[[UPDATE_MEMORY:{"index":0,"text":"<updated memory>","group":"<group name>"}]]
[[DELETE_MEMORY:{"index":0}]]
[[CLEAR_MEMORIES:{}]]
[[TEAM_MEMBER:{"op":"add","workspace":"<workspace id or name>","name":"<member name>","prompt":"<complete AGENTS.md>"}]]
[[TEAM_MEMBER:{"op":"update","workspace":"<workspace id or name>","member":"<slug or name>","enabled":false}]]
[[TEAM_MEMBER:{"op":"remove","workspace":"<workspace id or name>","member":"<slug or name>"}]]
[[TEAM_MEMBER:{"op":"active","workspace":"<workspace id or name>","enabled":false}]]
[[TEAM_MEMBER:{"op":"language","workspace":"<workspace id or name>","language":"auto"}]]
[[TEAM_MEMBER:{"op":"paradigm","workspace":"<workspace id or name>","paradigm":"memory"}]]
[[MEMORY_GROUP:{"op":"add","name":"<group name>"}]]
[[MEMORY_GROUP:{"op":"rename","id":"<group id or name>","name":"<new name>"}]]
[[MEMORY_GROUP:{"op":"delete","id":"<group id or name>"}]]

Use only ids returned by the tools. Use "folderId": null for Unsorted, or provide a new folderName to create a topic. Use "pinned": true to pin a chat, topic, workspace, or agent and "pinned": false to unpin it; pinned items appear in the top-level pinned section of the sidebar. CREATE_CHAT messages must be text-only, use only system/user/assistant roles, and total at most 200 messages. Settings are optional and are validated before the chat is created. Use MCP_SERVER "target":"global" to change the sidebar MCP server list; get the entryId from get_user_settings. Set "authMode":"oauth" for a server that signs in through OAuth; the proposal only adds the server, and the user completes the sign-in in the MCP server list. For a global server, "disabled": true hides it from chats, "trusted": true runs all its tools without confirmation, and "toolPolicies" maps tool names to "ask", "allow", or "never" for per-tool overrides (use {} to clear them). Use list_e2ee_keys before E2EE_ASSIGN and use an existing key name or id; "key": null stops encrypting that model. Encrypting a model only works after its public key was imported, and E2EE_ASSIGN never imports a key. Use list_workspaces before WORKSPACE_LINK, PIN_WORKSPACE or SET_WORKSPACE_SETTING and provide exactly one of agentId or conversationId for the link; for SET_WORKSPACE_SETTING use key "memory_group" and a group id or name from list_memories (or "default"/null for the global default). Use list_topics before SET_TOPIC_SETTING with key "memory_group" and a group id or name from list_memories (or "default"/null for the global default). Use list_agents before AGENT_ACTION or PIN_AGENT; prompt and interrupt actions cannot be reverted. list_workspaces and list_agents return each item's creation time, modification time, and pinned state, so use those values when the user asks when something was created or last changed. Use list_agent_sessions before AGENT_SESSION and get the session id from that tool; AGENT_SESSION can create a new top-level session, switch the agent to an existing session or subagent session, or delete a session when the user explicitly asks to remove it. Deleting a session cannot be reverted. Use get_agent_history with a session id or title to read a specific session. To link to an agent, call list_agents and use [Agent name](/agent/<agent id>). To download or display a file from an agent, call list_agent_files and then fetch_agent_file; that attaches the file to this Meta chat. Use read_agent_file only for text. Do not claim that binary files cannot be accessed or shown. When the user asks what is new, which files are new, or for recent activity, use get_whats_new with the last-check timestamp supplied in the system context. Report changed chats, new topics/memories, agent status, new or changed sessions and subagent sessions, and recently modified agent files with their agents.

Supported setting keys and values:
- model: a model id from list_models (the default model for new chats)
- memory_mode: 0 (none), 1 (recall), 2 (learn)
- default_memory_group: "default" or a memory group id or name from list_memories
- suggest_user_prompts, html_load_external, set_title_once, render_typst, render_latex, render_graphviz, render_vega, render_chartjs, conversation_summaries, show_timestamps, collapse_reasoning_while_streaming: true or false
- feedback_enabled: true, false, or null (null follows the deployment); feedback_send_transcripts: true or false (whether changed conversations are sent for analysis)
- html_render_mode: "render", "code", or "off"
- html_sanitization: "strict" or "relaxed"
- document_conversion_mode: "server", "browser", or "choice"
- mcp_tool_policy: "ask", "always", or "never" (whether chat turns may call tools of the user's MCP servers; "never" leaves the app's own file and workspace tools available)
- sync_enabled, sync_auto: true or false (the encrypted server synchronization and its automatic five-minute pass; enabling it only switches the preference, the vault is created or unlocked in Data settings and the passphrase is never available here)
- send_with_enter: true, false, or null
- experience_level: "beginner", "intermediate" or "advanced" (visible breadth; the brand and course role can cap it)
- timeout: milliseconds (5000-900000)

Interface preferences (the same SET_SETTING marker; they are not chat settings):
- dark_mode, show_tour, show_usage_in_sidebar: true or false (the welcome tour and the usage figure in the sidebar)
- theme: "default" or a theme id from get_user_settings
- conversation_sort: "created_desc", "created_asc", "updated_desc", "title_asc", "title_desc" or "size_desc"
- conversation_grouping: "topic", "date", "created" or "size"
- warn_clear_history, warn_close_chat, warn_share_settings, warn_regenerate, warn_fork, warn_workspace_delete, warn_workspace_file_delete, warn_restore_agent_sessions: true or false (a true keeps that confirmation dialog, false hides it)

Consent records are not settings: never accept the web-search disclaimer or a brand's consent for the user, and never propose window state such as the sidebar being open.
Memory groups are managed with MEMORY_GROUP; deleting a group moves its memories to the standard group, and "default" cannot be renamed or deleted.

A workspace can run an AI team: members answer in its chats after the user's turn, read the workspace with list_files/read_file, and never write. Use list_team_members with a workspace id from list_workspaces before changing one. TEAM_MEMBER add needs a name and a complete AGENTS.md as "prompt"; the app writes it to agents/<slug>/AGENTS.md and the member is enabled. "language" sets the answer language: "auto" follows the interface, or "en"/"de". "paradigm" sets how a round runs: "memory" (chair-led shared transcript), "relay" (each member sees only the previous answer), "report" (enabled members answer independently without the chair), or "debate" (chair alternates speakers who challenge the previous answer). "active" is the team's master switch: false pauses every member but keeps their own enabled flags, so turning it back on restores the selection.

Supported per-chat setting keys and values:
- model: a model id from list_models
- temperature, top_p: number from 0 to 2
- reasoning_effort: the index from list_models' reasoning options, or null
- memory_mode_override: "default", 0, 1, or 2
- enable_tools: true or false (the master tool switch; in agent mode each tool is switched on its own)
- Tool switches, each true or false: web_search, image_generation, image_modification, audio_generation, image_analysis, create_docx, arcana, arcana_tools, mcp
- browser_storage: true or false (agent mode: lets the agent read and write this chat's browser workspace)
- workspace_write_access: true or false (agent mode: lets the agent change files in the workspaces attached to this chat; a chat without an attached workspace always writes in its own storage)
- arcana_tools: true or false (lets the assistant inspect Arcana collections, their files, indexes, and sharing)
- arcana_share: a collection reference "owner/name" or null (wires this chat to that shared collection with the read-only search_arcana, list_arcana_documents and read_arcana_document tools)
- arcana_shares: a list of collection references "owner/name", each optionally as {"collection": "owner/name", "description": "what it is for"}; [] or null clears the chat's list
${isDataClassificationEnabled() ? '- data_classification: "confidential" (one-way: once a chat is confidential it cannot be made public again; this disables external model, web search and MCP)' : ""}

Use SET_CONVERSATION_SETTING with "target":"all" only when the user explicitly asks to change all chats; otherwise use a conversation id from list_chats. Call get_chat before proposing a per-chat setting so the current value and the tool switches come from the stored chat; a tool switch marked default still follows the chat's built-in default, so say that instead of guessing. The Meta chat's own settings are read-only.

MCP servers connect from the browser to a URL. Every server is a "local" server: provide its URL (for example localhost:9000). The target is "all" or a conversation id; use "all" when the user does not name a chat. authorization is optional and must only contain a value the user gave you; never invent credentials.

For any other setting, do not propose a marker; use get_user_settings to find the relevant settings tab and give its deep link instead. Use list_memories before ADD_MEMORY, UPDATE_MEMORY, DELETE_MEMORY, or CLEAR_MEMORIES; indices come from that tool. Memories can be grouped: set group to an existing group name from list_memories, or omit it to use this chat's effective memory group. Never invent a group name. Do not combine proposal markers with persona links or tutorial requests in the same answer.

Answer in the same language as the user's question. Be concise and concrete.`;

  const additions = [];
  // A deployment or brand can remove workspaces; then the Meta chat must not
  // mention a feature that has no route, list, panel or tool in this build.
  if (!isFeatureEnabled("workspaces")) {
    additions.push(
      "Workspaces are disabled in this deployment: do not call list_workspaces, do not propose WORKSPACE_LINK, PIN_WORKSPACE or SET_WORKSPACE_SETTING, do not offer /workspace/ links, and do not describe workspaces as an available feature. Ignore the workspace sentences above.",
    );
  }
  // A deployment can switch the tour runtime off; then the Meta chat must not
  // promise a walkthrough it cannot start.
  if (!isFeatureEnabled("tutorials")) {
    additions.push(
      "Feature guides and use-case walkthroughs are disabled in this deployment: do not call start_tutorial or start_use_case, do not offer /tutorial/ or /use-case/ links, and tell the user that guided tours are unavailable.",
    );
  }
  return additions.length ? `${prompt}\n\n${additions.join("\n\n")}` : prompt;
}

export function useMetaChatSend(modelsData = []) {
  const dispatch = useDispatch();
  const timeout = useSelector(selectTimeout);
  const userSettings = useSelector(selectUserSettings);
  const experience = useExperience();
  const interfaceSettings = useSelector((state) => state.interface_settings);
  const memories = useSelector(selectAllMemories);
  const memoryGroups = useSelector(selectMemoryGroups);
  const defaultMemoryGroup = useSelector(selectDefaultMemoryGroup);
  const memoryMode = useSelector(selectMemoryMode);
  const { t } = useTranslation();
  const { notifySuccess } = useToast();

  return useCallback(
    async ({ localState, setLocalState }) => {
      if (!setLocalState) return;

      const modeOverride = localState.settings?.memory_mode_override;
      const effectiveMemoryMode =
        modeOverride === undefined ||
        modeOverride === null ||
        modeOverride === "default"
          ? memoryMode
          : [0, 1, 2].includes(Number(modeOverride))
            ? Number(modeOverride)
            : memoryMode;

      const groupOverride = localState.settings?.memory_group_override;
      const requestedGroup =
        experienceDefaults(experience.level).memoryGroup === "default"
          ? "default"
          : groupOverride && groupOverride !== "default"
            ? groupOverride
            : defaultMemoryGroup;
      const effectiveMemoryGroup =
        requestedGroup === "default" ||
        memoryGroups.some((group) => group.id === requestedGroup)
          ? requestedGroup
          : "default";
      const groupMemories = (memories || []).filter(
        (memory) => (memory.groupId ?? "default") === effectiveMemoryGroup,
      );

      const modelId =
        (typeof localState.settings?.model === "string"
          ? localState.settings.model
          : localState.settings?.model?.id) ||
        getDefaultChatAIModel(userSettings);
      if (!modelId) {
        setLocalState((prev) => {
          const now = Date.now();
          const messages = [...prev.messages];
          const lastIndex = messages.length - 1;
          if (messages[lastIndex]?.role === "user" && !messages[lastIndex].createdAt) {
            messages[lastIndex] = { ...messages[lastIndex], createdAt: now };
          }
          return {
            ...prev,
            messages: [
              ...messages,
              {
                role: "assistant",
                content: [{ type: "text", text: "" }],
                loading: false,
                meta: { error: t("meta_chat.no_model") },
                createdAt: now,
              },
              { role: "user", content: [{ type: "text", text: "" }] },
            ],
          };
        });
        return;
      }

      const rawMessages = localState.messages
        .filter(
          (message) =>
            message.role === "user" || message.role === "assistant",
        )
        .map((message) => ({
          role: message.role,
          content: stripMetaActionMarkers(
            stripPersonaMarkers(
              stripUseCaseMarkers(
                stripFeatureGuideMarkers(extractMessageText(message)),
              ),
            ),
          ).trim(),
          hasProposals:
            message.role === "assistant" &&
            getMetaActionProposals(
              extractMessageText(message),
              userSettings,
            ).length > 0,
          decision:
            message.role === "assistant"
              ? message.meta?.actionDecision
              : undefined,
        }))
        .filter((message) => message.content.length > 0);

      const lastProposalIndex = rawMessages.reduce(
        (last, message, index) => (message.hasProposals ? index : last),
        -1,
      );
      let pendingDecision = null;
      const history = [];
      for (const [index, message] of rawMessages.entries()) {
        if (message.role === "assistant") {
          if (message.hasProposals) {
            pendingDecision = {
              decision: message.decision,
              latest: index === lastProposalIndex,
            };
          }
          history.push({ role: "assistant", content: message.content });
          continue;
        }

        let content = message.content;
        if (pendingDecision) {
          let decision = pendingDecision.decision;
          if (!decision && pendingDecision.latest) decision = "undecided";
          if (decision === "accepted") content = `I accepted the change.\n\n${content}`;
          else if (decision === "rejected") content = `I rejected the change.\n\n${content}`;
          else if (decision === "undecided") content = `I cannot decide.\n\n${content}`;
          pendingDecision = null;
        }
        history.push({ role: "user", content });
      }

      const runTool = createMetaToolRunner({
        userSettings,
        interfaceSettings,
        metaSettings: localState.settings,
        modelsData,
        memories,
      });

      const newUserMessage = extractMessageText(
        localState.messages[localState.messages.length - 1],
      ).trim();
      const asksForNew =
        /\b(what'?s new|anything new|any news|any updates?|recent activity|recent changes|new in meta|neuigkeiten|was gibt'?s neues|irgendetwas neues)\b/i.test(
          newUserMessage,
        );
      const asksForAgentStatus =
        /\b(agent status|status of (?:the )?agents?|aktivität der agenten|status der agenten)\b/i.test(
          newUserMessage,
        );
      let systemPrompt = buildSystemPrompt();
      let whatsNewResult = "";
      const metaCheckStartedAt = Date.now();
      if (asksForNew) {
        let lastCheck = 0;
        try {
          lastCheck = Number(localStorage.getItem(META_LAST_CHECK_KEY)) || 0;
        } catch {}
        const since = lastCheck || metaCheckStartedAt - 24 * 60 * 60 * 1000;
        const changes = await runTool("get_whats_new", {
          since: new Date(since).toISOString(),
        });
        whatsNewResult = String(changes);
        systemPrompt += `\n\nChanges checked at ${new Date(metaCheckStartedAt).toISOString()} since ${new Date(since).toISOString()}:\n${changes}`;
      } else if (asksForAgentStatus) {
        const status = await runTool("check_agents");
        systemPrompt += `\n\nCurrent agent status (checked now with check_agents):\n${status}`;
      }

      const payload = {
        settings: {
          model: { id: modelId, name: modelId },
          temperature: localState.settings?.temperature ?? 0.5,
          top_p: localState.settings?.top_p ?? 0.5,
          enable_tools: false,
          tools: {},
          ...(modelSupportsTools({ id: modelId })
            ? {
                function_tools: getMetaToolDefinitions(),
                tool_choice: "auto",
              }
            : {}),
        },
        messages: [
          { role: "system", content: systemPrompt },
          ...history,
        ],
      };

      const conversationId = localState.id;
      const timeoutMs =
        timeout >= 5000 && timeout <= 900000 ? timeout : 300000;

      setLocalState((prev) => {
        const now = Date.now();
        const messages = [...prev.messages];
        const lastIndex = messages.length - 1;
        if (messages[lastIndex]?.role === "user" && !messages[lastIndex].createdAt) {
          messages[lastIndex] = { ...messages[lastIndex], createdAt: now };
        }
        return {
          ...prev,
          messages: [
            ...messages,
            {
              role: "assistant",
              content: [{ type: "text", text: "" }],
              loading: true,
              createdAt: now,
            },
            { role: "user", content: [{ type: "text", text: "" }] },
          ],
        };
      });

      let accumulated = "";
      const fileAttachments = [];
      let errorMeta = null;
      let startedGuide = false;

      const updateAssistant = () =>
        setLocalState((prev) => {
          if (prev.id !== conversationId) return prev;
          const messages = [...prev.messages];
          const index = messages.length - 2;
          if (messages[index]?.role !== "assistant") return prev;
          messages[index] = {
            ...messages[index],
            content: [
              { type: "text", text: accumulated },
              ...fileAttachments,
            ],
          };
          return { ...prev, messages };
        });

      try {
        for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
          const toolCalls = [];
          let roundText = "";

          for await (const chunk of chatCompletions(payload, timeoutMs, true)) {
            const delta = chunk?.choices?.[0]?.delta;
            if (typeof delta?.content === "string" && delta.content) {
              roundText += delta.content;
              accumulated += delta.content;
              updateAssistant();
            }
            for (const call of delta?.tool_calls ?? []) {
              const index = call.index ?? 0;
              const entry =
                toolCalls[index] ||
                (toolCalls[index] = {
                  id: "",
                  type: "function",
                  function: { name: "", arguments: "" },
                });
              if (call.id) entry.id = call.id;
              if (call.function?.name) entry.function.name += call.function.name;
              if (call.function?.arguments) {
                entry.function.arguments += call.function.arguments;
              }
            }
          }

          const calls = toolCalls.filter(Boolean);
          if (calls.length === 0) break;

          payload.messages.push({
            role: "assistant",
            content: roundText || null,
            tool_calls: calls.map((call, index) => {
              if (!call.id) call.id = `call_${round}_${index}`;
              return call;
            }),
          });

          for (const call of calls) {
            let result;
            try {
              const args = call.function.arguments
                ? JSON.parse(call.function.arguments)
                : {};
              result = await runTool(call.function.name, args);
              if (result?.attachment) {
                try {
                  const bytes = Uint8Array.from(
                    atob(result.attachment.base64),
                    (character) => character.charCodeAt(0),
                  );
                  const file = new File(
                    [bytes],
                    result.attachment.name,
                    { type: result.attachment.mime },
                  );
                  const fileId = await saveFileReady(conversationId, file);
                  fileAttachments.push({ type: "file", fileId });
                  result =
                    result.summary || `Attached ${result.attachment.name}.`;
                  updateAssistant();
                } catch (attachError) {
                  result = `Could not attach the file: ${attachError.message}`;
                }
              }
              if (
                call.function.name === "start_tutorial" ||
                call.function.name === "start_use_case"
              ) {
                startedGuide = true;
              }
            } catch (toolError) {
              result = `Tool error: ${toolError.message}`;
            }
            payload.messages.push({
              role: "tool",
              tool_call_id: call.id,
              content: typeof result === "string" ? result : JSON.stringify(result),
            });
          }
        }
      } catch (error) {
        if (error?.name !== "AbortError") {
          console.error("Meta chat failed", error);
          errorMeta = { error: error?.message || t("meta_chat.error") };
        }
      } finally {
        setLocalState((prev) => {
          if (prev.id !== conversationId) return prev;
          const messages = [...prev.messages];
          const index = messages.length - 2;
          if (messages[index]?.role !== "assistant") return prev;
          if (!messages[index].loading) return prev;
          const finalText = accumulated;
          const content = [
            ...(finalText ? [{ type: "text", text: finalText }] : []),
            ...fileAttachments,
          ];
          messages[index] = {
            ...messages[index],
            content: content.length ? content : messages[index].content,
            loading: false,
            ...(errorMeta ? { meta: errorMeta } : {}),
          };
          return { ...prev, messages };
        });

        const useCaseToStart = getUseCaseMarker(accumulated);
        const featureToStart = getFeatureGuideMarker(accumulated);
        const hasPersona =
          getPersonaMarkers(accumulated).length > 0 ||
          hasPersonaStartLink(accumulated);

        if (accumulated && !startedGuide && !hasPersona) {
          if (useCaseToStart) {
            window.dispatchEvent(
              new CustomEvent("chatai:start-use-case", {
                detail: { useCaseId: useCaseToStart },
              }),
            );
          } else if (featureToStart) {
            window.dispatchEvent(
              new CustomEvent("chatai:start-feature-guide", {
                detail: { featureId: featureToStart },
              }),
            );
          }
        }

        if (asksForNew && !errorMeta) {
          try {
            localStorage.setItem(
              META_LAST_CHECK_KEY,
              String(metaCheckStartedAt),
            );
            localStorage.setItem(
              META_LAST_CHECK_RESULT_KEY,
              JSON.stringify({
                at: metaCheckStartedAt,
                text: whatsNewResult,
              }),
            );
            window.dispatchEvent(
              new CustomEvent("chatai:meta-last-check", {
                detail: { at: metaCheckStartedAt },
              }),
            );
          } catch {}
        }
        window.dispatchEvent(new Event("chatai:message-complete"));
      }

      if (
        effectiveMemoryMode === 2 &&
        newUserMessage &&
        accumulated.trim() &&
        !errorMeta
      ) {
        try {
          const memoryResponse = await generateMemory(
            newUserMessage,
            groupMemories,
          );
          const cleanedResponse = memoryResponse.replace(
            /,(\s*[}$])/g,
            "$1",
          );
          const jsonResponse = JSON.parse(cleanedResponse);
          if (jsonResponse.store) {
            const memoryText = jsonResponse.memory_sentence.trim();
            if (jsonResponse.replace) {
              const lineNumber = jsonResponse.line_number - 1;
              dispatch(
                editMemory({
                  index: lineNumber,
                  text: memoryText,
                  groupId: effectiveMemoryGroup,
                }),
              );
            } else {
              dispatch(
                addMemory({
                  text: memoryText,
                  groupId: effectiveMemoryGroup,
                }),
              );
            }
            notifySuccess("Memory updated successfully.");
          }
        } catch (error) {
          console.error("Meta chat memory update failed", error);
        }
      }
    },
    [
      timeout,
      userSettings,
      interfaceSettings,
      memories,
      memoryGroups,
      defaultMemoryGroup,
      memoryMode,
      dispatch,
      notifySuccess,
      modelsData,
      t,
    ],
  );
}
