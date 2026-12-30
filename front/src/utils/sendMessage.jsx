/* eslint-disable no-unused-vars */
import { useSelector } from "react-redux";
import { editMemory, addMemory, selectAllMemories } from "../Redux/reducers/userSettingsReducer";
import { chatCompletions } from "../apis/chatCompletions";
import generateMemory from "../apis/generateMemory";
import generateChoiceProposal from "../apis/generateChoiceProposal";
import generateTitle from "../apis/generateTitle";
import {
  loadFile,
  loadFileMeta,
  saveFile,
  saveFileReady,
  updateConversation,
  updateConversationMeta,
} from "../db";
import { getFileType, readFileAsBase64, readFileAsText } from "./attachments";
import {
  editImage,
  explainImage,
  generateImage,
  generateSpeech,
  isAgentEnabled,
  modelSupportsTools,
  transcribeAudio,
  webSearch,
} from "../apis/agentEndpoints";
import {
  connectMcpServers,
  enabledBrowserExtensionServers,
  McpUnavailableError,
  resolveMcpServers,
} from "../agent/mcp";
import { beginMcpConfirmationSession } from "../agent/mcpConfirmation";
import i18n from "../i18n";
import { isArcanasEnabled, isChoicesEnabled, isToolsEnabled } from "./modules";
import { isFeatureEnabled } from "../config/deployment";
import { appendArcanaDocumentMarkers } from "./arcanaDocuments";
import { getWorkspaceInstructionsPrompt } from "../workspace/instructions";
import {
  buildSkillsCatalogPrompt,
  listAvailableSkills,
  notifySkillLoaded,
  skillInvocationMode,
  useSkillById,
} from "./skills";
import {
  arcanaSharesFromSettings,
  parseArcanaShareRef,
} from "./arcanaShareLink";
import { isBrandExternalAllowed } from "../config/brandPolicy";
import { isDataClassificationConfidential } from "../config/dataClassification";
import { brandChatToolsFor } from "./brandChatTools";
import { confirmMcpNameChange } from "./mcpNameChange";
import { BINARY_DOCUMENT_TYPES, modelSupportsFileType } from "./modelCapabilities";
import { isExternalModel } from "./modelExternality";
import { resolveAgenticMode } from "../config/experience";

/**
 * The plain chat path is the default workflow. A chat can turn the Browser agent on per
 * conversation (`settings.agentic_mode === true`), and a model without tool support cannot run
 * it, so both fall back to the plain chat path. The same `settings.tools` switches drive either.
 */
export const shouldUseBrowserAgent = (model, settings, agenticMode) =>
  isAgentEnabled() &&
  (agenticMode ?? settings?.agentic_mode) === true &&
  modelSupportsTools(model);

// Text to be appended to system prompt for memories
const memoryExplanation = "The following list of memories was gathered by the system from previous conversations and may be irrelevant now. You may refer to relevant items only if justified to provide a more personalized and contextual response. Do not make any assumptions based on memories, instead focus on the user messages and requests:"

// Convert content items to standard OpenAI API
export async function processContentItems({
  items,
  ignoreImages = false, 
  ignoreAudio = false, 
  ignoreVideo = false, 
  ignoreDocs = false,
  convertDocs = true,
  sendRawDocuments = false,
  model = null,
}) {
  const output = [];
  for (const item of items) {
    if (item.type === 'text') {
      const textValue = typeof item.text === "string" ? item.text : "";
      if (!textValue.trim() && items.length > 1) {
        continue;
      }
      if (textValue && items.length === 1) {
        return textValue
      }
      output.push({ ...item, text: textValue })
      continue;
    }

    if (item.type === 'form') {
      // Forms are UI-only; never forward to the model
      continue;
    }

    if (item.type === 'file' && item.fileId) {
      const meta = await loadFileMeta(item.fileId);
      if (!meta) {
        console.warn(`File meta not found for fileId=${item.fileId}`);
        continue;
      }
      const mimeType = meta.type.toLowerCase();
      const fileType = getFileType(meta);
      // Skip unsupported files
      if (ignoreImages && fileType === "image") continue;
      else if (ignoreAudio && fileType === "audio") continue;
      else if (ignoreVideo && fileType === "video") continue;
      else if (ignoreDocs
        && fileType !== "image"
        && fileType !== "audio"
        && fileType !== "video")
        continue;
      // Load supported files
      const file = await loadFile(item.fileId);
      if (!file) {
        console.warn(`File data not found for fileId=${item.fileId}`);
        continue;
      }
      
      // Handle based on generic file type
      if (fileType === "image") {
        // Send as Base64 data URL for image
        const dataUrl = await readFileAsBase64(file);
        output.push({
          type: "image_url",
          image_url: { url: dataUrl }
        });
      }
      else if (fileType === "video") {
        // Send as Base64 data URL for video
        const dataUrl = await readFileAsBase64(file);
        output.push({
          type: "video_url",
          video_url: { url: dataUrl }
        });
      }
      else if (fileType === "audio") {
        // Base64 encoding without data prefix for audio
        const base64Data = await readFileAsBase64(file);
        // Determine audio format from MIME type
        let format = 'mp3';
        if (mimeType.includes('wav')) {
          format = 'wav';
        }
        output.push({
          type: "input_audio",
          input_audio: {
            data: base64Data.split(",")[1], // Remove prefix
            format
          }
        });
      }
      else if (
        convertDocs &&
        !(BINARY_DOCUMENT_TYPES.includes(fileType) &&
          (sendRawDocuments || modelSupportsFileType(model, fileType)))
      ) {
        if (fileType === "pdf") {
          // Shouldn't send unprocessed PDF file
          continue;
        }
        // Try to add file as text
        try {
          const textContent = await readFileAsText(file);
          output.push({
            type: "text",
            text: textContent
          });
        } catch (error) {
          console.warn(`Unsupported file type: ${mimeType}, ${error}`);
        }
      } else {
          // Try to add file in OpenAI format
          try {
            const base64Data = await readFileAsBase64(file);
            output.push({
              type: "file",
              file: {
                file_data: base64Data,
                filename: file.name,
              }
            });
          } catch (error) {
            console.warn(`Unsupported file type: ${mimeType}, ${error}`);
          }
      }
    }
  }
  if (output.length == 1 && typeof output[0]?.text === "string")
    return output[0].text;
  return output;
}

function receiveFile(base64Data, mimeType, filename = null, conversationId = null, ext = null) {
  // Decode base64 data
  const byteCharacters = atob(base64Data);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);

  // Create File object
  let file;

  if (filename) {
    file = new File([byteArray], filename, { type: mimeType });
  }
  else if (ext) {
    file = new File([byteArray], "file." + ext, { type: mimeType });
  } else {
    file = new File([byteArray], "file." + mimeType.split("/")[1], { type: mimeType });
  }

  // Save file
  // TODO replace id with conversation id
  const fileId = saveFile(conversationId, file);
  return fileId;
}

