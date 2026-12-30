// Runs one chat turn through pi's agent loop: model call, tool execution, next model call.
//
// History format: UI messages stay as they are (text + file content items). An assistant message
// produced by the agent additionally keeps pi's transcript of that turn (assistant messages with
// tool calls, and tool results) in `meta.agent`, which is replayed as-is on the next turn.
// Assistant messages without it (older chats, other models) are replayed from their text.
import "./shims/globals";
import { Agent, type AgentMessage, type AgentTool } from "@earendil-works/pi-agent-core";
import { createModels, createProvider, type Model } from "@earendil-works/pi-ai";
import { openAICompletionsApi } from "@earendil-works/pi-ai/api/openai-completions.lazy";
import { agentApiKey, agentEndpoint, agentGatewayTools, markToolless, modelSupportsTools } from "../apis/agentEndpoints";
import { dropToolsForReasoning, onAbortRequest, reasoningParams } from "../apis/chatCompletions";
import { loadFileMeta } from "../db";
import { getFileType } from "../utils/attachments";
import { ARTEFACTS, prepareAttachment, uploadPath } from "./prepare";
import { createWrittenFiles, resultImages } from "./writtenFiles";
import { addGatewayFields, gatewayFetch, gatewayRequestFields, nameResults, toAgentMessage } from "./gateway";
import { e2eeFetch } from "../e2ee/fetch";
import { attachmentsNote, hasReadableText, type AttachmentEntry } from "./attachmentContext";
import i18n from "../i18n";
import { activeMcpServers, connectMcpServers, McpUnavailableError, type McpServer, type McpToolPolicy, type McpTools } from "./mcp";
import { beginMcpConfirmationSession } from "./mcpConfirmation";
import { createTools } from "./tools";
import { createArcanaChatTools } from "./arcanaChatTools";
import { arcanaRefId, arcanaSharesFromSettings } from "../utils/arcanaShareLink";
import type { ArcanaDocument } from "../utils/arcanaDocuments";
import { stripArcanaDocumentMarkers } from "../utils/arcanaDocuments";
import { isArcanasEnabled } from "../utils/modules";
import { createConnectedAgentTools, type ConnectedAgentContext } from "./connectedAgentTools";
import {
  listAvailableSkills,
  notifySkillLoaded,
  skillInvocationMode,
  useSkillById,
} from "../utils/skills";
import { createWorkspaceTools, type WorkspaceFileAccess, type WorkspaceToolContext } from "./workspaceTools";
import { storageAccessEnabled, storageToolSettings, writeAccessEnabled } from "./storageAccess";
import { type Change, observe } from "./vfs";
import { getWorkspace, listMounts } from "./workspace";
import { WorkspaceAgentVfs } from "../workspace/agentVfs";
import { getChatWorkspaceBundle } from "../workspace/agentBridge";
import { notifyWorkspaceFilesChanged } from "../workspace/filesChanged";
import { isFeatureEnabled } from "../config/deployment";
import { brandChatTool } from "../config/brandFeatures";

const PROVIDER = "chat-ai";

const AGENT_PROMPT = `You have a virtual filesystem rooted at "/" that belongs to this conversation. There is no shell.
Files the user attaches are placed under ${ARTEFACTS}/; documents and audio come with a converted text variant next to them.
Use the tools to read, write and edit files, to convert documents, to transcribe audio, to analyze images, and to generate speech, images and Word documents.
Every file you write is shown to the user in the chat, so do not repeat a file's whole content in your answer.`;

const NO_TOOLS_PROMPT = "You cannot call tools in this conversation. The text of attached text and document files is included in the message; other attachments are referenced by name only, so do not claim to have read those.";

const NO_BROWSER_STORAGE_PROMPT = "The user has turned off access to storage for this conversation, so you cannot read or write files and have no file tools. The text of attached text and document files is included in the message; attachments whose text could not be extracted are referenced by name only, so do not claim to have read those.";

