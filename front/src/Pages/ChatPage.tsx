import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { getDefaultConversation } from "../utils/conversationUtils";

import { useSyncConversation } from "../hooks/useSyncConversation";
import { useSendMessage } from "../hooks/useSendMessage";
import { usePendingPrompt } from "../hooks/usePendingPrompt";
import { useConversationSummaries } from "../hooks/useConversationSummaries";
import { useFeedbackConversationSync } from "../hooks/useFeedbackConversationSync";
import { useAgents } from "../agents/agentStore";
import { useUpdateModelsData } from "../hooks/useUpdateModelsData";
import { useUpdateUserData } from "../hooks/useUpdateUserData";
import { useExperience } from "../hooks/useExperience";
import { useSettingsDeepLink } from "../hooks/useSettingsDeepLink";
import { useSyncEngine } from "../hooks/useSyncEngine";

import AppFrame from "../components/Layout/AppFrame";
import Conversation from "../components/Conversation/Conversation";
import ChatAgentSidebar from "../components/Workspace/ChatAgentSidebar";
import AgentFilePreviewPanel from "../components/Agent/AgentFilePreviewPanel";
import ChatFilePreviewPanel from "../components/Conversation/ChatFilePreviewPanel";
import PersonaChatBanner from "../components/Conversation/PersonaChatBanner";
import InstructionsIndicator from "../components/Prompt/InstructionsIndicator";
import { useEffect, useState } from "react";
import {
  activeMcpServers,
  prefetchMcpServers,
  resolveMcpServers,
} from "../agent/mcp";
import { resetMcpConfirmationSession } from "../agent/mcpConfirmation";
import { isAgentEnabled } from "../apis/agentEndpoints";
import { setLastConversation } from "../Redux/reducers/lastConversationSlice";
import { selectGlobalMcpServers, selectMcpToolPolicy } from "../Redux/reducers/userSettingsReducer";
import { recordLoadedSkill } from "../utils/skills";

import { useNavigate } from "react-router";
import { isFeatureEnabled } from "../config/deployment";

export default function ChatPage() {
  const { t } = useTranslation();
  const params = useParams();
 
  const { conversationId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [localState, setLocalState] = useState(() => getDefaultConversation());
  const [filePreview, setFilePreview] = useState<{
    agentId: string;
    path: string;
  } | null>(null);
  const agents = useAgents();

  const modelsData = useUpdateModelsData();
  const userData = useUpdateUserData();
  const experience = useExperience(userData);
  const sendMessage = useSendMessage();
  const globalMcpServers = useSelector(selectGlobalMcpServers);
  const mcpToolPolicy = useSelector(selectMcpToolPolicy);

  useEffect(() => {
    const onSkillLoaded = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      const skill = detail?.skill;
      if (!skill || detail?.conversationId !== localState?.id) return;
      setLocalState((previous) =>
        previous?.id === detail.conversationId
          ? {
              ...previous,
              settings: recordLoadedSkill(previous.settings, skill),
              flush: true,
            }
          : previous,
      );
    };
    window.addEventListener("chatai:skill-loaded", onSkillLoaded);
    return () => window.removeEventListener("chatai:skill-loaded", onSkillLoaded);
  }, [localState?.id]);

  useSettingsDeepLink({ localState, userData, modelsData });
  // Restores the stored sync status and keeps the five-minute timer alive. The
  // timer does nothing until the vault is unlocked in this tab.
  useSyncEngine();

  // Sync localState conversation with IndexedDB
  useSyncConversation({
    localState,
    setLocalState,
    conversationId,
  });

  // Connect to the conversation's MCP servers before the first message, so a turn does not
  // wait for it. Debounced, as the list changes with every keystroke while a URL is typed.
  const mcpServers = JSON.stringify(
    isAgentEnabled() && mcpToolPolicy !== "never"
      ? activeMcpServers({
          ...localState?.settings,
          mcp_servers: resolveMcpServers(
            localState?.settings,
            globalMcpServers,
          ),
        })
      : [],
  );
  // The agent loop is a large lazy chunk; fetch it while idle so the first
  // message does not wait for it.
  useEffect(() => {
    if (!isAgentEnabled()) return;
    const load = () => void import("../agent/runAgent").catch(() => {});
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(load, 2000);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => prefetchMcpServers(JSON.parse(mcpServers)), 500);
    return () => clearTimeout(timer);
  }, [mcpServers]);

  // A chat started from the topic master view arrives with its first prompt
  // in router state; send it once the conversation has been hydrated.
  usePendingPrompt({
    conversationId,
    localState,
    setLocalState,
    sendMessage,
  });

  useConversationSummaries({ localState, conversationId });
  // Sends the conversation for analysis after a finished turn, when the
  // deployment's feedback module is on.
  useFeedbackConversationSync(localState);

  useEffect(() => {
    const onPreview = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      const agent = agents.find((item) => item.id === detail?.agentId);
      if (!agent || !detail?.path) return;
      event.preventDefault();
      setFilePreview({ agentId: agent.id, path: detail.path });
    };
    window.addEventListener("chatai:preview-agent-file", onPreview);
    return () =>
      window.removeEventListener("chatai:preview-agent-file", onPreview);
  }, [agents]);

  // Save last conversation when current conversation changes
  useEffect(() => {
    if (conversationId) {
      dispatch(setLastConversation(conversationId));
    }
  }, [conversationId]);

  // "Always allow" MCP grants last for one conversation only
  useEffect(() => {
    resetMcpConfirmationSession();
  }, [conversationId]);

  // The chat file rail is an Intermediate surface: Beginner has no file
  // editor, and an Advanced user may hide it with the interface switch.
  const rightPanelAvailable =
    isFeatureEnabled("workspaces") &&
    experience.seesFiles &&
    experience.ui.files &&
    !filePreview;

  return (
    <AppFrame
      localState={localState}
      setLocalState={setLocalState}
      userData={userData}
      modelsData={modelsData}
      rightPanel={
        rightPanelAvailable ? (
          <ChatAgentSidebar conversationId={localState?.id} />
        ) : null
      }
      overlay={
        <>
          {filePreview && (
            <AgentFilePreviewPanel
              agent={agents.find((item) => item.id === filePreview.agentId)}
              path={filePreview.path}
              onClose={() => setFilePreview(null)}
            />
          )}
          <ChatFilePreviewPanel />
        </>
      }
    >
      <h1 className="sr-only">
        {localState?.title || t("conversation.untitled")}
      </h1>
      {localState?.persona && (
        <PersonaChatBanner
          persona={localState.persona}
          localState={localState}
          setLocalState={setLocalState}
          sendMessage={sendMessage}
        />
      )}
      {localState?.id && (
        <div className="mx-auto flex w-full justify-end px-2 md:max-w-[85vw] xl:max-w-[1300px]">
          <InstructionsIndicator conversationId={localState.id} />
        </div>
      )}
      <div className="min-h-0 flex-1">
        <Conversation
          localState={localState}
          setLocalState={setLocalState}
          userData={userData}
          modelsData={modelsData}
        />
      </div>
    </AppFrame>
  );
}