// Build OpenAI standard conversation from localState
export async function buildConversationForAPI(localState, { forceAudioInput = false } = {}) {
  // Determine supported file types from model
  const model = localState.settings.model;
  const ignoreAudio = forceAudioInput
    ? false
    : !(localState.settings.enable_tools || (model?.input?.includes("audio") || false));
  const ignoreVideo = !(localState.settings.enable_tools || (model?.input?.includes("video") || false));
  const ignoreImages = !(localState.settings.enable_tools || (model?.input?.includes("image") || false));
  // Convert to API standard, ignore unsupported files and system message
  const lastUserIndex = localState.messages.reduce(
    (lastIndex, message, index) => (message.role === "user" ? index : lastIndex),
    -1
  );
  const processedMessages = await Promise.all(
    localState.messages.map(async (message, index) => {
      if (Array.isArray(message.content)) {
        const itemsForApi = [...message.content];
        const hasVisibleText = itemsForApi.some(
          (item) => item?.type === "text" && typeof item?.text === "string" && item.text.trim()
        );
        let addedHiddenText = false;
        if (!hasVisibleText) {
          const hiddenText =
            message.role === "user"
              ? message.meta?.speechTranscript
              : message.meta?.speechAssistantText;
          if (typeof hiddenText === "string" && hiddenText.trim()) {
            itemsForApi.unshift({ type: "text", text: hiddenText.trim() });
            addedHiddenText = true;
          }
        }
        if (
          !hasVisibleText &&
          !addedHiddenText &&
          forceAudioInput &&
          message.role === "user" &&
          index !== lastUserIndex
        ) {
          itemsForApi.unshift({ type: "text", text: "[voice message]" });
        }
        const ignoreAudioForMessage =
          ignoreAudio ||
          (forceAudioInput && (message.role !== "user" || index !== lastUserIndex));
        return {
          role: message.role,
          content: await processContentItems({
            items: itemsForApi,
            ignoreImages,
            ignoreAudio: ignoreAudioForMessage,
            ignoreVideo,
            model,
        })
        };
      }
      return message;
    })
  );
  // Return full standard conversation
  return {
    ...localState,
    messages: processedMessages,
    settings: {...localState.settings},
  };
}

// Map a tool event name to a human-readable text fragment (appended to the
// "thinking" block) or a form object (rendered as an editable form).
// Returns { text } or { form }.
function handleToolEvent(name, arg) {
  const text = (s) => ({ text: s });
  switch (name) {
    case "tools.event": {
      if (arg.event === "error") return text("Could not use tools: " + String(arg?.msg) + "\n\n");
      return {};
    }
    case "mcp.event": {
      if (arg.event === "call") {
        return text("Calling MCP server: " + String(arg?.server)
          + "\n\nfunction: `" + String(arg?.function)
          + "` with args: `" + String(arg?.arguments) + "`\n\n");
      }
      if (arg.event === "result") return text("MCP response received of type `" + String(arg?.type) + "`\n\n");
      return {};
    }
    case "rscript.event": {
      if (arg.event === "preparing_script") return text("Running R Script:\n```r\n" + String(arg?.script) + "\n```\n\n");
      if (arg.event === "error") return text("Cannot use Rscript: " + String(arg?.msg) + "\n\n");
      return {};
    }
    case "websearch.event": {
      if (arg.event === "begin") return text("Searching for \"" + arg.query + "\" on ");
      if (arg.event === "config") return text(String(arg?.["search-engine"]) + "\n\n");
      if (arg.event === "websearch_done") return text("Web search completed. Used " + String(arg.selected) + " relevant sources.\n\n");
      if (arg.event === "websearch_page_cache" || arg.event === "fetch") return text("Reading source: " + String(arg?.url) + "\n\n");
      if (arg.event === "error") return text("Websearch Error: " + String(arg?.msg) + "\n\n");
      return {};
    }
    case "arcana.event": {
      if (arg.event === "accessing") return text(`Reading arcana "${arg.arcana}" \n\n`);
      return {};
    }
    case "image.event": {
      if (arg.event === "image_creation_begin") return text(`Generating image: "${arg.query}" \n\n`);
      if (arg.event === "image_modify_begin") return text("Modifying image: " + String(arg?.query) + "\n\n");
      if (arg.event === "error") return text("Image generation failed: " + String(arg?.msg) + "\n\n");
      return {};
    }
    case "audio.event": {
      if (arg.event === "audio_creation_begin") return text(`Generating audio: "${arg.query}" \n\n`);
      if (arg.event === "error") return text("Audio generation failed: " + String(arg?.msg) + "\n\n");
      return {};
    }
    case "audio_transcription.event": {
      if (arg.event === "begin") return text(`Transcribing audio: `);
      if (arg.event === "done") return text(arg.transcription + "\n\n");
      if (arg.event === "error") return text("Audio transcription failed: " + String(arg?.msg) + "\n\n");
      return {};
    }
    default: {
      // Any tool can return an editable form: event name "<tool>.form"
      if (typeof name === "string" && name.endsWith(".form") && Array.isArray(arg?.fields)) {
        const { tool_id, title, description, fields } = arg;
        return { form: { tool_id, title, description, fields } };
      }
      return {};
    }
  }
}

function truncatePlainToolText(text) {
  const value = String(text ?? "");
  const max = 50000;
  if (value.length <= max) return value;
  return `${value.slice(0, max)}\n\n[... truncated ${value.length - max} characters; the full tool result is ${value.length} characters ...]`;
}