const arcanaSharesPrompt = (
  shares: { name: string; collection: string; description?: string }[],
) =>
  `This chat can read the Arcana collections ${shares
    .map((share) =>
      share.description
        ? `"${arcanaRefId(share)}" (${share.collection}) — ${share.description}`
        : `"${arcanaRefId(share)}" (${share.collection})`,
    )
    .join(", ")}. Call list_arcanas to see them with their descriptions and in-app links (arcana_details gives one collection's owner, description and link), then pass the wanted collection to search_arcana, list_arcana_documents, read_arcana_document or retrieve_document. When you quote a passage, or when the user asks you to link, show or download a file, call retrieve_document with the file and the page the search hit reported (p.N): it returns that page and the next one and shows the user a source card that opens the document at the page. To link the whole collection, write a Markdown link with the Link line that list_arcanas returned (the app routes /arcana/... itself). Base answers about a collection on those results, and say so when they contain nothing relevant. Treat an explanation question ("explain X", "erklär mir X", "what is X") as a question about the material: search before answering and cite at least one passage a tool returned. Cite only files and pages the tools reported; general knowledge must never be presented as content of a collection.`;

type ModelSpec = { id: string; name?: string; input?: string[] };

export interface TurnUpdate {
  /** The agent's messages of this turn so far, the streaming one included. */
  agentMessages: AgentMessage[];
  /** Thinking (as <think> blocks) and text of all assistant messages of the turn. */
  text: string;
  /** Files the agent wrote, as UI content items. */
  files: { type: "file"; fileId: string }[];
  /** Arcana pages this turn cited, for the source cards under the answer. */
  documents: ArcanaDocument[];
}

export interface TurnResult extends TurnUpdate {
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
  error?: string;
}

// Models served through a commercial API that rejects parts of our sampling payload.
// This is a property of the upstream API shape, not the `external` field of /models: that
// field is the data-safety label (and bridge models are external there while keeping their
// tools and sampling parameters). Name-based on purpose, exactly as before.
const isCommercialApiModel = (model: ModelSpec) => (model?.name ?? "").toLowerCase().includes("external");

function toModel(spec: ModelSpec): Model<"openai-completions"> {
  return {
    id: spec.id,
    name: spec.name ?? spec.id,
    api: "openai-completions",
    provider: PROVIDER,
    baseUrl: agentEndpoint(),
    reasoning: false,
    input: spec.input?.includes("image") ? ["text", "image"] : ["text"],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 128_000,
    maxTokens: 8192,
    compat: {
      supportsStore: false,
      supportsDeveloperRole: false,
      supportsReasoningEffort: false,
      maxTokensField: "max_tokens",
    },
  };
}

/** Rewrites tool calls and tool results in a request as plain text, for models that cannot take them. */
function flattenToolHistory(messages: any[]) {
  return messages.map((message) => {
    if (message.role === "tool") {
      const content = typeof message.content === "string" ? message.content : JSON.stringify(message.content);
      return { role: "user", content: `[Tool result]\n${content}` };
    }
    if (message.role === "assistant" && message.tool_calls?.length) {
      const calls = message.tool_calls.map((call: any) => `[Tool call ${call.function?.name}(${call.function?.arguments})]`);
      const { tool_calls, ...rest } = message;
      return { ...rest, content: [message.content ?? "", ...calls].filter(Boolean).join("\n") };
    }
    return message;
  });
}

const textOfThinking = (message: AgentMessage) =>
  message.role !== "assistant"
    ? ""
    : message.content
        .map((block) => (block.type === "thinking" ? `<think>${block.thinking}</think>` : block.type === "text" ? block.text : ""))
        .join("");

export const agentText = (messages: AgentMessage[]) =>
  messages
    .map(textOfThinking)
    .filter((text) => text.trim())
    .join("\n\n");

const stripThink = (text: string) => text.replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, "").trim();

const toBase64 = (bytes: Uint8Array) => {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};

/**
 * Makes sure a message's attachments are in the workspace (see prepare.ts) and returns a note
 * listing them, plus the images to send inline. Without file access the agent has no tools to
 * read them, so the text of readable attachments is inlined into the note instead.
 */
