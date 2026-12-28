import { useContext } from "react";
import { useSelector, useDispatch } from "react-redux";  
import sendMessage from "../utils/sendMessage";
import { useModal } from "../modals/ModalContext";
import { useToast } from "./useToast";
import { MetaChatSendContext } from "../context/MetaChatContext";
import { ArcanaChatSendContext } from "../context/ArcanaChatContext";
import {
  selectAllMemories,
  selectDefaultMemoryGroup,
  selectGlobalMcpServers,
  selectMemoryGroups,
  selectMemoryMode,
  selectSetTitleOnce,
  selectSuggestUserPrompts,
  selectTimeout,
  selectMcpToolPolicy,
} from "../Redux/reducers/userSettingsReducer";
import { isFeatureEnabled } from "../config/deployment";
import { resolveMemoryGroup } from "../utils/memoryGroups";
import {
  getConversationWorkspaceIds,
  getWorkspace,
  listEnabledTeamParticipants,
  listWorkspacesByIds,
} from "../db/workspaceDb";
import { getFolder } from "../db";
import { useExperience } from "./useExperience";
import { experienceDefaults } from "../config/experience";
import { extractMessageText } from "../utils/conversationSummary";
import { parseTeamMention } from "../team/prompt";
import {
  getPromptTrace,
  subscribePromptTrace,
  withPromptTrace,
} from "../utils/promptTrace";
import { TEAM_DIRECT_EVENT } from "./useTeamRound";

/**
 * The member named with @ in this prompt, when the chat has an active team. A
 * direct mention bypasses the chat model: the prompt is that member's input.
 */
async function mentionedTeamMember(localState) {
  const conversationId = localState?.id;
  if (!conversationId || !isFeatureEnabled("workspaces")) return null;
  const lastUser = [...(localState.messages || [])]
    .reverse()
    .find((message) => message?.role === "user");
  const text = lastUser ? extractMessageText(lastUser) : "";
  if (!text || !text.includes("@")) return null;

  const ids = await getConversationWorkspaceIds(conversationId).catch(() => []);
  if (!ids.length) return null;
  const activeIds = [];
  for (const id of ids) {
    const row = await getWorkspace(id).catch(() => undefined);
    if (row?.teamEnabled !== false) activeIds.push(id);
  }
  if (!activeIds.length) return null;
  const members = await listEnabledTeamParticipants(activeIds).catch(() => []);
  return parseTeamMention(text, members);
}

export function useSendMessage() {
  const dispatch = useDispatch();
  const { openModal } = useModal();
  const { notifyError, notifySuccess } = useToast();
  const timeout = useSelector(selectTimeout);
  const memories = useSelector(selectAllMemories);
  const globalMcpServers = useSelector(selectGlobalMcpServers);
  const memoryGroups = useSelector(selectMemoryGroups);
  const defaultMemoryGroup = useSelector(selectDefaultMemoryGroup);
  const memoryMode = useSelector(selectMemoryMode);
  const suggestUserPrompts = useSelector(selectSuggestUserPrompts);
  const setTitleOnce = useSelector(selectSetTitleOnce);
  const mcpToolPolicy = useSelector(selectMcpToolPolicy);
  const experience = useExperience();
  const metaSendMessage = useContext(MetaChatSendContext);
  const arcanaSendMessage = useContext(ArcanaChatSendContext);

  if (metaSendMessage) return metaSendMessage;
  if (arcanaSendMessage) return arcanaSendMessage;

  // Make this async
  return async ({localState, setLocalState, formSubmission, speechMode = false}) => {
    // A user turn pre-empts a running AI-team round; the round belongs to the
    // previous answer and must not talk over the new question.
    window.dispatchEvent(new Event("chatai:message-sending"));
    const override = localState?.settings?.memory_mode_override;
    const effectiveMemoryMode =
      override === undefined || override === null || override === "default"
        ? memoryMode
        : [0, 1, 2].includes(Number(override))
          ? Number(override)
          : memoryMode;

    // A deployment or brand without the memories feature gets neither recall nor
    // learning, even if a stored profile still carries a memory mode.
    const memoriesEnabled = isFeatureEnabled("memories");
    let attachedWorkspaces = [];
    let folder = null;
    try {
      if (localState?.id) {
        const workspaceIds = await getConversationWorkspaceIds(localState.id);
        attachedWorkspaces = await listWorkspacesByIds(workspaceIds);
      }
      if (localState?.folderId) {
        folder = (await getFolder(localState.folderId)) ?? null;
      }
    } catch {
      attachedWorkspaces = [];
      folder = null;
    }
    // Beginner always uses the standard memory group: the group chooser is
    // hidden in the profile and the chat settings.
    const effectiveMemoryGroup =
      experienceDefaults(experience.level).memoryGroup === "default"
        ? "default"
        : resolveMemoryGroup({
            settings: localState?.settings,
            memoryGroups,
            defaultMemoryGroup,
            workspaces: attachedWorkspaces,
            folder,
          }).groupId;
    const groupMemories = memories.filter(
      (memory) => (memory.groupId ?? "default") === effectiveMemoryGroup,
    );

    const traceBefore = getPromptTrace()?.at ?? 0;
    // Attach the trace as soon as the send path records it (before the request
    // streams), so the user's message shows its document button immediately.
    let attachedTrace = null;
    const attachTrace = (candidate) => {
      if (
        !candidate ||
        candidate === attachedTrace ||
        candidate.conversationId !== localState?.id ||
        candidate.at <= traceBefore
      ) {
        return;
      }
      attachedTrace = candidate;
      setLocalState((prev) => ({
        ...prev,
        messages: withPromptTrace(prev?.messages, candidate),
        flush: true,
      }));
    };
    const unsubscribeTrace = subscribePromptTrace(() =>
      attachTrace(getPromptTrace()),
    );
    try {
      const directMember = await mentionedTeamMember(localState);
      if (directMember) {
        // Keep the user's message, persist it, and let the team answer it: the
        // chat model is not called at all for a direct @mention. The empty user
        // placeholder that a normal send leaves behind is added here, because it is
        // what the composer treats as the draft and where a team answer is spliced in.
        setLocalState((prev) => {
          const messages = [...(prev.messages || [])];
          const last = messages[messages.length - 1];
          const emptyUser =
            last?.role === "user" &&
            !extractMessageText(last).trim() &&
            !last.loading;
          if (!emptyUser) {
            messages.push({
              role: "user",
              content: [{ type: "text", text: "" }],
            });
          }
          return {
            ...prev,
            messages,
            flush: true,
            hasFirstPrompt: true,
          };
        });
        window.dispatchEvent(
          new CustomEvent(TEAM_DIRECT_EVENT, {
            detail: { slug: directMember.slug },
          }),
        );
        return;
      }
      await sendMessage({
        localState,
        setLocalState,
        memories: memoriesEnabled ? groupMemories : [],
        globalMcpServers,
        mcpToolPolicy,
        dispatch,
        openModal,
        notifyError,
        notifySuccess,
        timeout,
        memoryMode: memoriesEnabled ? effectiveMemoryMode : 0,
        memoryGroupId: memoriesEnabled ? effectiveMemoryGroup : "default",
        suggestUserPrompts,
        formSubmission,
        setTitleOnce,
        speechMode,
        experienceLevel: experience.level,
      });
    } finally {
      unsubscribeTrace();
      // Catch a trace recorded before the subscription was active, without
      // re-attaching one that the listener already wrote.
      attachTrace(getPromptTrace());
      window.dispatchEvent(new Event("chatai:message-complete"));
    }
  };
}