function decodeBase64Bytes(data) {
  const value = String(data ?? "");
  const comma = value.indexOf(",");
  const base64 = comma === -1 ? value : value.slice(comma + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function appToolResultText(result) {
  if (Array.isArray(result?.content)) {
    return (
      result.content
        .map((block) =>
          block?.type === "text"
            ? block.text
            : `[${block?.type || "content"}${block?.mimeType ? `: ${block.mimeType}` : ""}]`,
        )
        .filter(Boolean)
        .join("\n") || "(no output)"
    );
  }
  if (typeof result === "string") return result;
  if (result === undefined || result === null) return "(no output)";
  return JSON.stringify(result);
}

const sendMessage = async ({
  localState,
  setLocalState,
  memories,
  openModal,
  notifyError,
  notifySuccess,
  dispatch,
  timeout,
  memoryMode = 0,
  memoryGroupId = "default",
  globalMcpServers = [],
  mcpToolPolicy = "ask",
  suggestUserPrompts = false,
  formSubmission = null,
  setTitleOnce = true,
  speechMode = false,
  // The experience level decides the effective Agentic mode. The chat's own
  // switch can only change it at Advanced.
  experienceLevel = null,
}) => {
  const conversationId = localState.id
  beginMcpConfirmationSession(conversationId);
  const effectiveMcpServers = resolveMcpServers(
    localState.settings,
    globalMcpServers,
  )
  // The browser extension is built in: it runs in every chat once the global
  // switch is on, without the MCP feature flag, MCP tool switch or tool policy.
  const extensionServers = enabledBrowserExtensionServers(globalMcpServers)
  // Index of the assistant placeholder this turn will stream into. Using a
  // fixed index keeps updates correct when a barge-in starts another turn
  // before this one has fully unwound.
  const assistantIndex = localState.messages.length

  try {
    const toolsModule = isToolsEnabled();
    const choicesModule = isChoicesEnabled();

    const arcanasModule = isArcanasEnabled();
    const externalModel = isExternalModel(localState.settings.model);
    // Confidential chats never offer a tool that leaves the boundary, even if a
    // stored settings object still has the switch on.
    const confidential = isDataClassificationConfidential(localState);
    const effectiveAgenticMode =
      experienceLevel === null
        ? localState.settings?.agentic_mode === true
        : resolveAgenticMode(
            experienceLevel,
            localState.settings?.agentic_mode,
          );
    const agenticModeOff = isAgentEnabled() && !effectiveAgenticMode;
    // A model without tool support never gets a tool. It uses the plain chat workflow instead of
    // the Browser agent, which needs tools to act on files.
    const useBrowserAgent = shouldUseBrowserAgent(
      localState.settings.model,
      localState.settings,
      effectiveAgenticMode,
    );
    const modelSupports = modelSupportsTools(localState.settings.model);
    const plainPath = !useBrowserAgent && !speechMode;
    // Both workflows offer the same tools. The plain path runs its tools in the browser as
    // function tools, so it works for external models too instead of relying on the server-side
    // tool gateway (which cannot route every model it points at). The agent path decides tools
    // from modelSupportsTools alone.
    const toolsAvailable = toolsModule || agenticModeOff;
    // Named separately from the `isToolsEnabled()` module gate above: a local
    // binding with that name would shadow the import and throw a TDZ error.
    const toolsActive =
      modelSupports &&
      toolsAvailable &&
      (plainPath || !externalModel) &&
      (localState.settings?.enable_tools || agenticModeOff);
    const isArcanaSupported =
      arcanasModule && toolsActive && !!localState.settings.tools.arcana;
    // A collection this chat reads through Arcana Tools must not also go to the
    // server-side gateway, which would look for it in a different service.
    const legacyArcanaRef = parseArcanaShareRef(localState.settings?.arcana?.id);
    const legacyArcanaCovered =
      legacyArcanaRef !== null &&
      arcanaSharesFromSettings(localState.settings).some(
        (share) => share.collection === legacyArcanaRef.collection,
      );
  
    let finalConversationForState; // For local state updates
    let conversationState = localState;
    let speechTranscriptBefore = "";
    if (speechMode) {
      const messages = localState.messages || [];
      let lastUserIndex = -1;
      for (let index = messages.length - 1; index >= 0; index -= 1) {
        if (messages[index]?.role === "user") {
          lastUserIndex = index;
          break;
        }
      }
      const userMessage = lastUserIndex >= 0 ? messages[lastUserIndex] : null;
      const fileItem = Array.isArray(userMessage?.content)
        ? userMessage.content.find((item) => item?.type === "file" && item.fileId)
        : null;
      if (fileItem) {
        const meta = await loadFileMeta(fileItem.fileId);
        if (String(meta?.type || "").startsWith("audio/")) {
          const file = await loadFile(fileItem.fileId);
          if (file) {
            try {
              const transcript = (
                await transcribeAudio(
                  new Uint8Array(await file.arrayBuffer()),
                  meta.name || "audio.wav",
                )
              ).trim();
              if (transcript) {
                speechTranscriptBefore = transcript;
                conversationState = {
                  ...localState,
                  messages: messages.map((message, index) =>
                    index === lastUserIndex
                      ? {
                          ...message,
                          meta: {
                            ...(message.meta || {}),
                            speechTranscript: transcript,
                          },
                        }
                      : message,
                  ),
                };
              }
            } catch (error) {
              console.warn("Speech transcription failed:", error);
            }
          }
        }
      }
    }
    let conversationForAPI = await buildConversationForAPI(conversationState, {
      forceAudioInput: speechMode,
    });
    // Prepare system prompt
    let systemPromptAPI = localState.messages[0].role == "system"
      ? localState.messages[0].content[0].text
      : "";
    if (memoryMode !== 0 && memories.length > 0) {
      const memoryContext = memories.map((memory) => memory.text).join("\n");
      const memorySection = `\n\n--- Begin User Memory ---\n${memoryExplanation}\n\n${memoryContext}\n--- End User Memory ---`;
      systemPromptAPI = systemPromptAPI + memorySection;
    }
    if (speechMode) {
      systemPromptAPI = `${systemPromptAPI}\n\nYou are in a live voice conversation. Reply naturally and concisely in plain spoken language. Avoid markdown, lists, code blocks, emojis, and long explanations unless the user explicitly asks for them.`;
    }
    
    const legacyArcanaActive = Boolean(
      !useBrowserAgent &&
        arcanasModule &&
        toolsActive &&
        localState.settings?.tools?.arcana &&
        localState.settings?.arcana?.id &&
        !legacyArcanaCovered,
    );

    // Handle tools. All chat tools run in the browser as function tools; the
    // server-side tool gateway is no longer used except for the outdated
    // legacy Arcana binding.
    if (toolsActive || speechMode) {
      // Inject the current date and time to the system prompt in human-readable format
      const currentDate = new Date().toLocaleString();
      systemPromptAPI = `\n\n--- Begin System Context ---\nCurrent Date: ${currentDate}\n--- End System Context ---` + systemPromptAPI;
      conversationForAPI.settings.tools = [];
      delete conversationForAPI.settings.enable_tools;
      delete conversationForAPI.settings.arcana;
      if (legacyArcanaActive) {
        conversationForAPI.settings.enable_tools = true;
        conversationForAPI.settings.arcana = {
          ...localState.settings.arcana,
          limit: 3,
        };
      }
    } else {
      delete conversationForAPI.settings.enable_tools;
      delete conversationForAPI.settings.tools;
      delete conversationForAPI.settings.function_tools;
      delete conversationForAPI.settings.tool_choice;
    }

    // App-side function tools run below on the plain chat path: brand features
    // (the GAIA course quiz), media/document tools, Arcana Tools, and the
    // chat's selected MCP servers.
    const plainToolContext = { attachFile: () => {} };
    const customTools = [];
    const toolSettings = localState.settings?.tools || {};
    const brandTools = plainPath
      ? brandChatToolsFor({
          model: localState.settings.model,
          persona: localState.persona,
        })
      : null;

    const attachments = [];
    if (plainPath && toolsActive) {
      const attachedFileIds = new Set();
      for (const message of localState.messages || []) {
        if (!Array.isArray(message?.content)) continue;
        for (const item of message.content) {
          if (item?.type === "file" && item.fileId) {
            attachedFileIds.add(item.fileId);
          }
        }
      }
      for (const fileId of attachedFileIds) {
        const meta = await loadFileMeta(fileId);
        if (!meta) continue;
        attachments.push({
          fileId,
          name: meta.name || "file",
          type: meta.type || "",
        });
      }
    }
    const imageAttachments = attachments.filter((file) =>
      String(file.type).startsWith("image/"),
    );
    const audioAttachments = attachments.filter((file) =>
      String(file.type).startsWith("audio/"),
    );
    const resolveAttachment = (entries, args, label) => {
      const reference = String(
        args?.fileId || args?.filename || args?.name || "",
      ).trim();
      const entry =
        entries.find(
          (file) => file.fileId === reference || file.name === reference,
        ) || (entries.length === 1 ? entries[0] : null);
      if (!entry) {
        throw new Error(
          `No attached ${label} matches that reference. Attached ${label}s: ${
            entries
              .map((file) => `${file.name} (${file.fileId})`)
              .join(", ") || "none"
          }`,
        );
      }
      return entry;
    };

    if (
      plainPath &&
      toolsActive &&
      !confidential &&
      isBrandExternalAllowed("web_search") &&
      toolSettings.web_search === true
    ) {
      let webSearchUsed = false;
      customTools.push({
        name: "web_search",
        description:
          "Search the web. Returns up to `count` results with title, URL and snippet. Operators such as site:, filetype: and \"quotes\" go into the query. Only one search per answer is allowed.",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search query" },
            count: {
              type: "integer",
              minimum: 1,
              maximum: 10,
              description: "Number of results, 1-10, default 10",
            },
            page: {
              type: "integer",
              minimum: 0,
              maximum: 8,
              description: "0-based page of results",
            },
            language: {
              type: "string",
              description: "ISO 639-1 language code",
            },
            country: {
              type: "string",
              description: "ISO 3166-1 country code",
            },
            freshness: {
              type: "string",
              enum: ["day", "week", "month", "year"],
            },
          },
          required: ["query"],
        },
        execute: async (_id, args) => {
          if (webSearchUsed) {
            throw new Error(
              "Web search was already used for this answer; only one search is allowed.",
            );
          }
          webSearchUsed = true;
          const query = String(args?.query ?? "");
          const result = await webSearch(query, {
            count: args?.count,
            page: args?.page,
            language:
              typeof args?.language === "string"
                ? args.language.toLowerCase()
                : undefined,
            country:
              typeof args?.country === "string"
                ? args.country.toLowerCase()
                : undefined,
            freshness: args?.freshness,
          });
          const rows = result?.results ?? [];
          const text = rows.length
            ? `${rows
                .map(
                  (row, index) =>
                    `${index + 1}. ${row.title}\n   ${row.url}${
                      row.snippet
                        ? `\n   ${String(row.snippet).replace(/\s+/g, " ")}`
                        : ""
                    }`,
                )
                .join("\n\n")}${
                result.has_more
                  ? `\n\n[more results: page ${(Number(args?.page) || 0) + 1}]`
                  : ""
              }`
            : `No results for "${query}".`;
          return {
            content: [{ type: "text", text: truncatePlainToolText(text) }],
            details: undefined,
          };
        },
      });
    }

    if (plainPath && toolsActive && toolSettings.image_generation === true) {
      customTools.push({
        name: "generate_image",
        description:
          "Generate an image (png) from a text prompt and attach it to the answer.",
        parameters: {
          type: "object",
          properties: {
            prompt: { type: "string", description: "Description of the image" },
            size: {
              type: "string",
              description: "Optional image size, e.g. 1024x1024",
            },
          },
          required: ["prompt"],
        },
        execute: async (_id, args) => {
          const bytes = await generateImage(
            String(args?.prompt ?? ""),
            args?.size ? String(args.size) : undefined,
          );
          const filename = `image-${Date.now()}.png`;
          const fileId = await saveFileReady(
            conversationId,
            new File([bytes], filename, { type: "image/png" }),
          );
          plainToolContext.attachFile(fileId);
          return {
            content: [
              {
                type: "text",
                text: `Generated ${filename} and attached it to the reply.`,
              },
            ],
            details: undefined,
          };
        },
      });
    }

    if (
      plainPath &&
      toolsActive &&
      toolSettings.image_modification === true
    ) {
      customTools.push({
        name: "edit_image",
        description:
          "Change an existing image attached to the conversation according to a prompt and attach the edited image to the reply.",
        parameters: {
          type: "object",
          properties: {
            fileId: {
              type: "string",
              description: "File id or filename of the attached image",
            },
            filename: {
              type: "string",
              description: "Name of the attached image",
            },
            prompt: {
              type: "string",
              description: "What to change in the image",
            },
            output_filename: {
              type: "string",
              description: "Optional output file name ending in .png",
            },
          },
          required: ["prompt"],
        },
        execute: async (_id, args) => {
          const entry = resolveAttachment(imageAttachments, args, "image");
          const source = await loadFile(entry.fileId);
          if (!source) throw new Error("The attached image could not be read.");
          const bytes = await editImage(
            new Uint8Array(await source.arrayBuffer()),
            entry.name,
            String(args?.prompt ?? ""),
          );
          const rawName = String(
            args?.output_filename || `image-edited-${Date.now()}.png`,
          ).trim();
          const filename = /\.png$/i.test(rawName)
            ? rawName
            : `${rawName}.png`;
          const fileId = await saveFileReady(
            conversationId,
            new File([bytes], filename, { type: "image/png" }),
          );
          plainToolContext.attachFile(fileId);
          return {
            content: [
              {
                type: "text",
                text: `Edited ${entry.name} into ${filename} and attached it to the reply.`,
              },
            ],
            details: undefined,
          };
        },
      });
    }

    if (plainPath && toolsActive && toolSettings.audio_generation === true) {
      customTools.push({
        name: "generate_speech",
        description:
          "Turn text into spoken audio (mp3) and attach it to the answer.",
        parameters: {
          type: "object",
          properties: {
            text: { type: "string", description: "What to say" },
            voice: {
              type: "string",
              description: "Optional voice id",
            },
          },
          required: ["text"],
        },
        execute: async (_id, args) => {
          const bytes = await generateSpeech(
            String(args?.text ?? ""),
            args?.voice ? String(args.voice) : undefined,
          );
          const filename = `speech-${Date.now()}.mp3`;
          const fileId = await saveFileReady(
            conversationId,
            new File([bytes], filename, { type: "audio/mpeg" }),
          );
          plainToolContext.attachFile(fileId);
          return {
            content: [
              {
                type: "text",
                text: `Generated ${filename} and attached it to the reply.`,
              },
            ],
            details: undefined,
          };
        },
      });
    }

    if (
      plainPath &&
      toolsActive &&
      audioAttachments.length > 0
    ) {
      customTools.push({
        name: "transcribe_audio",
        description:
          "Transcribe an audio file attached to the conversation to text.",
        parameters: {
          type: "object",
          properties: {
            fileId: {
              type: "string",
              description: "File id or filename of the attached audio file",
            },
            filename: {
              type: "string",
              description: "Name of the attached audio file",
            },
          },
        },
        execute: async (_id, args) => {
          const entry = resolveAttachment(audioAttachments, args, "audio");
          const source = await loadFile(entry.fileId);
          if (!source) throw new Error("The attached audio could not be read.");
          const transcript = await transcribeAudio(
            new Uint8Array(await source.arrayBuffer()),
            entry.name,
          );
          return {
            content: [{ type: "text", text: transcript }],
            details: undefined,
          };
        },
      });
    }

    if (plainPath && toolsActive && toolSettings.create_docx === true) {
      customTools.push({
        name: "create_docx",
        description:
          "Create a Word document (.docx) from Markdown and attach it to the answer. Supports #-headings, paragraphs, - and 1. lists, **bold**, *italic* and `code`.",
        parameters: {
          type: "object",
          properties: {
            markdown: { type: "string", description: "Content in Markdown" },
            filename: {
              type: "string",
              description: "Optional file name ending in .docx",
            },
            title: { type: "string", description: "Optional document title" },
          },
          required: ["markdown"],
        },
        execute: async (_id, args) => {
          const { markdownToDocx } = await import("../agent/docx");
          const bytes = await markdownToDocx(
            String(args?.markdown ?? ""),
            args?.title ? String(args.title) : undefined,
          );
          const rawName =
            String(args?.filename || "document.docx").trim() || "document.docx";
          const filename = /\.docx$/i.test(rawName)
            ? rawName
            : `${rawName}.docx`;
          const file = new File([bytes], filename, {
            type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          });
          const fileId = await saveFileReady(conversationId, file);
          plainToolContext.attachFile(fileId);
          return {
            content: [
              {
                type: "text",
                text: `Created ${filename} and attached it to the reply.`,
              },
            ],
          };
        },
      });
    }

    if (plainPath && toolsActive && toolSettings.image_analysis === true) {
      customTools.push({
        name: "explain_image",
        description:
          "Analyze an image attached to this conversation with a vision model and return a description or answer a question about it. Use this to read text in an image.",
        parameters: {
          type: "object",
          properties: {
            fileId: {
              type: "string",
              description: "File id or filename of an attached image",
            },
            filename: {
              type: "string",
              description: "Name of an attached image",
            },
            question: {
              type: "string",
              description: "What to ask about the image",
            },
          },
        },
        execute: async (_id, args) => {
          const entry = resolveAttachment(imageAttachments, args, "image");
          const file = await loadFile(entry.fileId);
          if (!file) throw new Error("The attached image could not be read.");
          const bytes = new Uint8Array(await file.arrayBuffer());
          const question = String(
            args?.question ||
              "Describe this image in detail. Quote any text in it verbatim.",
          );
          return {
            content: [
              {
                type: "text",
                text: await explainImage(
                  bytes,
                  entry.type || file.type || "image/png",
                  question,
                ),
              },
            ],
          };
        },
      });
    }

    let arcanaTools = null;
    if (
      plainPath &&
      toolsActive &&
      toolSettings.arcana_tools &&
      arcanasModule
    ) {
      const shares = arcanaSharesFromSettings(localState.settings);
      if (shares.length > 0) {
        const { createArcanaChatTools } = await import("../agent/arcanaChatTools");
        arcanaTools = createArcanaChatTools(shares);
        customTools.push(...arcanaTools.tools);
      }
    }

    if (imageAttachments.length > 0) {
      systemPromptAPI += `\n\n--- Begin Attached Images ---\nThe user attached these images to the conversation. Use explain_image or edit_image with the fileId or filename:\n${imageAttachments
        .map((image) => `- ${image.name} (fileId: ${image.fileId})`)
        .join("\n")}\n--- End Attached Images ---`;
    }
    if (audioAttachments.length > 0) {
      systemPromptAPI += `\n\n--- Begin Attached Audio ---\nThe user attached these audio files to the conversation. Use transcribe_audio with the fileId or filename:\n${audioAttachments
        .map((file) => `- ${file.name} (fileId: ${file.fileId})`)
        .join("\n")}\n--- End Attached Audio ---`;
    }

    const plainMcpServers =
      plainPath &&
      toolsActive &&
      !confidential &&
      toolSettings.mcp === true &&
      mcpToolPolicy !== "never"
        ? effectiveMcpServers.filter(
            (server) =>
              server?.enabled !== false &&
              typeof server?.url === "string" &&
              server.url,
          )
        : [];
    let mcpTools = null;
    if (plainMcpServers.length > 0) {
      const takenNames = new Set([
        ...(brandTools?.definitions ?? [])
          .map((definition) => definition?.function?.name)
          .filter(Boolean),
        ...customTools.map((tool) => tool.name),
      ]);
      try {
        mcpTools = await connectMcpServers(plainMcpServers, takenNames, {
          onNameMismatch: (server, actualName) =>
            confirmMcpNameChange({
              openModal,
              setLocalState,
              dispatch,
              conversationId,
              server,
              actualName,
            }),
          confirm: mcpToolPolicy !== "always",
          policy: mcpToolPolicy,
          attachFile: async (attachment) => {
            const file = new File(
              [decodeBase64Bytes(attachment.data)],
              attachment.name || "attachment",
              {
                type: attachment.mimeType || "application/octet-stream",
              },
            );
            const fileId = await saveFileReady(conversationId, file);
            plainToolContext.attachFile(fileId);
          },
        });
      } catch (error) {
        if (error instanceof McpUnavailableError) {
          throw new Error(
            i18n.t("alert.mcp_unreachable", { url: error.url }),
          );
        }
        throw error;
      }
    }
    const skillsEnabled = isFeatureEnabled("skills");
    const skillMode = skillInvocationMode(localState.settings);
    let availableSkills = [];
    if (skillsEnabled) {
      try {
        availableSkills = await listAvailableSkills(conversationId);
      } catch (error) {
        console.warn("Could not list skills", error);
      }
    }
    if (skillsEnabled && plainPath && toolsActive && availableSkills.length) {
      customTools.push({
        name: "use_skill",
        description:
          "Load a task skill by id when its description matches the user's request. Returns the skill instructions and resources for this response.",
        parameters: {
          type: "object",
          properties: {
            skill: { type: "string", description: "Skill id from the available skills list" },
          },
          required: ["skill"],
        },
        execute: async (_id, args) => {
          const entry = availableSkills.find(
            (skill) =>
              skill.id === args?.skill || skill.name.toLowerCase() === String(args?.skill || "").toLowerCase(),
          );
          if (!entry) return `Unknown skill: ${args?.skill || ""}`;
          const loaded = await useSkillById(entry, skillMode);
          if (!loaded) return "The skill could not be loaded.";
          if (loaded.snapshot) notifySkillLoaded(conversationId, loaded.snapshot);
          return loaded.text;
        },
      });
    }

    // The browser extension is a direct integration: independent of the MCP
    // feature flag, the GWDG Tools MCP switch and the MCP tool policy. The
    // extension itself confirms every tab access.
    const plainExtensionServers =
      plainPath &&
      modelSupports &&
      !confidential &&
      !speechMode &&
      localState.settings?.tools?.browser_extension !== false
        ? extensionServers
        : [];
    let extensionMcpTools = null;
    if (plainExtensionServers.length > 0) {
      const takenNames = new Set([
        ...(brandTools?.definitions ?? [])
          .map((definition) => definition?.function?.name)
          .filter(Boolean),
        ...customTools.map((tool) => tool.name),
        ...(mcpTools?.tools ?? []).map((tool) => tool.name),
      ]);
      try {
        extensionMcpTools = await connectMcpServers(
          plainExtensionServers,
          takenNames,
          // The extension enforces its own per-category Ask/Allow/Never.
          { policy: "always" },
        );
      } catch (error) {
        // The browser extension is built in and on by default. An unavailable
        // extension must not stop the whole chat; the sidebar status turns red
        // and the turn continues without browser tools.
        if (error instanceof McpUnavailableError) {
          console.warn("Browser extension is not reachable:", error.message);
          extensionMcpTools = null;
        } else {
          throw error;
        }
      }
    }
    if (extensionMcpTools?.tools?.length) {
      systemPromptAPI += `\n\n--- Browser extension tools ---\nYou can use the installed browser extension tools (${extensionMcpTools.tools
        .map((tool) => tool.name)
        .join(", ")}) to inspect the user's browser. Every tab access needs the user's approval in the extension window.`;
    }
    const appToolDefinitions = [
      ...(brandTools?.definitions ?? []),
      ...[
        ...customTools,
        ...(mcpTools?.tools ?? []),
        ...(extensionMcpTools?.tools ?? []),
      ].map((tool) => ({
        type: "function",
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters || { type: "object", properties: {} },
        },
      })),
    ];
    const hasFunctionTools = appToolDefinitions.length > 0;
    if (hasFunctionTools) {
      conversationForAPI.settings.function_tools = appToolDefinitions;
      conversationForAPI.settings.tool_choice = "auto";
    }

    // Legacy switch some gateways still read; never send it against a brand's policy.
    if (
      conversationForAPI.settings &&
      (!isBrandExternalAllowed("web_search") || confidential)
    ) {
      conversationForAPI.settings.enable_web_search = false;
    }

    // Clean conversation for API call
    conversationForAPI = {
      ...conversationForAPI,
      messages: conversationForAPI.messages.filter(
        (message) => 
        message.role === "user"
        || message.role === "assistant"
      ),
    };

    // If a form was submitted, append the tool call (MCP/OpenAI function-calling
    // shape) the gateway executes with the user's chosen values.
    if (formSubmission?.tool_id) {
      const toolCallId = `call_${Date.now()}`;
      conversationForAPI.messages.push(
        {
          role: "user",
          content: "Please run the tool with my chosen settings.",
          tool_calls: [
            {
              id: toolCallId,
              type: "function",
              function: {
                name: formSubmission.tool_id,
                arguments: JSON.stringify(formSubmission.values || {}),
              },
            },
          ],
        },
        { role: "assistant", content: null }
      );
    }

    // Workspace and chat-folder instructions are captured once, on the first
    // request. Later edits stay out of this chat; the snapshot is reused.
    const workspaceInstructions = await getWorkspaceInstructionsPrompt(conversationId);
    if (workspaceInstructions) {
      systemPromptAPI = systemPromptAPI
        ? `${systemPromptAPI}\n\n${workspaceInstructions}`
        : workspaceInstructions;
    }

    const skillToolAvailable =
      skillsEnabled && modelSupports && (useBrowserAgent || toolsActive);
    const skillCatalogPrompt = skillToolAvailable
      ? buildSkillsCatalogPrompt(availableSkills, skillMode)
      : "";
    if (skillCatalogPrompt) {
      systemPromptAPI = systemPromptAPI
        ? `${systemPromptAPI}\n\n${skillCatalogPrompt}`
        : skillCatalogPrompt;
    }

    // Set system prompt in conversationForAPI
    if (systemPromptAPI) {
      conversationForAPI = {
        ...conversationForAPI,
        messages: [{
          role: "system",
          content: systemPromptAPI, // content is string here
        },
        ...conversationForAPI.messages,
      ]}
    }

    // Ensure timeout value is within valid range
    const timeoutAPI = (timeout >= 5000 && timeout <= 900000) ? timeout : 300000;

    if(!setLocalState){   
      // send the message WITHOUT changing the UI with any response
      // TODO handle errors and print them to the user
      for await (const chunk of chatCompletions(conversationForAPI, timeoutAPI)){
        console.log(chunk);
      }
      return;
    }
    // Pushing message into conversation history
    setLocalState((prev) => {
      const now = Date.now();
      const messages = [...prev.messages];
      const lastIndex = messages.length - 1;
      if (messages[lastIndex]?.role === "user") {
        const updated = { ...messages[lastIndex] };
        if (!updated.createdAt) updated.createdAt = now;
        if (speechTranscriptBefore) {
          updated.meta = {
            ...(updated.meta || {}),
            speechTranscript: speechTranscriptBefore,
          };
        }
        messages[lastIndex] = updated;
      }
      return {
        ...prev,
        // Add two new placeholder messages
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
        hasFirstPrompt: true,
        flush: true // Save to DB immediately
      };
    });

    // What has arrived so far, kept outside the stream readers so a mid-stream
    // error can still persist the partial message the user already saw instead
    // of replacing it with an empty error bubble.
    let streamedContent = null;
    let streamedThinking = false;
    let streamedUsage = null;
    let streamedSpeechTranscript = speechTranscriptBefore;
    let streamedAgent = null;

    // Stream assistant response into localState
    async function getChatChunk(conversationId, messageId = null) {
      let currentContent = [{"type": "text", "text": ""}];
      streamedContent = currentContent;
      streamedThinking = false;
      streamedUsage = null;
      streamedSpeechTranscript = speechTranscriptBefore;
      plainToolContext.attachFile = (fileId) => {
        currentContent.push({ type: "file", fileId });
        setLocalState((prev) => {
          if (prev.id !== conversationId) return prev;
          const messages = [...prev.messages];
          if (!messages[assistantIndex]) return prev;
          messages[assistantIndex] = {
            ...messages[assistantIndex],
            role: "assistant",
            content: [...currentContent],
            loading: true,
          };
          return { ...prev, messages, ignoreConflict: true };
        });
      };
      let collectedForms = [];
      let usage = null;
      let process_block = "";
      let inThinking = false;
      let message_text = "";
      let capturedSpeechTranscript = speechTranscriptBefore;

      const setPlainToolCalls = (calls) => {
        setLocalState((prev) => {
          if (prev.id !== conversationId) return prev;
          const messages = [...prev.messages];
          if (!messages[assistantIndex]) return prev;
          messages[assistantIndex] = {
            ...messages[assistantIndex],
            meta: {
              ...(messages[assistantIndex].meta || {}),
              plainToolCalls: calls,
            },
          };
          return { ...prev, messages, ignoreConflict: true };
        });
      };

      // App-side function tools may need a few more model calls in the same
      // turn: the model asks for a tool, the app runs it, and the answer is
      // appended for the continuation. The final text is one assistant message
      // and the tool exchange itself is never stored in the conversation.
      const maxRounds = hasFunctionTools ? 6 : 1;
      let requestMessages = conversationForAPI.messages;

      for (let round = 0; round < maxRounds; round++) {
        const toolCalls = new Map();
        let roundText = "";
        for await (const chunk of chatCompletions(
          { ...conversationForAPI, messages: requestMessages },
          timeoutAPI,
        )) {
          // A usage-only chunk (common with `stream_options.include_usage`) has
          // no choices, so index it defensively instead of failing the chunk.
          const delta = chunk?.choices?.[0]?.delta;
          if (chunk?.usage) {
            usage = chunk.usage;
            streamedUsage = chunk.usage;
          }
          // Check if reasoning exists
          if (delta?.reasoning) {
            process_block += delta.reasoning;
          }
          // App-side function tools arrive as OpenAI function-call deltas and are
          // accumulated, then run after the stream. Gateway status events and
          // editable forms (`<tool>.event` / `<tool>.form`) are handled here.
          if (Array.isArray(delta?.tool_calls) && delta.tool_calls.length > 0) {
            for (const call of delta.tool_calls) {
              const rawName = call?.function?.name;
              const isGatewayEvent =
                typeof rawName === "string" &&
                (rawName.endsWith(".event") || rawName.endsWith(".form"));
              if (hasFunctionTools && !isGatewayEvent) {
                const index = call?.index ?? 0;
                const entry = toolCalls.get(index) || {
                  id: call?.id || "",
                  name: "",
                  args: "",
                };
                if (call?.id) entry.id = call.id;
                if (rawName) entry.name += rawName;
                if (typeof call?.function?.arguments === "string") {
                  entry.args += call.function.arguments;
                }
                toolCalls.set(index, entry);
                continue;
              }
              try {
                const name = rawName;
                let arg = call?.function?.arguments;
                if (typeof arg === "string") arg = JSON.parse(arg);
                if (
                  speechMode &&
                  name === "audio_transcription.event" &&
                  arg?.event === "done" &&
                  typeof arg?.transcription === "string" &&
                  arg.transcription.trim()
                ) {
                  const transcript = arg.transcription.trim();
                  capturedSpeechTranscript = transcript;
                  streamedSpeechTranscript = transcript;
                  setLocalState((prev) => {
                    if (prev.id !== conversationId) return prev;
                    const userIndex = assistantIndex - 1;
                    const userMessage = prev.messages[userIndex];
                    if (!userMessage || userMessage.role !== "user") return prev;
                    const messages = [...prev.messages];
                    messages[userIndex] = {
                      ...userMessage,
                      meta: { ...(userMessage.meta || {}), speechTranscript: transcript },
                    };
                    return { ...prev, messages, flush: true };
                  });
                }
                const handled =
                  speechMode && name === "audio_transcription.event"
                    ? {}
                    : handleToolEvent(name, arg);
                if (handled?.text) {
                  process_block += handled.text;
                }
                if (handled?.form) {
                  collectedForms.push({ type: "form", form: handled.form });
                }
              } catch (err) {
                console.warn("Didn't understand: ", delta)
              }
            }
          }
          
          // Attempt to receive file
          let fileId = null;
          if (delta?.audio) {
            // Process audio output
            try {
              console.log("Receiving audio...");
              const base64_data = delta.audio?.data;
              const transcript = delta.audio?.transcript;
  
              const format = delta.audio?.format || "wav";
              const filename = delta.audio?.filename || `output.${format}`;
              const mimeType = format === "mp3" ? "audio/mpeg" : `audio/${format}`;
              fileId = await receiveFile(base64_data, mimeType, filename, conversationId, format);
            } catch (err) {
              console.error("Error receiving audio file:", err);
            }
          } else if (delta?.content && typeof delta.content !== String) {
            // Attempt to save file
              try {
                if (delta.content?.type === "image") {
                  // Process image input
                  console.log("Receiving image...");
                  const base64_dataURL = delta.content?.image_url;
  
                  // Extract base64 and mime type
                  const matches = base64_dataURL.match(/^data:(.+);base64,(.*)$/);
                  if (!matches) {
                    throw new Error("Invalid base64 image data");
                  }
  
                  const mimeType = matches[1];
                  const base64Data = matches[2];
                  fileId = await receiveFile(base64Data, mimeType, "image_output", conversationId);
                }
              } catch (err) {
                console.error("Error processing image chunk:", err);
                continue;
              }
          }
          if (fileId) {
            // Attach new file to model output
            currentContent.push({"type": "file", "fileId": fileId})
            setLocalState(prev => {
              if (prev.id !== conversationId) {
                return prev;
              }
              const messages = [...prev.messages];
              if (!messages[assistantIndex]) return prev;
              messages[assistantIndex] = {
                ...messages[assistantIndex],
                role: "assistant",
                content: currentContent,
                loading: true,
              };
              return { ...prev, messages, ignoreConflict: true };
            });
          }
          if (process_block) {
            if (!inThinking) {
              message_text += "<think>";
              inThinking = true;
            }
            message_text += process_block;
            process_block = "";
          }
          if (delta?.content && typeof delta.content === "string") {
            if (inThinking) {
              message_text += "</think>";
              inThinking = false;
            }
            // Process string input
            message_text += delta.content;
            roundText += delta.content;
          }
          // UI update
          currentContent[0].text = message_text;
          streamedThinking = inThinking;
          setLocalState(prev => {
            if (prev.id !== conversationId) {
              return prev;
            }
            const messages = [...prev.messages];
            if (!messages[assistantIndex]) return prev;
            messages[assistantIndex] = {
              ...messages[assistantIndex],
              role: "assistant",
              content: currentContent,
              loading: true,
            };
            return { ...prev, messages, ignoreConflict: true };
          });
        }

        // An app-side tool round: run the calls, append the exchange for the
        // continuation, and stop after the last round. A short preamble the model
        // wrote before the call stays in the visible answer; the tool exchange
        // itself is never persisted.
        if (hasFunctionTools && toolCalls.size > 0 && round < maxRounds - 1) {
          const calls = [...toolCalls.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([index, value]) => {
              let args = {};
              try {
                args = value.args ? JSON.parse(value.args) : {};
              } catch {
                args = {};
              }
              return {
                id: value.id || `call_${round}_${index}`,
                name: value.name,
                arguments: value.args || "{}",
                args,
              };
            })
            .filter((call) => call.name);
          if (calls.length > 0) {
            const assistantMessage = {
              role: "assistant",
              content: roundText || null,
              tool_calls: calls.map((call) => ({
                id: call.id,
                type: "function",
                function: { name: call.name, arguments: call.arguments },
              })),
            };
            const toolMessages = [];
            const plainCalls = calls.map((call) => ({
              id: call.id,
              name: call.name,
              arguments: call.args,
            }));
            setPlainToolCalls(plainCalls);
            for (const [callIndex, call] of calls.entries()) {
              let result;
              try {
                const customTool = customTools.find(
                  (tool) => tool.name === call.name,
                );
                const mcpTool = (mcpTools?.tools ?? []).find(
                  (tool) => tool.name === call.name,
                );
                const extensionTool = (extensionMcpTools?.tools ?? []).find(
                  (tool) => tool.name === call.name,
                );
                if (customTool) {
                  result = appToolResultText(
                    await customTool.execute(call.id, call.args),
                  );
                } else if (mcpTool) {
                  result = appToolResultText(
                    await mcpTool.execute(call.id, call.args),
                  );
                } else if (extensionTool) {
                  result = appToolResultText(
                    await extensionTool.execute(call.id, call.args),
                  );
                } else if (
                  (brandTools?.definitions ?? []).some(
                    (definition) =>
                      definition?.function?.name === call.name,
                  )
                ) {
                  result = await brandTools.run(call.name, call.args);
                } else {
                  throw new Error(`Unknown tool: ${call.name}`);
                }
              } catch (error) {
                result = `The tool failed: ${error?.message || error}`;
              }
              plainCalls[callIndex] = {
                ...plainCalls[callIndex],
                result:
                  typeof result === "string" ? result : JSON.stringify(result),
              };
              setPlainToolCalls([...plainCalls]);
              toolMessages.push({
                role: "tool",
                tool_call_id: call.id,
                content:
                  typeof result === "string" ? result : JSON.stringify(result),
              });
            }
            requestMessages = [
              ...requestMessages,
              assistantMessage,
              ...toolMessages,
            ];
            continue;
          }
        }
        // A round without a tool call ends the turn. Without this the loop sends
        // the same request again and appends the answer a second time, which
        // glued a repeated `gaia-quiz` fence into one broken code block.
        break;
      }
      if (inThinking) {
        message_text += "</think>";
        inThinking = false;
        currentContent[0].text = message_text
      }
      if (collectedForms.length > 0) {
        currentContent.push(...collectedForms);
      }
      if (arcanaTools) {
        const documents = arcanaTools.getDocuments?.() ?? [];
        if (documents.length > 0) {
          currentContent[0].text = appendArcanaDocumentMarkers(
            currentContent[0].text,
            documents,
          );
        }
      }
      return {
        answer: currentContent,
        usage,
        speechTranscript: capturedSpeechTranscript,
      }
    }

    // Run the turn through the agent loop, which calls tools in the browser
    async function getAgentChunk(conversationId) {
      const { runAgentTurn } = await import("../agent/runAgent");
      const showTurn = ({ text, files, agentMessages, documents }) => {
        streamedAgent = { text, files, agentMessages, documents };
        return setLocalState(prev => {
          if (prev.id !== conversationId) {
            return prev;
          }
          const messages = [...prev.messages];
          messages[messages.length - 2] = {
            ...messages[messages.length - 2],
            role: "assistant",
            content: [{ type: "text", text }, ...files],
            loading: true,
            meta: { agent: agentMessages },
          };
          return { ...prev, messages, ignoreConflict: true };
        });
      };
      const handleMcpNameMismatch = (server, actualName) =>
        confirmMcpNameChange({
          openModal,
          setLocalState,
          dispatch,
          conversationId,
          server,
          actualName,
        });
      const result = await runAgentTurn({
        conversationId,
        // Up to and including the new user message
        uiMessages: localState.messages,
        systemPrompt: systemPromptAPI,
        settings: { ...localState.settings, mcp_servers: effectiveMcpServers },
        persona: localState.persona,
        mcpToolPolicy,
        browserExtensionServers: extensionServers,
        onUpdate: showTurn,
        onMcpNameMismatch: handleMcpNameMismatch,
      });
      if (result.error && !result.text) throw new Error(result.error);
      if (result.error) notifyError(result.error);
      return {
        // The source cards are appended here, by the app, so the model's own text
        // can never produce one and a stored answer keeps them.
        answer: [
          {
            type: "text",
            text: appendArcanaDocumentMarkers(result.text, result.documents),
          },
          ...result.files,
        ],
        usage: result.usage,
        agent: result.agentMessages,
      };
    }

    let responseContent = "";
    let usage = null;
    let chatChunk = null;
    let speechTranscriptForTurn = "";
    let meta = undefined;
    let choicesProposed = [];
    let streamFailed = false;
    try {
      // Get chat completion response
      chatChunk = useBrowserAgent
        ? await getAgentChunk(conversationId)
        : await getChatChunk(conversationId);
      responseContent = chatChunk?.answer || ""
      usage = chatChunk?.usage;
      speechTranscriptForTurn = chatChunk?.speechTranscript || "";
      meta = {
        model: localState.settings.model?.name || localState.settings.model?.id || "",
        usage,
        ...(chatChunk?.agent ? { agent: chatChunk.agent } : {}),
      };
    } catch (error) {
      const errorType = error?.type || "Error";
      const errorMsg = error?.error?.message || error?.error || error?.message || "An unknown error occurred";
      const errorStatus = error?.status ? `${error.status}` : "";
      notifyError(`${errorType}: ${errorMsg.toString()} (${errorStatus})`);
      console.error(error);
      meta = {
        model: localState.settings.model?.name || localState.settings.model?.id || "",
        error: `${errorType} ${errorStatus}: ${errorMsg.toString()}`
      };
      streamFailed = true;
      // Keep whatever arrived before the error. A plain stream exposes the live
      // content array; an agent turn records its last update as it streams.
      if (streamedAgent && (streamedAgent.text || streamedAgent.files?.length)) {
        responseContent = [
          {
            type: "text",
            text: appendArcanaDocumentMarkers(
              streamedAgent.text ?? "",
              streamedAgent.documents ?? [],
            ),
          },
          ...(streamedAgent.files ?? []),
        ];
        if (streamedAgent.agentMessages?.length) {
          meta.agent = streamedAgent.agentMessages;
        }
      } else if (
        Array.isArray(streamedContent) &&
        streamedContent.some((item) =>
          item?.type === "text" ? Boolean(item.text) : item?.type !== "text",
        )
      ) {
        responseContent = streamedContent.map((item, index) =>
          index === 0 && item?.type === "text" && streamedThinking
            ? { ...item, text: `${item.text || ""}</think>` }
            : item,
        );
        if (streamedUsage) meta.usage = streamedUsage;
        if (streamedSpeechTranscript) {
          speechTranscriptForTurn = streamedSpeechTranscript;
        }
      }
    } finally {
      try {
        arcanaTools?.close?.();
      } catch {}
      // Update choices
      if (!streamFailed && choicesModule && suggestUserPrompts) {
        try {
          const content = localState.messages.map((message) => {
          if (Array.isArray(message.content)){
            return message.role + ": " + message.content[0].text;
          }
          });
          content.push("assistant: " + responseContent[0].text)

          const response = await generateChoiceProposal(
            content.join("\n\n")
          );
          choicesProposed = response;
        } catch (error) {
          console.error("Failed to generate choices: ", error.name, error.message);
          notifyError("Failed to generate choices.");
        }
      }

      // Set loading to false
      setLocalState(prev => {
        if (prev.id !== conversationId) {
          // Handle save when conversation is not active, ideally save directly into DB (TODO)
          const messages = [...localState.messages,
            { role: "assistant", content: responseContent, loading: false, meta, createdAt: Date.now() },
            { role: "user", content: [{ type: "text", text: "" }] },
          ];
          // The topic is not part of this snapshot's contract: a move may have
          // happened while the response was streaming, and writing the old
          // folderId back would undo it.
          const { folderId: _folderId, ...snapshot } = localState;
          void updateConversation(
            conversationId,
            { ...snapshot, messages, hasFirstPrompt: true },
            true
          ).catch((error) => {
            console.error("Failed to save inactive conversation:", error);
          });
          return prev;
        }
        const choices = choicesProposed;
        const messages = [...prev.messages];
        if (!messages[assistantIndex]) return prev;
        messages[assistantIndex] = {
          ...messages[assistantIndex],
          role: "assistant",
          content: responseContent,
          loading: false,
          meta
        };
        return { ...prev, messages, choices, flush: true };
      });
    }

    // If not successful don't continue
    if (streamFailed || !responseContent) {
      // TODO clean up localState
      return;
    }

    delete conversationForAPI.settings?.arcana;

    // Keep last message sent by user for possible memory update
    let newUserMessage = undefined;
    try {
      newUserMessage = conversationForAPI.messages.at(-1).content;
      if (Array.isArray(newUserMessage)) {
        newUserMessage = newUserMessage.find((item) => item?.type === "text")?.text;
      }
      if (!newUserMessage && speechMode) {
        newUserMessage = speechTranscriptForTurn;
      }
    } catch (error) {
      console.log("Warning: couldn't find new user message. Memory will not be updated");
    }

    // Generate title if conversation is new
    // Change model if defined in config
    try {
      conversationForAPI.messages = [
        ...conversationForAPI.messages,
        { role: "assistant", content: responseContent },
        { role: "user", content: "" }
      ];
      // Only generate the title on the first prompt when setTitleOnce is enabled
      if (!setTitleOnce || conversationForAPI.messages.length <= 4) {
        const title = await generateTitle(conversationForAPI.messages);
        console.log("Generated title is ", title)
        setLocalState(prev => {
          if (prev.id !== conversationId) {
            updateConversationMeta(conversationId, {title})
            return prev;
          }
          return { ...prev, title, flush: true, };
        });
      }
    } catch (error) {
      console.error("Failed to generate title: ", error);
    }

    // Update memory if enabled
    try {
      if (memoryMode === 2 && newUserMessage) {
        const memoryResponse = await generateMemory(
          newUserMessage,
          memories
        );
        const cleanedResponse = memoryResponse.replace(/,(\s*[}$])/g, "$1");
        const jsonResponse = JSON.parse(cleanedResponse);
        if (jsonResponse.store) {
          const memoryText = jsonResponse.memory_sentence.trim();
          if (jsonResponse.replace) {
            const line_number = jsonResponse.line_number - 1;
            dispatch(
              editMemory({
                index: line_number,
                text: memoryText,
                groupId: memoryGroupId,
              }),
            );
          } else {
            dispatch(addMemory({ text: memoryText, groupId: memoryGroupId }));
          }
          notifySuccess("Memory updated successfully.");
        }
      }
    } catch (error) {
      console.error("Failed to update memory: ", error.name, error.message);
      notifyError("Failed to update memory.");
    }

  } catch (error) {
    // ‌Handle Errors
    if (error.name === "AbortError") {
      notifyError("Request aborted.");
    } else if (error.message) {
      console.log(error)
      notifyError(error.message);
    } else {
      notifyError("An unknown error occurred");
    }
  }
};

export default sendMessage;