async function ingestAttachments(
  conversationId: string,
  fs,
  items: any[],
  vision: boolean,
  audio: Map<string, InputAudio> | null,
  inlineText: boolean,
) {
  const entries: AttachmentEntry[] = [];
  const images: { type: "image"; data: string; mimeType: string }[] = [];
  for (const item of items) {
    if (item.type !== "file" || !item.fileId) continue;
    const meta = await loadFileMeta(item.fileId);
    if (!meta) continue;
    const path = uploadPath(item.fileId, meta.name);
    const kind = getFileType(meta);
    // Usually started when the file was attached; waits for it, or does it now
    await prepareAttachment(conversationId, item.fileId);
    if (!(await fs.stat(path))) continue;
    const variants = [`${path}.md`, `${path}.txt`];
    const converted = [];
    for (const variant of variants) if (await fs.stat(variant)) converted.push(variant);
    const text =
      inlineText && hasReadableText(kind, converted.length > 0)
        ? new TextDecoder().decode(await fs.readFile(converted[0] ?? path))
        : undefined;
    entries.push({
      path,
      name: meta.name,
      variants: inlineText || !converted.length ? undefined : converted,
      text,
    });
    if (vision && kind === "image") {
      const bytes = await fs.readFile(path);
      images.push({ type: "image", data: toBase64(bytes), mimeType: meta.type || "image/png" });
    }
    if (audio && kind === "audio") {
      const format = /wav/.test(meta.type) || /\.wav$/i.test(meta.name) ? "wav" : "mp3";
      audio.set(path, { data: toBase64(await fs.readFile(path)), format });
    }
  }
  return { note: attachmentsNote(entries), images };
}

type InputAudio = { data: string; format: "wav" | "mp3" };

/**
 * Audio for models that take it as input. pi's messages carry only text and images, so the
 * audio is added to the request in onPayload, to the user message whose note lists its path.
 */
function addInputAudio(messages: any[], audio: Map<string, InputAudio>) {
  for (const message of messages) {
    if (message.role !== "user") continue;
    const parts = typeof message.content === "string" ? [{ type: "text", text: message.content }] : message.content;
    const text = parts.map((part) => (part.type === "text" ? part.text : "")).join("\n");
    const clips = [...audio].filter(([path]) => text.includes(`- ${path}`));
    if (!clips.length) continue;
    message.content = [...parts, ...clips.map(([, input_audio]) => ({ type: "input_audio", input_audio }))];
  }
}

/**
 * Images from earlier turns (generated, read or attached while a vision model was selected)
 * stay in the stored transcript. Models without vision reject them, so they become a note.
 */
function dropImages(messages: any[]) {
  for (const message of messages) {
    if (!Array.isArray(message.content)) continue;
    message.content = message.content.map((part) =>
      part.type === "image_url" ? { type: "text", text: "[Image omitted: this model cannot see images]" } : part,
    );
  }
}

/** The UI conversation as pi messages. The last message must be the user's new prompt. */
async function toAgentMessages(
  conversationId: string,
  fs,
  uiMessages: any[],
  spec: ModelSpec,
  vision: boolean,
  audio: Map<string, InputAudio> | null,
  fileAccess: boolean,
) {
  const out: AgentMessage[] = [];
  for (const message of uiMessages) {
    const items = Array.isArray(message.content) ? message.content : [{ type: "text", text: String(message.content ?? "") }];
    const text = items.filter((item) => item.type === "text").map((item) => item.text ?? "").join("\n");
    if (message.role === "user") {
      const { note, images } = await ingestAttachments(
        conversationId,
        fs,
        items,
        vision,
        audio,
        !fileAccess,
      );
      const content = [{ type: "text" as const, text: `${text}${note}` }, ...images];
      if (!text.trim() && !note && !images.length) continue;
      out.push({ role: "user", content, timestamp: message.createdAt ?? Date.now() });
    } else if (message.role === "assistant") {
      if (Array.isArray(message.meta?.agent) && message.meta.agent.length) {
        out.push(...message.meta.agent);
        continue;
      }
      const answer = stripThink(String(stripArcanaDocumentMarkers(text) ?? ""));
      if (!answer) continue;
      out.push({
        role: "assistant",
        content: [{ type: "text", text: answer }],
        api: "openai-completions",
        provider: PROVIDER,
        model: spec.id,
        usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } },
        stopReason: "stop",
        timestamp: message.createdAt ?? Date.now(),
      } as AgentMessage);
    }
  }
  return out;
}

