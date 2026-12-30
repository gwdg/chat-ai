// hooks/useImportConversation.ts (or .js)
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { getDefaultSettings } from "../utils/conversationUtils";
import { useToast } from "./useToast";
import { createConversation, deleteConversation, ensureFolder, getFolder, newId, saveFileReady } from "../db";
import { attachWorkspaceChat } from "../db/workspaceDb";
import { dataURLtoFile } from "../utils/attachments";
import { selectUserSettings, importUserSettings } from "../Redux/reducers/userSettingsReducer";
import {
  arcanaShareRefsFromPersona,
  parseArcanaShareRef,
} from "../utils/arcanaShareLink";
import { isBrandLocked } from "../config/brandPolicy";
import { ConversationStorageProvider } from "../workspace/providers/conversation";
import { streamOf } from "../workspace/bytes";
import { isFeatureEnabled } from "../config/deployment";
import { importPersonaLinkedSkills } from "../utils/skills";

/**
 * `arcana_v2` and `remote_file_access` were the previous names of the
 * `arcana_tools` tool toggle. Map old exports and tool-type lists onto it.
 */
function normalizeImportedToolKey(key) {
  return key === "arcana_v2" || key === "remote_file_access"
    ? "arcana_tools"
    : key;
}

function normalizeImportedTools(tools) {
  if (!tools || typeof tools !== "object") return tools;
  const normalized = {};
  for (const [key, value] of Object.entries(tools)) {
    const nextKey = normalizeImportedToolKey(key);
    // A legacy key must not override an explicit new one.
    if (nextKey === key || normalized[nextKey] === undefined) {
      normalized[nextKey] = value;
    }
  }
  return normalized;
}

/**
 * useImportConversation
 * Returns an async function you can call from a component to import a conversation.
 */
