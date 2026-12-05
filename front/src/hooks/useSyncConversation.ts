import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { getConversation, updateConversation } from "../db";

import type { HydratedConversation } from "../db/dbTypes";

import { selectLastConversation } from "../Redux/reducers/lastConversationSlice.jsx";

import { createConversation, getConversationMeta, getLastModifiedConversationMeta, updateConversationMeta } from "../db/index";

import { validate as validateUUID, version as versionUUID } from "uuid";
import { useModal } from "../modals/ModalContext";
import { selectUserSettings } from "../Redux/reducers/userSettingsReducer";
import { getDefaultConversation } from "../utils/conversationUtils";
import { CONVERSATION_MOVED_EVENT } from "../utils/conversationEvents";
import { useImportConversation } from "./useImportConversation";
import { decodeBase64UrlUtf8 } from "../utils/base64url";
import {
  ARCANA_LEGACY_LINK_PARAM,
  ARCANA_LINK_PARAM,
  ARCANA_SHARE_PARAM,
  arcanaRefId,
  arcanaShareRefsFromPersona,
  arcanaSharesFromSettings,
  parseArcanaShareRef,
} from "../utils/arcanaShareLink";
import { coursePersonaPath } from "../utils/courseCatalog";
import { fetchPersona } from "../utils/personaCatalog";
import { isBrandLocked } from "../config/brandPolicy";
function validateConversationId(conversationId: string): boolean {
  return validateUUID(conversationId) && versionUUID(conversationId) === 4;
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasImportedWebSearchEnabled(settings: any): boolean {
  if (!settings || typeof settings !== "object") return false;
  const tools = isPlainObject(settings.tools) ? settings.tools : {};
  const legacyEnableWebSearch = settings.enable_web_search === true;
  return legacyEnableWebSearch || tools.web_search === true || tools.fetch_url === true;
}

function hasImportedMcpServers(settings: any): boolean {
  if (!settings || typeof settings !== "object") return false;
  const mcpServers = settings.mcp_servers;
  if (typeof mcpServers === "string") return mcpServers.trim().length > 0;
  if (Array.isArray(mcpServers)) return mcpServers.length > 0;
  return false;
}

function coerceBoolean(value: any): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return undefined;
}

function coerceFiniteNumber(value: any): number | undefined {
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : undefined;
}