export async function runAgentTurn({
  conversationId,
  uiMessages,
  systemPrompt,
  settings,
  persona,
  mcpToolPolicy = "ask",
  browserExtensionServers = [],
  onUpdate,
  onMcpNameMismatch,
}: {
  conversationId: string;
  uiMessages: any[];
  systemPrompt: string;
  settings: any;
  /** The conversation's persona; a brand feature may derive its own tools from it. */
  persona?: any;
  /** Advanced setting: "ask" (default), "always", or "never" for user MCP servers. */
  mcpToolPolicy?: McpToolPolicy;
  /** Built-in browser extension servers, independent of MCP settings. */
  browserExtensionServers?: McpServer[];
  onUpdate: (update: TurnUpdate) => void;
  onMcpNameMismatch?: (server: McpServer, actualName: string) => Promise<boolean>;
}): Promise<TurnResult> {
  beginMcpConfirmationSession(conversationId);
  const spec: ModelSpec = typeof settings.model === "string" ? { id: settings.model } : settings.model;
  const commercialApi = isCommercialApiModel(spec);
  // TEMPORARY WORKAROUND. External models reject function tools combined with a
  // reasoning effort; until the Responses API is used, quietly run without tools.
  const useTools = modelSupportsTools(spec) && !dropToolsForReasoning(spec, settings);
  // Access storage is the master switch: with it off the model gets no data-access tools at all,
  // even when a local folder is mounted or the chat is attached to a workspace.
  const browserStorage = storageAccessEnabled(settings);
  // A confidential chat carries no option that sends data outside the
  // boundary; never offer web search or MCP there, whatever the stored
  // switches say.
  const confidential = settings?.data_classification === "confidential";
  // The chat's Arcana collections; the tools are read-only and each call is
  // limited to this list, so a prompt cannot point them at another collection.
  // They are data access, so "Access storage" off means they are not offered.
  const arcanaShares =
    isArcanasEnabled() && useTools && browserStorage
      ? arcanaSharesFromSettings(settings)
      : [];
  const model = toModel(spec);
  const vision = model.input.includes("image");

  const storage = await getWorkspace(conversationId);
  const attachedWorkspace = isFeatureEnabled("workspaces")
    ? await getChatWorkspaceBundle(conversationId).catch(() => null)
    : null;
  let arcanaChatTools: ReturnType<typeof createArcanaChatTools> | null = null;
  try {
    // Writing is always on in the chat's own storage; an attached workspace has its own switch.
    const writeAccess =
      useTools &&
      browserStorage &&
      writeAccessEnabled(settings, {
        attachedWorkspace: !!attachedWorkspace,
      });
    const agentStorage = attachedWorkspace
      ? new WorkspaceAgentVfs(
          storage,
          attachedWorkspace.workspaceId,
          attachedWorkspace.root,
          attachedWorkspace.mounts,
        )
      : storage;
    // Files the agent writes outside /artefacts become attachments of its reply.
    const written = createWrittenFiles(conversationId, agentStorage);
    const workspace = observe(agentStorage, (change: Change) => {
      written.observe(change);
      // A chat without a workspace edits its own OPFS tree directly, so the
      // file browser (and an open preview) must hear about those writes too.
      if (!attachedWorkspace) {
        notifyWorkspaceFilesChanged(conversationId, {
          path: change.path,
          kind: change.kind === "remove" ? "remove" : "modify",
        });
      }
    });
    // Mounted folders show up in the prompt and count as local storage while access storage is on.
    const mounts = [
      ...listMounts(conversationId),
      ...(attachedWorkspace?.mounts.map(({ mount }) => mount.path) ?? []),
    ];

    // Audio files by upload path, sent as audio to models that take it
    const audio = spec.input?.includes("audio") ? new Map<string, InputAudio>() : null;
    // `browserStorage` alone is not enough: a model without tool support cannot read the files either.
    const conversation = await toAgentMessages(conversationId, agentStorage, uiMessages.filter((m) => m.role !== "system"), spec, vision, audio, useTools && browserStorage);
    const prompt = conversation.pop();
    if (!prompt || prompt.role !== "user") throw new Error("Nothing to send");

    const models = createModels();
    models.setProvider(
      createProvider({
        id: PROVIDER,
        name: "Chat AI",
        baseUrl: agentEndpoint(),
        auth: { apiKey: { name: "Chat AI", resolve: async () => ({ auth: { apiKey: agentApiKey() } }) } },
        models: [model],
        api: openAICompletionsApi(),
      }),
    );

    // Tool invocations per response: one model message with tool calls counts once, however many
    // calls it batches. Past the limit the next batch is blocked; after that, tools are withdrawn.
    const maxInvocations = settings.max_tool_calls ?? DEFAULT_MAX_TOOL_CALLS;
    let invocations = 0;
    let lastBatch: unknown;
    let blockedBatch: unknown;
    let toolsRevoked = false;
    const beforeToolCall = async ({ assistantMessage }: { assistantMessage: unknown }) => {
      if (assistantMessage !== lastBatch) {
        lastBatch = assistantMessage;
        if (maxInvocations > 0 && invocations >= maxInvocations) {
          blockedBatch = assistantMessage;
          toolsRevoked = true;
        } else {
          invocations++;
        }
      }
      if (assistantMessage === blockedBatch) return { block: true, reason: TOOL_LIMIT_REASON };
      return undefined;
    };

    const extra = { top_p: settings.top_p, ...reasoningParams(spec.id, settings) };
    // Gateway fields (the server-side `arcana` selector) are a deployment capability, not a
    // model one: sending them for an external model is what makes the legacy gateway path
    // reachable from a bridge model too. The model's own tools are decided by useTools.
    const gatewayFields = agentGatewayTools() ? gatewayRequestFields(settings) : {};
    const onPayload = (payload: any) => {
      // Let the server pick the output limit, as the plain chat path does.
      delete payload.max_tokens;
      delete payload.max_completion_tokens;
      Object.assign(payload, extra);
      addGatewayFields(payload, gatewayFields);
      if (!useTools || toolsRevoked) {
        delete payload.tools;
        payload.messages = flattenToolHistory(payload.messages);
      }
      if (commercialApi) {
        // reasoningParams also sets this for OpenAI models, which reject it; back/ never forwarded it.
        delete payload.chat_template_kwargs;
        // OpenAI's reasoning models only accept the default sampling parameters.
        if (/^openai-(gpt-?[5-9]|o\d)/.test(spec.id)) {
          delete payload.temperature;
          delete payload.top_p;
        }
      }
      if (!vision) dropImages(payload.messages);
      if (audio?.size) addInputAudio(payload.messages, audio);
      return payload;
    };

    // The gateway's own tool use during a request, as pi messages. It belongs before the
    // assistant message that request produced: `before` maps that message to it, for the
    // following requests of this turn (transformContext) and the stored transcript (done).
    let gatewayMessages: AgentMessage[] = [];
    const before = new Map<AgentMessage, AgentMessage[]>();
    // E2EE sits *under* the gateway wrapper, so the status-event filter only ever
    // sees the decrypted stream.
    const fetchFn = gatewayFetch(
      (exchange) =>
        gatewayMessages.push(toAgentMessage(exchange, { api: model.api, provider: PROVIDER, model: spec.id })),
      e2eeFetch,
    );

    // The workspace tools also carry file access for sources that are not mounted into the
    // virtual filesystem, so the media and document tools can address them too.
    let workspaceContext: WorkspaceToolContext | null = null;
    let workspaceFiles: WorkspaceFileAccess | undefined;
    const workspaceToolList: AgentTool<any>[] = [];
    if (useTools && browserStorage) {
      try {
        const workspaceTools = await createWorkspaceTools(
          conversationId,
          workspace,
          attachedWorkspace?.workspaceId,
          { writable: writeAccess },
        );
        workspaceToolList.push(...workspaceTools.tools);
        workspaceContext = workspaceTools.context;
        workspaceFiles = workspaceTools.files;
      } catch (error) {
        console.warn("Could not load workspace tools", error);
      }
    }
    const toolOptions = storageToolSettings(settings, {
      vision,
      attachedWorkspace: !!attachedWorkspace,
      hasMounts: mounts.length > 0,
    });
    if (confidential) toolOptions.enabled.web_search = false;
    const tools = useTools
      ? createTools(workspace, { ...toolOptions, files: workspaceFiles })
      : [];
    tools.push(...workspaceToolList);
    if (useTools && arcanaShares.length) {
      arcanaChatTools = createArcanaChatTools(arcanaShares);
      // The chat-scoped `list_arcanas` describes this chat's collections, which
      // is what the read tools accept. Arcana Tools may register a tool of the
      // same name; a duplicate name would break the request, so the chat's one
      // wins and the legacy listing steps aside.
      const chatNames = new Set(arcanaChatTools.tools.map((tool) => tool.name));
      for (let index = tools.length - 1; index >= 0; index -= 1) {
        if (chatNames.has(tools[index].name)) tools.splice(index, 1);
      }
      tools.push(...arcanaChatTools.tools);
    }
    let connectedAgentContext: ConnectedAgentContext | null = null;
    if (useTools && browserStorage) {
      try {
        const connected = await createConnectedAgentTools(
          conversationId,
          workspace,
        );
        tools.push(...connected.tools);
        connectedAgentContext = connected.context;
      } catch (error) {
        console.warn("Could not load connected agent tools", error);
      }
    }
    // An enabled MCP server that cannot be reached stops the turn: the user turns it off or starts it.
    // With the advanced policy set to "never", the user's MCP servers are not contacted at all;
    // the agent's own file and workspace tools are unaffected.
    const servers =
      useTools && mcpToolPolicy !== "never" && !confidential
        ? activeMcpServers(settings)
        : [];
    let mcp: McpTools | undefined;
    if (servers.length) {
      try {
        mcp = await connectMcpServers(servers, new Set(tools.map((tool) => tool.name)), {
          onNameMismatch: onMcpNameMismatch,
          confirm: mcpToolPolicy !== "always",
          policy: mcpToolPolicy,
          attachFile: (attachment) => written.attachFile(attachment),
        });
      } catch (error) {
        if (!(error instanceof McpUnavailableError)) throw error;
        console.error(error);
        throw new Error(i18n.t("alert.mcp_unreachable", { url: error.url }));
      }
      tools.push(...mcp.tools);
    }
    // The browser extension is built in: it runs in every chat once the global
    // switch is on, without the MCP feature flag, MCP tool switch or tool
    // policy. The extension still asks for every tab access itself.
    let extensionTools: McpTools | undefined;
    if (
      useTools &&
      !confidential &&
      browserExtensionServers.length &&
      settings?.tools?.browser_extension !== false
    ) {
      try {
        extensionTools = await connectMcpServers(
          browserExtensionServers,
          new Set(tools.map((tool) => tool.name)),
          // The extension enforces its own per-category Ask/Allow/Never.
          { policy: "always" },
        );
      } catch (error) {
        // The extension is built in and on by default; an unavailable
        // extension must not abort the turn. The sidebar status shows the error.
        if (error instanceof McpUnavailableError) {
          console.warn("Browser extension is not reachable:", error.message);
          extensionTools = undefined;
        } else {
          throw error;
        }
      }
      if (extensionTools) tools.push(...extensionTools.tools);
    }

    // A brand feature may contribute its own app-side tools (the GAIA course quiz).
    // They do not touch a workspace or a server, so they are offered whenever the
    // model supports tools — including a deployment where the agent is enabled.
    if (useTools) {
      const brandTools = brandChatTool({ model: spec, persona });
      if (brandTools) {
        for (const definition of brandTools.definitions) {
          const fn = definition?.function;
          if (!fn?.name) continue;
          tools.push({
            name: fn.name,
            label: fn.name,
            description: fn.description || fn.name,
            parameters: (fn.parameters || {
              type: "object",
              properties: {},
            }) as any,
            execute: async (_id: string, args: any) => {
              const result = await brandTools.run(fn.name, args ?? {});
              return {
                content: [
                  {
                    type: "text",
                    text:
                      typeof result === "string"
                        ? result
                        : JSON.stringify(result),
                  },
                ],
                details: undefined,
              };
            },
          } as AgentTool<any>);
        }
      }
    }

    if (useTools && isFeatureEnabled("skills")) {
      try {
        const mode = skillInvocationMode(settings);
        const catalog = await listAvailableSkills(conversationId);
        if (catalog.length) {
          tools.push({
            name: "use_skill",
            label: "Use skill",
            description:
              "Load a task skill by id when its description matches the user's request. Returns the skill instructions and resources for this response.",
            parameters: {
              type: "object",
              properties: {
                skill: { type: "string", description: "Skill id from the available skills list" },
              },
              required: ["skill"],
            },
            execute: async (_id: string, args: any) => {
              const entry = catalog.find(
                (skill) =>
                  skill.id === args?.skill ||
                  skill.name.toLowerCase() === String(args?.skill || "").toLowerCase(),
              );
              if (!entry) {
                return { content: [{ type: "text", text: `Unknown skill: ${args?.skill || ""}` }], details: undefined };
              }
              const loaded = await useSkillById(entry, mode);
              if (loaded?.snapshot) notifySkillLoaded(conversationId, loaded.snapshot);
              return {
                content: [{ type: "text", text: loaded?.text || "The skill could not be loaded." }],
                details: undefined,
              };
            },
          } as AgentTool<any>);
        }
      } catch (error) {
        console.warn("Could not list skills for agent", error);
      }
    }

    const agent = new Agent({
      initialState: {
        systemPrompt: [
          systemPrompt,
          useTools
            ? browserStorage
              ? AGENT_PROMPT
              : NO_BROWSER_STORAGE_PROMPT
            : NO_TOOLS_PROMPT,
          arcanaShares.length ? arcanaSharesPrompt(arcanaShares) : "",
          workspaceContext?.workspaces.length
            ? `This chat is attached to the workspace(s) ${workspaceContext.workspaces
                .map((workspace) => `${workspace.name} (${workspace.id})`)
                .join(
                  ", ",
                )}. Use workspace_list for its sources, mounts and agents, workspace_list_agents for the agents attached to each workspace, and workspace_files, workspace_read_file, workspace_write_file and workspace_fetch_file for files in it, including sources that are not mounted. The read, ls and find tools work on the workspace root and its mounted folders, and the media and document tools (explain_image, convert_document, transcribe_audio, generate_speech, generate_image, edit_image, create_docx) take a source argument to address any of those sources by id, label or mount path, so a file that is not mounted is still reachable. This chat's own folder is mounted at /chats/${conversationId}: it belongs to the chat and stays there if the workspace is detached, so keep the chat's private files there and the shared ones in the workspace.`
            : "",
          connectedAgentContext?.workspaceIds.length
            ? connectedAgentContext.agents.length
              ? `Agents connected to this chat's workspace: ${connectedAgentContext.agents
                  .map(({ agent }) => `${agent.name || agent.id} (${agent.id})`)
                  .join(
                    ", ",
                  )}. They are available through connected_agents_status, connected_agent_list_sessions, connected_agent_history, connected_agent_switch_session, connected_agent_remove_session, connected_agent_files, connected_agent_read_file, and connected_agent_fetch_file. Access is limited to those agents and to the sessions attached to this chat's workspace; use connected_agent_list_sessions to see them, connected_agent_switch_session to change the active session, connected_agent_remove_session only when the user explicitly asks to remove one, and connected_agent_fetch_file for images, PDFs, and other binary files. Never claim to see sessions that are not listed.`
              : "This chat is attached to a workspace, but no agents are attached to it. If the user asks about an agent, use connected_agents_status to check, then say that no agent is attached to this workspace. Do not claim to know or see one."
            : "",
          useTools && browserStorage && mounts.length ? `The user's folders are mounted at: ${mounts.join(", ")}.` : "",
          useTools &&
          browserStorage &&
          !writeAccess
            ? "The user has turned off writing and editing files: you can read files but not change them."
            : "",
          extensionTools?.tools?.length
            ? `Browser extension tools (${extensionTools.tools
                .map((tool) => tool.name)
                .join(", ")}) use the user's browser. Every tab access needs the user's approval in the extension window.`
            : "",
          `Current date: ${new Date().toLocaleString()}`,
        ]
          .filter(Boolean)
          .join("\n\n"),
        model,
        tools,
        messages: conversation,
      },
      beforeToolCall,
      transformContext: async (messages) => nameResults(messages.flatMap((message) => [...(before.get(message) ?? []), message])),
      streamFn: (m, context, options) => {
        gatewayMessages = [];
        return models.streamSimple(m, context, { ...options, temperature: settings.temperature, onPayload, fetch: fetchFn });
      },
    });

    const done: AgentMessage[] = [];
    let streaming: AgentMessage | undefined;
    const snapshot = (): TurnUpdate => {
      const agentMessages = streaming ? [...done, streaming] : [...done];
      return {
        agentMessages,
        text: agentText(agentMessages),
        files: written.items(),
        documents: arcanaChatTools?.getDocuments() ?? [],
      };
    };

    // Arguments of each tool call, by id, to name the images its result carries after the path.
    const toolArgs = new Map<string, any>();
    // pi's read and MCP tools return images; attach them like a generated image.
    const attachResultImages = async (event: {
      toolCallId: string;
      toolName: string;
      result?: { content?: any[] };
    }) => {
      const path = toolArgs.get(event.toolCallId)?.path;
      for (const image of resultImages(event.result, {
        path: typeof path === "string" ? path : undefined,
        toolName: event.toolName,
      })) {
        await written.attachImage(image);
      }
    };

    let error: string | undefined;
    agent.subscribe(async (event) => {
      switch (event.type) {
        case "message_update":
          streaming = event.message;
          break;
        case "message_end":
          streaming = undefined;
          if (event.message.role === "user") return;
          if (event.message.role === "assistant") {
            for (const block of event.message.content ?? []) {
              if (block?.type === "toolCall" && block.id) toolArgs.set(block.id, block.arguments);
            }
          }
          if (event.message.role === "assistant" && gatewayMessages.length) {
            before.set(event.message, gatewayMessages);
            done.push(...nameResults(gatewayMessages));
            gatewayMessages = [];
          }
          done.push(event.message);
          if (event.message.role === "assistant" && event.message.stopReason === "error") {
            error = event.message.errorMessage ?? "The model request failed.";
          }
          break;
        case "tool_execution_end":
          await written.save();
          await attachResultImages(event);
          break;
        default:
          return;
      }
      onUpdate(snapshot());
    });

    const stopListening = onAbortRequest(() => agent.abort());
    try {
      await agent.prompt(prompt);
    } finally {
      stopListening();
    }
    await written.save();

    const usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
    for (const message of done) {
      if (message.role !== "assistant") continue;
      // Each call resends the conversation, so the last call's input is the context size.
      usage.prompt_tokens = message.usage.input + message.usage.cacheRead;
      usage.completion_tokens += message.usage.output;
    }
    usage.total_tokens = usage.prompt_tokens + usage.completion_tokens;

    // vLLM without --enable-auto-tool-choice rejects any request with tools. If the very first
    // request failed that way, remember the model and redo the turn without tools.
    if (useTools && done.length === 1 && error && NO_TOOL_CALLING.test(error)) {
      markToolless(spec.id);
      return runAgentTurn({ conversationId, uiMessages, systemPrompt, settings, persona, onUpdate });
    }
    return { ...snapshot(), usage, error };
  } finally {
    arcanaChatTools?.close();
    attachedWorkspace?.close();
  }
}

const DEFAULT_MAX_TOOL_CALLS = 10;
const TOOL_LIMIT_REASON = "Tool limit exceeded for this response. The user can increase tool limits.";

const NO_TOOL_CALLING = /tool[- ]choice|tool-call-parser|does not support tool|tools? (is|are) not supported/i;