export function useImportConversation() {
  const { notifySuccess, notifyError } = useToast();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const userSettings = useSelector(selectUserSettings);
  const defaultSettings = getDefaultSettings(userSettings);

  const extractMessageContent = async (message, conversationId = null) => {
    let res = [{
      "type": "text",
      "text": "",
    }]
    try {
      if (!message) return res; // Fallback
      const content = message?.content || message;
      if (!content) return res;
      // if message or content is string
      if (typeof content === "string") {
        res[0].text = content;
        return res;
      }

      // if message or content is array
      if (Array.isArray(content)) {
        res = await Promise.all(
          content.map(async (item) => (await extractMessageContent(item, conversationId))[0]),
        );
        if (res[0]?.type !== "text") {
          res.unshift({type: "text", text: ""});
        } 
        return res;
      }
      // If contentItem is an image
      if (content?.type === "image_url") {
        if (!content?.image_url || !content?.image_url?.url) return res;
        const dataURL = content.image_url.url; // base64 starting with data:image/..
        const filename = content?.name || content.image_url?.filename || "image";
        const file = dataURLtoFile(dataURL, filename);
        if (!file) return res; // fallback
        const fileId = await saveFileReady(conversationId, file);
        console.log("Saved new file", fileId)
        return [{
          "type": "file",
          "fileId": fileId,
        }]
      }
      // If contentItem is an audio file
      if (content?.type === "input_audio") {
        if (!content?.input_audio || !content?.input_audio?.data) return res;
        const format = content.input_audio?.format || "wav";
        const filename = content?.name || content.input_audio?.filename || "audio"; 
        const mimeType = format === "wav" ? "audio/wav" : "audio/mpeg";
        // Convert OpenAI format to DataURL
        const dataURL = "data:" + mimeType + ";base64," + content.input_audio.data;
        const file = dataURLtoFile(dataURL, filename);
        if (!file) return res; // fallback
        const fileId = await saveFileReady(conversationId, file);
        console.log("Saved new file", fileId)
        return [{
          "type": "file",
          "fileId": fileId,
        }]
      }
      // If contentItem is any file
      if (content?.type === "file") {
        if (!content?.file || !content?.file?.file_data) return res;
        const data = content.file.file_data; // base64
        const filename = content?.name || content.file?.filename || "file"; 
        const file = dataURLtoFile(data, filename);
        if (!file) return res; // fallback
        const fileId = await saveFileReady(conversationId, file);
        console.log("Saved new file", fileId)
        return [{
          "type": "file",
          "fileId": fileId,
        }]
      }

      // if message or content has "text" element
      if (typeof content?.text === "string") {
        res[0].text = content.text;
        return res;
      }
      // if message or content has "data" element
      if (typeof content?.data === "string") {
        res[0].text = content.data;
        return res;
      }
    } catch(err) {
      console.warn("Failed to parse message:", err)
    }
    return res;
  }

  function extractParameter(data, key) {
    return (
      data?.[key] ??
      data?.settings?.[key] ??
      data?.model?.[key] ??
      data?.arcana?.[key] ??
      null
    );
  }

  const importConversation = async (
    data,
    silent = false,
    topicId = null,
    options = {},
  ) => {
    const conversationId = options.metaChat ? "meta-chat" : newId();
    try {
      if (data?.user_settings) dispatch(importUserSettings(data.user_settings));
      if (data?.meta_chat) {
        await importConversation(data.meta_chat, true, null, {
          metaChat: true,
        });
        if (!Array.isArray(data.conversations)) return;
      }
      // Handle multiple conversations import
      if (Array.isArray(data?.conversations)) {
        for (const c of data.conversations) {
          // Each imported chat joins the workspace the import was started in.
          await importConversation(c, false, topicId, {
            workspaceId: options.workspaceId,
          });
        }
        return;
      }
      // Sanitize messages
      let sanitizedMessages = [ {
        role: "system",
        content: [
          {
            type: "text",
            text: "You are a helpful assistant."
          }
        ],},
      ];
  
      let expectUserMessage = true; // switch roles after each message
      const messages = data?.messages || data?.conversation || (Array.isArray(data) ? data : undefined);
      if (messages) {
        // Look for system prompt
        const systemMessage = messages.find((msg) => msg.role === "system");
        sanitizedMessages[0].content = await extractMessageContent(systemMessage, conversationId);
        // Sanitize user + assistant messages
        try {       
          for (let i = 0; i < messages.length; i++) {
            const message = messages[i];
            if (!message?.role) {
              // TODO robustness - check if string and add it
              continue;
            }
            if (message.role === "system") continue;
            if (message.role === "info") {
              sanitizedMessages.push({
                "role": "info",
                "content": await extractMessageContent(message, conversationId),
              });
              continue;
            }

            if (message.role === "user") {
              if (!expectUserMessage) {
                // Add an empty assistant message to fix the ordering
                sanitizedMessages.push({
                  "role": "assistant",
                  "content": [{
                    "type": "text",
                    "text": "",
                  }]
                })
                expectUserMessage = true;
              }
              sanitizedMessages.push({
                "role": "user",
                "content": await extractMessageContent(message, conversationId),
              })
              
            } else if (message.role === "assistant") {
              if (expectUserMessage) {
                // Add an empty user message to fix the ordering
                sanitizedMessages.push({
                  "role": "user",
                  "content": [{
                    "type": "text",
                    "text": "",
                  }]
                })
                expectUserMessage = false;
              }
              sanitizedMessages.push({
                "role": "assistant",
                "content": await extractMessageContent(message, conversationId),
              })

              if (message?.feedback){
                sanitizedMessages[sanitizedMessages.length-1].feedback = message.feedback;
              }
            } else {
              console.warn("Unrecognized role: ", message.role)
              continue;
            }           
            expectUserMessage = !expectUserMessage;
          }
        } catch (err) {
          console.warn("Failed to extract all messages:", err)
        }
      }

      // Push user message as prompt
      if (expectUserMessage) {
        sanitizedMessages.push({
          "role": "user",
          "content": [{
            "type": "text",
            "text": "",
          }]
        })
      }
      // Populate settings from data
      let settings = { ...defaultSettings };

      // Check for system prompt in data settings
      const system_prompt = extractParameter(data, "system_prompt") || extractParameter(data, "systemPrompt");
      if (system_prompt && typeof system_prompt === "string")
        sanitizedMessages[0].content = await extractMessageContent(system_prompt, conversationId);
      
      // temperature
      const temperature =
        extractParameter(data, "temperature") ??
        extractParameter(data, "temp") ??
        extractParameter(data, "settings.temperature");
      if (typeof temperature === "number" && temperature >= 0 && temperature <= 2.0) {
        settings.temperature = temperature;
      }

      // top_p
      const top_p = extractParameter(data, "top_p") || extractParameter(data, "topP");
      if (top_p && typeof top_p === "number" && top_p > 0 && top_p <= 2.0)
        settings.top_p = top_p;

      // reasoning_effort (index into the model's reasoning_options)
      const reasoning_effort = extractParameter(data, "reasoning_effort");
      if (Number.isInteger(reasoning_effort) && reasoning_effort >= 0)
        settings.reasoning_effort = reasoning_effort;

      // model
      let model = {};
      const model_id = extractParameter(data, "model") || extractParameter(data, "model_api") || extractParameter(data, "model-id");
      if (model_id) {
        if (typeof model_id === "string") {
          model.id = model_id;
          model.name = model_id;
        }
        else if (typeof model_id?.id === "string") {
          model = model_id;
        }
      }
      const model_name = extractParameter(data, "model-name") || extractParameter(data, "model_name");
      if (model_name && typeof model_name === "string") {
        model.name = model_name;
      }
      // Replace model if we have all information
      if (model?.id && model?.name) settings.model = model;

      const dataClassification =
        extractParameter(data, "data_classification") ??
        extractParameter(data, "settings.data_classification");
      if (
        dataClassification === "confidential" ||
        dataClassification === "public"
      ) {
        settings.data_classification = dataClassification;
      }

      // tools
      const enable_tools = extractParameter(data, "enable_tools")
      if (typeof enable_tools === "boolean") {
        settings.enable_tools = enable_tools;
      }
      const agentic_mode =
        extractParameter(data, "agentic_mode") ??
        extractParameter(data, "settings.agentic_mode");
      if (typeof agentic_mode === "boolean") {
        settings.agentic_mode = agentic_mode;
      }
      const tools = extractParameter(data, "tools");
      if (Array.isArray(tools)) {
        const allFalse = Object.fromEntries(
          Object.keys(settings.tools || {}).map(key => [key, false])
        );
        settings.tools = normalizeImportedTools({
          ...allFalse,
          ...Object.fromEntries(tools
            .filter(t => t.type !== "web_search" && t.type !== "fetch_url")
            .map(t => [normalizeImportedToolKey(t.type), true]))
        });
        // TODO check if web search can be added
      } else if (tools && typeof tools === "object") {
        tools['web_search'] = false;
        tools['fecth_url'] = false;
        settings.tools = normalizeImportedTools(tools)
      }

      // MCP servers
      const mcp_servers = extractParameter(data, "mcp_servers") || extractParameter(data, "mcp-servers");
      if (Array.isArray(mcp_servers) || typeof mcp_servers === "string") {
        settings.mcp_servers = mcp_servers;
      }

      // memory
      const memory = extractParameter(data, "memory");
      if (memory && typeof memory === "number" && [0, 1, 2].some(v => v == memory))
        settings.memory = [0,1,2].find(v => v == memory);

      // per-conversation memory mode
      const memory_mode_override = extractParameter(data, "memory_mode_override");
      if (memory_mode_override === "default") {
        settings.memory_mode_override = "default";
      } else if ([0, 1, 2].includes(Number(memory_mode_override))) {
        settings.memory_mode_override = Number(memory_mode_override);
      }

      // per-conversation memory group
      const memory_group_override = extractParameter(data, "memory_group_override");
      if (typeof memory_group_override === "string") {
        settings.memory_group_override = memory_group_override;
      }

      // arcana
      //
      // Only an exported chat's own `settings.arcana` is the legacy gateway
      // binding. A persona's top-level `arcana` is its knowledge base and is
      // imported below as an app-side read collection instead; sending the same
      // id to the server-side gateway would ask a second service for a
      // collection it does not know.
      let arcana = {};
      const arcana_id = data?.settings?.arcana ?? data?.model?.arcana;
      if (arcana_id) {
        if (typeof arcana_id === "string") {
          arcana.id = arcana_id;
        } else if (typeof arcana_id?.id === "string") {
          arcana = arcana_id;
        }
      }
      // Replace arcana if exists
      if (arcana?.id) settings.arcana = arcana;

      // A chat that was exported from a share link keeps its collection binding.
      const arcanaShare = extractParameter(data, "arcana_share");
      const arcanaShareRef = parseArcanaShareRef(
        typeof arcanaShare === "string"
          ? arcanaShare
          : arcanaShare?.collection,
      );
      if (arcanaShareRef) {
        settings.arcana_share = {
          ...arcanaShareRef,
          name: String(arcanaShare?.name || arcanaShareRef.name).trim(),
        };
        // The read tools need tools on, unless a brand fixes that switch.
        if (!isBrandLocked("tools")) settings.enable_tools = true;
      }

      // The chat may carry several collections, each with a short description.
      const arcanaShares = extractParameter(data, "arcana_shares");
      const shareList = [];
      const seenShares = new Set();
      if (Array.isArray(arcanaShares)) {
        for (const item of arcanaShares) {
          const ref = parseArcanaShareRef(
            typeof item === "string" ? item : item?.collection,
          );
          if (!ref || seenShares.has(ref.collection)) continue;
          seenShares.add(ref.collection);
          const description =
            typeof item?.description === "string" ? item.description.trim() : "";
          shareList.push({
            ...ref,
            name: String(item?.name || ref.name).trim(),
            ...(description ? { description } : {}),
          });
        }
        if (shareList.length) {
          if (!isBrandLocked("tools")) settings.enable_tools = true;
        }
      }

      // A persona's `arcana` block is its knowledge base. Import it as a read
      // binding of this chat (the Arcana Tools list), so the agent can search
      // the collection, quote a page and show it as a source card. The legacy
      // `settings.arcana` above stays for the server-side gateway, but it is
      // not what the app-side read tools use. `enable_tools` is deliberately
      // left alone: the Arcana tools run in the agent path and a course persona
      // may keep GWDG Tools off.
      for (const ref of arcanaShareRefsFromPersona(data?.arcana)) {
        if (seenShares.has(ref.collection)) continue;
        seenShares.add(ref.collection);
        shareList.push(ref);
      }
      if (shareList.length) {
        settings.arcana_shares = shareList;
        if (!isBrandLocked("tools")) {
          settings.tools = { ...(settings.tools || {}), arcana_tools: true };
        }
      }

      // Determine folder assignment
      let folderId = topicId;
      const folderRef =
        extractParameter(data, "folderId") ||
        extractParameter(data, "folder_id") ||
        extractParameter(data, "folder") ||
        extractParameter(data, "topicId") || 
        extractParameter(data, "topic_id") || 
        extractParameter(data, "topic");
      const folderName =
          extractParameter(data, "folderName") ||
          extractParameter(data, "folder_name") ||
          folderRef?.name;
      if (typeof folderRef === "string") {
        const existing = await getFolder(folderRef);
        folderId = existing?.id ?? null;
      } else if (folderRef?.id) {
        const existing = await getFolder(folderRef.id);
        folderId = existing?.id ?? null;
      }
      if (!folderId && typeof folderName === "string") {
        if (typeof folderRef === "string") {
          folderId = await ensureFolder(folderName, folderRef);
        } else {
          folderId = await ensureFolder(folderName);
        }
      }

      if (options.metaChat) {
        await deleteConversation("meta-chat");
      }

      // Persona chats keep their title and description so the chat can show
      // a banner with the persona information.
      const explicitPersona = options.persona || data?.persona || null;
      const personaDescription =
        String(explicitPersona?.description || "").trim() ||
        String(data?.subtitle || "").trim() ||
        String(data?.description || "").trim();
      const personaTitle =
        String(explicitPersona?.title || "").trim() ||
        String(data?.title || "").trim();
      const personaInfo =
        explicitPersona || personaDescription
          ? {
              ...(explicitPersona || {}),
              title: personaTitle,
              description: personaDescription,
            }
          : null;
      // A persona that carries a course keeps the id, so the chat banner can
      // link back to `/course/<id>`.
      const personaCourseId = String(
        explicitPersona?.courseId || data?.course?.id || "",
      ).trim();
      if (personaInfo && personaCourseId) {
        personaInfo.courseId = personaCourseId;
      }

      // Create new conversation
      const newId = await createConversation(
        {
          id: conversationId,
          title: data?.title || "Imported Conversation",
          messages: sanitizedMessages,
          settings: settings,
          folderId: folderId ?? null,
          isMetaChat: options.metaChat === true,
          persona: personaInfo,
        },
      )

      if (!newId) {
        throw new Error("Failed to create new conversation");
      }
      // An import started inside a workspace (or from a chat that belongs to
      // one) joins that workspace, exactly like "New chat" does.
      if (options.workspaceId && !options.metaChat) {
        await attachWorkspaceChat(options.workspaceId, newId);
      }
      // Some persona imports seed the chat's own root (for example a workspace
      // AGENTS.md), before the first message can capture instructions.
      if (Array.isArray(options.rootFiles) && options.rootFiles.length) {
        const provider = new ConversationStorageProvider(
          "imported-chat-files",
          newId,
        );
        await provider.connect();
        for (const file of options.rootFiles) {
          if (!file?.path || typeof file.content !== "string") continue;
          await provider.write(file.path, streamOf(file.content), {
            overwrite: true,
          });
        }
      }
      if (
        !options.metaChat &&
        isFeatureEnabled("skills") &&
        Array.isArray(data?.skills)
      ) {
        await importPersonaLinkedSkills(newId, data.skills);
      }
      console.log("Navigating to new chat");
      if (!silent && !options.metaChat) navigate(`/chat/${newId}`, { replace: true });
      if (!silent && !options.metaChat) notifySuccess("Chat imported successfully");
      return newId;
    } catch (error) {
      console.error("Import error:", error);
      notifyError("Failed to import conversation")
      throw new Error("Failed to import conversation");
    }
  }

  return importConversation;
}