async function loadConversation(navigate, conversationId, lastConversationId, userSettings = {}, sharedSettings = null, importURL = null, importConversation = null, searchParams = null): Promise<HydratedConversation | undefined> {
  // Handle import URL
  if (importURL) {
    try {
        const response = await fetch(importURL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        await importConversation(data); // Import and navigate to new conversationId
    } catch (error) {
        console.error("Failed to import from URL:", error);
    }
    return;
  }

  // If conversationId in URL, try to use it
  if (conversationId) {
    // Check if Id is valid UUID
    if(!validateConversationId(conversationId)) {
      console.error("Invalid conversation: ", conversationId);
      navigate("/notfound");
      return undefined
    }

    // if valid UUID, try to load from dexie
    try {
      const conversation = await getConversation(conversationId);
      if (!conversation) {
        console.log("Conversation ", conversationId, " not found");
        navigate(`/notfound`);
        return undefined
      }
      console.log("Loaded conversation, ", conversation.id);
      return conversation;
    } catch (error) {
      console.log("Conversation ", conversationId, " could not be loaded: ", error);
    }
  }

  // No conversationId in URL, must navigate
  let targetConversationId = null;
  
  // If no settings are in the URL -> reload earlier conversation
  if (!(sharedSettings || searchParams?.toString())) {
    // Attempt to reuse earlier conversation
    if (lastConversationId) {
      // if lastConversationId exists in redux, try to load from dexie
      try {
        const conversation = await getConversation(lastConversationId);
        if (!conversation) console.log("Last conversation ", lastConversationId, " not found");
        else targetConversationId = lastConversationId;
      } catch (error) {
        // on error try further
      }
    }
    // If not working, try using last modified conversation 
    if (!targetConversationId) {
      const lastConversationMeta = await getLastModifiedConversationMeta();
      if (lastConversationMeta !== undefined && lastConversationMeta?.id) {
        try {
          const conversation = await getConversation(lastConversationMeta.id);
          if (!conversation) console.log("Most recent conversation ", lastConversationMeta.id, " not found");
          else targetConversationId = lastConversationMeta.id;
        } catch (error) {
          // on error try further
        }
      }
    }
  } else {
    console.log("Found search params or settings")
  }

  // If URL in settings or no earlier conversation, create a new conversation
  if (!targetConversationId) {
    try {
      console.log("No target conversation, creating new one")
      const newConversationId = await createConversation(getDefaultConversation(userSettings));
      targetConversationId = newConversationId
    } catch (error) {
      // on error try further
    }
  }

  // If succesfull, navigate to new conversation and retain params
  if (targetConversationId) {
    console.log("Navigating to ", targetConversationId)
    let targetPath = `/chat/${targetConversationId}`;
    if (sharedSettings) targetPath += `?settings=${sharedSettings}`;
    else if (searchParams && searchParams.toString()) {
        // Preserve existing search parameters
        targetPath += `?${searchParams.toString()}`;
    }
    navigate(targetPath);
    return null;
  }

  // If everything fails, go to not found
  navigate("/notfound");
  console.error("Could not load any conversation");
  return null;
}

function decodeSettings(base64Settings) {
  // New format: base64url(utf8(JSON)) with raw (un-URL-encoded) strings.
  try {
    const jsonString = decodeBase64UrlUtf8(base64Settings);
    const settings = JSON.parse(jsonString);
    if (settings && typeof settings === "object") return settings;
  } catch {
    // Fall through to legacy decoder for older shared links.
  }

  // Legacy format: base64(JSON) where string values were encodeURIComponent'd.
  try {
    const jsonString = atob(String(base64Settings).replace(/\s/g, "+"));
    const settings = JSON.parse(jsonString);
    function decodeURIComponentDeep(obj) {
      if (typeof obj === "string") return decodeURIComponent(obj);
      if (Array.isArray(obj)) return obj.map(decodeURIComponentDeep);
      if (obj !== null && typeof obj === "object") {
        return Object.fromEntries(
          Object.entries(obj).map(([k, v]) => [k, decodeURIComponentDeep(v)])
        );
      }
      return obj;
    }
    return decodeURIComponentDeep(settings);
  } catch (err) {
    console.warn("Failed to read settings", err);
    return {};
  }
}

/**
 * Give a course chat the read collection its persona now names.
 *
 * A chat imported before the persona carried `arcana` (or before the read
 * tools existed) has no `arcana_shares`, so the browser agent offers no RAG
 * tools and GWDG Tools → Arcana Tools stays empty. The persona path is on the
 * stored persona, so the current definition can be read once and the binding
 * written as metadata without touching the conversation's lastModified.
 */
async function repairPersonaArcana(conversation: any): Promise<boolean> {
  const persona = conversation?.persona;
  const isCourse =
    Boolean(persona?.courseId) ||
    String(persona?.path || "").trim().startsWith("courses/");
  if (!isCourse) return false;
  if (
    arcanaSharesFromSettings(conversation.settings, {
      includeLegacy: false,
    }).length > 0
  ) {
    return false;
  }
  let path = typeof persona.path === "string" ? persona.path.trim() : "";
  if (!path && persona.courseId) {
    try {
      path = coursePersonaPath(persona.courseId);
    } catch {
      return false;
    }
  }
  if (!path) return false;
  try {
    const { data } = await fetchPersona(path);
    const refs = arcanaShareRefsFromPersona(data?.arcana);
    if (!refs.length) return false;
    const nextSettings = {
      ...conversation.settings,
      arcana_shares: refs.map((ref) => ({
        collection: ref.collection,
        name: ref.name,
        ...(ref.description ? { description: ref.description } : {}),
      })),
      ...(!isBrandLocked("tools")
        ? {
            tools: {
              ...(conversation.settings?.tools || {}),
              arcana_tools: true,
            },
          }
        : {}),
    };
    conversation.settings = nextSettings;
    await updateConversationMeta(conversation.id, { settings: nextSettings });
    return true;
  } catch {
    // A persona that cannot be read now is not a reason to break the chat.
    return false;
  }
}

export function useSyncConversation({
  localState,
  setLocalState,
  conversationId,
}: {
  localState: any;
  setLocalState: (state: any) => void;
  conversationId: string;
  sharedSettings: string | null,
  importURL: string | null,
}) {
  const navigate = useNavigate();
  const lastConversationId = useSelector(selectLastConversation);
  const [searchParams, setSearchParams] = useSearchParams();
  const sharedSettings = searchParams.get("settings");
  const importURL = searchParams.get("import");
  const importConversation = useImportConversation();
  const migrationData = useSelector(state => state.migration_data);

  const { openModal } = useModal();

  // State if tab is active or not
  const [isActive, setIsActive] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const userSettings = useSelector(selectUserSettings);

  const timeoutIds = useRef({});
  const lastModified = useRef({});
  const delay = 600;
  const latestStateRef = useRef<Record<string, any>>({});
  const saveInFlight = useRef(false);
  const needsRetry = useRef(false);
  const performSaveRef = useRef<(() => Promise<void>) | null>(null);
  // The message list this hook last hydrated or saved. A save that returns -1
  // while the messages are still exactly these has only metadata to write, so
  // it can be merged instead of overwriting or losing it.
  const savedBaselineRef = useRef<Record<string, any[]>>({});
  const importDisclaimerDecisions = useRef(new Map<string, any>());

  // Effect 1: Try to load conversation on mount
  useEffect(() => {
    setInitialized(false);
    // Open modal for backup
    if (migrationData && Object.entries(migrationData).length > 0) {
      openModal("migrate");
    }
    (async () => {
      if (sharedSettings) {
        const decodedForDisclaimer = decodeSettings(sharedSettings);
        const hasWebSearch = hasImportedWebSearchEnabled(decodedForDisclaimer);
        const hasMcpServers = hasImportedMcpServers(decodedForDisclaimer);
        const needsDisclaimer = hasWebSearch || hasMcpServers;

        if (needsDisclaimer && !importDisclaimerDecisions.current.has(sharedSettings)) {
          const decision = await new Promise((resolve) => {
            openModal("importSettingsDisclaimer", {
              hasWebSearch,
              hasMcpServers,
              onResolve: resolve,
            });
          });
          importDisclaimerDecisions.current.set(sharedSettings, decision);
        }

        const decision = importDisclaimerDecisions.current.get(sharedSettings);
        if (decision?.action === "cancel") {
          setSearchParams();
          const conversation = await loadConversation(
            navigate,
            conversationId,
            lastConversationId,
            userSettings,
            null,
            null,
            importConversation,
            null
          );
          if (conversation) setLocalState(conversation);
          return;
        }
      }

      const conversation = await loadConversation(navigate, conversationId, lastConversationId, userSettings, sharedSettings, importURL, importConversation, searchParams);
      if (!conversation) return; // will navigate to a valid conversation soon
      await repairPersonaArcana(conversation);
      lastModified.current[conversationId] = conversation?.lastModified || 0;
      if (sharedSettings) {
        // Decode and set settings from base64 string in URL
        const decodedSettings = decodeSettings(sharedSettings);

        const hasWebSearch = hasImportedWebSearchEnabled(decodedSettings);
        const hasMcpServers = hasImportedMcpServers(decodedSettings);

        if ((hasWebSearch || hasMcpServers) && !importDisclaimerDecisions.current.has(sharedSettings)) {
          const decision = await new Promise((resolve) => {
            openModal("importSettingsDisclaimer", {
              hasWebSearch,
              hasMcpServers,
              onResolve: resolve,
            });
          });
          importDisclaimerDecisions.current.set(sharedSettings, decision);
        }

        const decision = importDisclaimerDecisions.current.get(sharedSettings);
        if (decision?.action === "cancel") {
          setSearchParams();
          setLocalState(conversation);
          return;
        }

        const shouldImportWebSearch =
          !hasWebSearch
            ? true
            : decision?.action === "allow"
            ? decision.allowWebSearch !== false
            : decision?.action === "disallow"
            ? false
            : true;

        const shouldImportMcpServers =
          !hasMcpServers
            ? true
            : decision?.action === "allow"
            ? decision.allowMcpServers !== false
            : decision?.action === "disallow"
            ? false
            : true;

        const system_prompt =
          decodedSettings?.system_prompt ||
          decodedSettings?.systemPrompt ||
          conversation?.messages?.[0]?.content?.[0]?.text ||
          "";

        const importedToolsRaw = isPlainObject(decodedSettings?.tools) ? decodedSettings.tools : {};
        const importedTools: any = { ...importedToolsRaw };

        if (!shouldImportWebSearch) {
          delete importedTools.web_search;
          delete importedTools.fetch_url;
        }

        if (!shouldImportMcpServers) {
          delete importedTools.mcp;
        }

        const nextTools: any = {
          ...(conversation.settings?.tools || {}),
          ...importedTools,
        };

        if (decodedSettings?.enable_web_search === true && shouldImportWebSearch) {
          nextTools.web_search = true;
          nextTools.fetch_url = true;
        }

        const nextSettings: any = { ...conversation.settings };

        if (decodedSettings?.model != null) {
          nextSettings.model =
            typeof decodedSettings.model === "string"
              ? { id: decodedSettings.model }
              : decodedSettings.model;
        }

        const temperature = coerceFiniteNumber(decodedSettings?.temperature);
        if (temperature !== undefined) nextSettings.temperature = temperature;

        const topP = coerceFiniteNumber(decodedSettings?.top_p);
        if (topP !== undefined) nextSettings.top_p = topP;

        const enableTools = coerceBoolean(decodedSettings?.enable_tools);
        if (enableTools !== undefined) nextSettings.enable_tools = enableTools;

        const reasoningEffort = decodedSettings?.reasoning_effort;
        if (reasoningEffort !== undefined) nextSettings.reasoning_effort = reasoningEffort;

        if (decodedSettings?.arcana && typeof decodedSettings.arcana === "object") {
          const arcanaId = decodedSettings.arcana?.id;
          if (typeof arcanaId === "string") {
            nextSettings.arcana = { ...(nextSettings.arcana || {}), id: arcanaId };
          }
        }

        if (hasMcpServers && shouldImportMcpServers) {
          const mcpServers = decodedSettings?.mcp_servers;
          if (typeof mcpServers === "string" || Array.isArray(mcpServers)) {
            nextSettings.mcp_servers = mcpServers;
          }
        }

        nextSettings.tools = nextTools;

        const updatedConversation = {
          ...conversation,
          messages: [
            {"role": "system", "content": [{"type": "text", "text": system_prompt}]},
            ...conversation.messages.slice(1),
          ],
          settings: nextSettings
        }
        setSearchParams();
        setLocalState( updatedConversation );
        // Persist imported settings immediately so they are retained when switching chats.
        try {
          const baseLastModified = conversation?.lastModified ?? 0;
          const newLastModified = await updateConversation(conversation.id, {
            title: updatedConversation.title,
            settings: updatedConversation.settings,
            messages: updatedConversation.messages,
            lastModified: baseLastModified,
          });
          if (newLastModified !== -1) {
            lastModified.current[conversation.id] = newLastModified;
          }
        } catch (error) {
          console.error("Failed to persist imported settings:", error);
        }
        return;
      }
      if (searchParams?.size > 0) {
        // Set settings from query params in URL
        // The manager's chat link appends its collection to Arcana Tools
        // (`?arcana-tools=<owner>/<name>`), the read-only tools this app runs
        // itself. `?arcana=` (the older link, which also fed the deprecated
        // single Arcana id) and `?arcana_share=` are still read, so an older
        // link keeps wiring the chat.
        const arcanaTools = parseArcanaShareRef(
          searchParams.get(ARCANA_LINK_PARAM),
        );
        const arcanaParam = searchParams.get(ARCANA_LEGACY_LINK_PARAM);
        const modelParam = searchParams.get("model");
        const enableToolsParam = searchParams.get("enable_tools");
        const arcanaShare =
          parseArcanaShareRef(arcanaParam) ??
          parseArcanaShareRef(searchParams.get(ARCANA_SHARE_PARAM));

        const extraSettings: any = {};
        if (arcanaTools) {
          // The list is what the user edits under GWDG Tools → Arcana Tools.
          // The link adds to whatever the chat already carries instead of
          // replacing it, and writes the stored shape (`collection` + `name`).
          const list = arcanaSharesFromSettings(conversation.settings);
          if (!list.some((ref) => ref.collection === arcanaTools.collection)) {
            list.push(arcanaTools);
          }
          extraSettings.arcana_shares = list.map((ref) => ({
            collection: ref.collection,
            name: ref.name,
            ...(ref.description ? { description: ref.description } : {}),
          }));
          // The link names the app's own Arcana Tools, so GWDG Tools shows that
          // tool switched on; otherwise the row stays off while the chat already
          // reads the collection, and only the legacy gateway switch (on by
          // default, but inert without an Arcana id) looks enabled. A chat that
          // already carries an Arcana id keeps that path switched on as it is.
          if (!isBrandLocked("tools")) {
            extraSettings.tools = {
              ...(conversation.settings?.tools || {}),
              arcana_tools: true,
              ...(conversation.settings?.arcana?.id ? {} : { arcana: false }),
            };
          }
        } else if (arcanaShare) {
          // The legacy Arcana tool's field takes the readable Arcana ID, which
          // names the same collection as the storage name the tools take.
          extraSettings.arcana = { id: arcanaRefId(arcanaShare) };
        } else if (arcanaParam) {
          // Any other value is still the Arcana ID field, as it always was.
          extraSettings.arcana = { id: arcanaParam };
        }
        if (modelParam) { extraSettings.model = { id: modelParam }; };
        const enableTools = coerceBoolean(enableToolsParam);
        if (enableTools !== undefined) extraSettings.enable_tools = enableTools;
        if (arcanaTools) {
          // The agent tools need tools enabled. The link is not a grant: the
          // owner still has to share the collection with the recipient.
          if (!isBrandLocked("tools")) extraSettings.enable_tools = true;
        }
        if (arcanaShare) {
          // The older link wires this chat to one collection through the
          // single binding, which the tools still merge into their list.
          if (!isBrandLocked("tools")) extraSettings.enable_tools = true;
          extraSettings.arcana_share = arcanaShare;
        }
        const collectionRef = arcanaTools ?? arcanaShare;
        const renameToCollection =
          collectionRef &&
          !conversation.hasFirstPrompt &&
          (!conversation.title || conversation.title === "Untitled Chat");
        const updatedConversation = {
          ...conversation,
          ...(renameToCollection ? { title: collectionRef.name } : {}),
          settings: {...conversation.settings, ...extraSettings}
        }
        setSearchParams();
        setLocalState( updatedConversation );
        // A share link is opened once; persist it so a reload keeps the chat
        // wired to the collection even before its first message.
        if (collectionRef) {
          try {
            const newLastModified = await updateConversation(conversation.id, {
              title: updatedConversation.title,
              settings: updatedConversation.settings,
              messages: updatedConversation.messages,
              lastModified: conversation?.lastModified ?? 0,
            });
            if (newLastModified !== -1) {
              lastModified.current[conversation.id] = newLastModified;
            }
          } catch (error) {
            console.error("Failed to persist the Arcana share:", error);
          }
        }
        return;
      }
      // Sanity check: keep every stored message and only fill in the system
      // message / trailing prompt placeholder that the UI expects.
      if (!(conversation?.messages?.length >= 2)) {
        console.log("Completing conversation...");
        const defaults = getDefaultConversation();
        const messages = Array.isArray(conversation?.messages)
          ? [...conversation.messages]
          : [];
        if (!messages.some((message) => message?.role === "system")) {
          messages.unshift(defaults.messages[0]);
        }
        if (!messages.some((message) => message?.role !== "system")) {
          messages.push(defaults.messages[1]);
        }
        setLocalState({ ...conversation, messages });
        return;
      }
      setLocalState(conversation);
    })();
  }, [conversationId]);

  // Effect 2: Debounced auto-save into IndexedDB
  useEffect(() => {
    if (localState?.id) {
      latestStateRef.current[localState.id] = localState;
    }
    if(!initialized) {
      if (localState?.id === conversationId) {
        // Every later save compares against this snapshot: until a message is
        // added or changed, the only thing a save can carry is metadata.
        savedBaselineRef.current[localState.id] = localState.messages;
        setInitialized(true); // Initialized for next change
      }
      return;
    }
    const currentConversation = localState?.id;
    // Check if want to write immediately
    const flushChanges = localState?.flush || false;
    if (!isActive) return; // Only auto-save when tab active
    if (!currentConversation) return;
    setUnsavedChanges(true);
    // Clear any scheduled save for this conversation only
    if (timeoutIds.current[currentConversation]) {
      clearTimeout(timeoutIds.current[currentConversation]);
    }
    const performSave = async () => {
      if (saveInFlight.current) {
        needsRetry.current = true;
        delete timeoutIds.current[currentConversation];
        return;
      }

      saveInFlight.current = true;
      needsRetry.current = false;

      const stateForConversation = latestStateRef.current[currentConversation];
      if (!stateForConversation) {
        console.warn("No snapshot found for conversation", currentConversation);
        saveInFlight.current = false;
        delete timeoutIds.current[currentConversation];
        return;
      }
      const snapshot = { ...stateForConversation };
      // The topic belongs to the sidebar's move actions (assignConversationToFolder),
      // which bump lastModified on their own. A content save must not repeat the
      // folderId it loaded: after a move that would put the chat back.
      delete snapshot.folderId;
      // Streaming updates mark their save as conflict-tolerant: the assistant
      // message is still arriving, so a stale `lastModified` (another tab, a
      // force-save, a sync pull) is expected and the next chunk saves again.
      // Nothing removes the flag from React state afterwards, so it must stop
      // counting once the message is no longer loading; otherwise it hides a
      // later tool/settings conflict and that change is dropped with no dialog
      // and no error, reappearing as the stored value after a reload.
      const streaming = Array.isArray(snapshot.messages)
        && snapshot.messages.some((message: any) => message?.loading);
      const ignoreConflict = Boolean(snapshot?.ignoreConflict) && streaming;
      delete snapshot.ignoreConflict;
      if (snapshot?.flush) {
        delete snapshot.flush;
      }

      try {
        let lastModifiedForSave = lastModified.current[currentConversation];
        if (lastModifiedForSave == null) {
          const meta = await getConversationMeta(currentConversation);
          lastModifiedForSave = meta?.lastModified ?? 0;
          lastModified.current[currentConversation] = lastModifiedForSave;
        }

        const newLastModified = await updateConversation(
          currentConversation,
          { ...snapshot, lastModified: lastModifiedForSave }
        );

        const pendingSaveRequested = needsRetry.current;

        saveInFlight.current = false;
        delete timeoutIds.current[currentConversation];

        if (newLastModified === -1) { // Conflict or missing conversation
          needsRetry.current = false;
          // The messages are exactly the ones this hook last hydrated or saved,
          // so the save carries only the chat's settings (a tool switch, a model,
          // a temperature). Another tab's or a sync pull's write bumped
          // `lastModified`; dropping the change silently is what made a toggle
          // look forgotten after a reload, and a full conflict dialog is not
          // needed either. Write just the metadata, which does not touch the
          // other write's messages or `lastModified`, then adopt that token so
          // the next save compares against it.
          const messagesUnchanged =
            savedBaselineRef.current[currentConversation] === snapshot.messages;
          if (messagesUnchanged) {
            try {
              // A missing row (deleted chat) is not a settings conflict: leave
              // it to the conflict dialog instead of writing nothing.
              const meta = await getConversationMeta(currentConversation);
              if (meta) {
                await updateConversationMeta(currentConversation, {
                  ...(snapshot.title !== undefined ? { title: snapshot.title } : {}),
                  ...(snapshot.settings !== undefined ? { settings: snapshot.settings } : {}),
                });
                lastModified.current[currentConversation] = meta.lastModified;
                if (pendingSaveRequested) {
                  needsRetry.current = false;
                  setTimeout(performSave, 0);
                } else {
                  console.log("Conversation settings auto-saved");
                  setUnsavedChanges(false);
                }
                return;
              }
            } catch (error) {
              console.error("Failed to merge conversation settings", error);
              setUnsavedChanges(true);
            }
          }
          if (!ignoreConflict) {
            console.log("Conflict for conversation ", currentConversation);
            openModal("conversationConflict", { localState: snapshot, setLocalState, setUnsavedChanges });
          }
          return;
        }

        // Save successful
        lastModified.current[currentConversation] = newLastModified;
        savedBaselineRef.current[currentConversation] = snapshot.messages;

        if (pendingSaveRequested) {
          needsRetry.current = false;
          setTimeout(performSave, 0);
        } else {
          console.log("Conversation auto-saved");
          setUnsavedChanges(false);
        }
      } catch (error) {
        console.error("Failed to autosave conversation", error);
        saveInFlight.current = false;
        delete timeoutIds.current[currentConversation];
        setUnsavedChanges(true);
      }
    };
    performSaveRef.current = performSave;

    // Schedule a save after `delay` ms
    timeoutIds.current[currentConversation] = setTimeout(
      performSave,
      flushChanges ? 0 : delay
    );
  }, [localState, delay]);

  // Effect 3: Listen for tab visibility changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsActive(!document.hidden);
      if (document.hidden) return;
    };
    // Initial state
    setIsActive(!document.hidden);
    // Listen for visibility changes
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // Flush the debounced autosave when the page is hidden or closed.
  useEffect(() => {
    const flush = () => {
      const save = performSaveRef.current;
      if (save) void save();
    };
    const handleVisibility = () => {
      if (document.hidden) flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Effect 4: Update conversation when tab is activated
  useEffect(() => {
    if (!isActive) return;
    // Tab is now active, check for updates to conversation
    (async () => {
      if (!initialized) return;
      if (unsavedChanges) return; // Wait for user decision
      // Check if any changes were made while inactive
      const currentConversation = localState?.id;
      const meta = await getConversationMeta(currentConversation);
      if (!meta) return;
      const lastModifiedDB = meta.lastModified;
      if (lastModified.current[currentConversation] === lastModifiedDB) return; // No changes
      // Changes detected, load from DB
      setInitialized(false);
      const conversation = await loadConversation(navigate, conversationId, lastConversationId, userSettings);
      if (!conversation) return;
      lastModified.current[currentConversation] = conversation?.lastModified || 0;
      setLocalState(conversation);
      console.log("Loaded updated conversation from browser");
    })();
  }, [isActive]);

  // Effect 5: adopt a topic move made elsewhere (sidebar drag and drop, "Move to
  // topic", the organizer, a Meta-chat proposal). The move bumps lastModified, so
  // without adopting it the next autosave here looks stale and reports a conflict.
  useEffect(() => {
    const handleMoved = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (!detail?.conversationId) return;
      const movedId = detail.conversationId;
      const movedLastModified = detail.lastModified ?? Date.now();
      lastModified.current[movedId] = movedLastModified;
      setLocalState((prev: any) =>
        prev && prev.id === movedId
          ? {
              ...prev,
              folderId: detail.folderId ?? null,
              lastModified: movedLastModified,
            }
          : prev,
      );
    };
    window.addEventListener(CONVERSATION_MOVED_EVENT, handleMoved);
    return () => window.removeEventListener(CONVERSATION_MOVED_EVENT, handleMoved);
  }, [setLocalState]);
}
