import { useContext, useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import AbortButton from "./AbortButton";
import SendButton from "./SendButton";
import MicButton from "./MicButton";
import AttachmentsContainer from "./AttachmentsContainer";
import SettingsButton from "../Header/SettingsButton";
import WarningExternalModel from "../Header/WarningExternalModel";
import ModelButton from "./ModelButton";
import ToolsButton from "./ToolsButton";
import AttachButton from "./AttachButton";
import WorkspaceAttachButton from "./WorkspaceAttachButton";
import { isFeatureEnabled } from "../../config/deployment";
import AttachMediaButton from "./AttachMediaButton";
import PromptTextArea from "./PromptTextArea";
import ModelNoToolsWarning from "./ModelNoToolsWarning";
import SpeechModeButton from "./SpeechModeButton";
import SpeechModePanel from "./SpeechModePanel";

import { useSendMessage } from "../../hooks/useSendMessage";
import { useSpeechSession } from "../../hooks/useSpeechSession";
import { loadFileMeta } from "../../db";
import {
  useChatWorkspaces,
  useTeamParticipantsFor,
  useWorkspaceList,
} from "../../db/workspaceDb";
import { getFileType } from "../../utils/attachments";
import { modelSupportsFileType } from "../../utils/modelCapabilities";
import { getSpeechModule } from "../../utils/speechAudio";
import { useModal } from "../../modals/ModalContext";
import { useDebounce } from "../../hooks/useDebounce";
import { useToast } from "../../hooks/useToast";
import { usePanelLayout } from "../../hooks/usePanelLayout";
import { useExperience } from "../../hooks/useExperience";
import { isDataClassificationBlocked } from "../../utils/dataSafety";
import UndoButton from "../Conversation/UndoButton";
import { MetaChatSendContext } from "../../context/MetaChatContext";
import { ArcanaChatSendContext } from "../../context/ArcanaChatContext";
import {
  buildPromptDraft,
  PROMPT_INSERT_EVENT,
} from "../../utils/promptSend";

export default function Prompt({
  localState,
  setLocalState,
  userData,
  modelsData,
  placeholder,
  sendMessage: sendMessageOverride,
}) {
  const { t } = useTranslation();
  const metaChatSend = useContext(MetaChatSendContext);
  const arcanaChatSend = useContext(ArcanaChatSendContext);
  const ephemeralChat = Boolean(metaChatSend || arcanaChatSend);
  const defaultSendMessage = useSendMessage();
  const sendMessage = sendMessageOverride ?? defaultSendMessage;
  const { openModal } = useModal();
  const { notifyError } = useToast();
  // The compact top bar carries the model selector and the data-safety
  // indicator, including on a wide landscape phone. Do not render a second
  // pair in the prompt there.
  const { isCompact, isShort } = usePanelLayout();
  const experience = useExperience(userData);
  // The @mention autocomplete only offers members of an active team in a
  // workspace this chat is attached to.
  const chatWorkspaces = useChatWorkspaces(localState?.id);
  const teamWorkspaceIds = [
    ...new Set(chatWorkspaces.map((link) => link?.workspaceId).filter(Boolean)),
  ];
  const teamParticipants = useTeamParticipantsFor(teamWorkspaceIds);
  const workspaceRows = useWorkspaceList() ?? [];
  const pausedTeams = new Set(
    workspaceRows
      .filter((row) => row.teamEnabled === false)
      .map((row) => row.id),
  );
  const teamMembers = teamParticipants.filter(
    (member) =>
      member.enabled !== false &&
      teamWorkspaceIds.includes(member.workspaceId) &&
      !pausedTeams.has(member.workspaceId),
  );
  const canChooseModel = experience.ui.model_selector;
  const modelName =
    localState?.settings?.model?.name || localState?.settings?.model?.id || "";
  const speechModeAvailable = Boolean(getSpeechModule()) && !sendMessageOverride;
  const speechSession = useSpeechSession({
    localState,
    setLocalState,
    sendMessage,
    enabled: speechModeAvailable,
  });
  const [shouldSend, setShouldSend] = useState(false);
  const [ignoreChanges, setIgnoreChanges] = useState(false);
  const [speechModeOpen, setSpeechModeOpen] = useState(false);
  const lastMessage = localState.messages[localState.messages.length - 1];
  if (lastMessage?.content == undefined){
    // return to a valid conversation
    localState.messages = [{"content" : [{"text" : ""}]}];
  }
  const [prompt, setPrompt] = useState(lastMessage?.content[0]?.text || "");
  const draftText = lastMessage?.content?.[0]?.text || "";
  const conversationId = localState?.id;
  // The last message is the draft. Assistant streaming replaces the messages
  // array on every chunk while the draft text is unchanged, so remember the
  // last draft we synced and only pull a new value from localState when the
  // conversation or the draft text itself changed.
  const syncedDraftRef = useRef({ conversationId, draftText });

  const attachments = lastMessage.content.slice(1);
  
  // Update partial local state while preserving other values
  const savePrompt = (nextPrompt = prompt, { clearChoices = false } = {}) => {
    setIgnoreChanges(true);
    setLocalState((prev) => {
      const messages = [...prev.messages]; // shallow copy
      messages[messages.length - 1] = {
        role: "user",
        content: [ { // Replace first content item
            type: "text",
            text: nextPrompt
          }, // Keep other content items
          ...prev.messages[messages.length - 1].content.slice(1)
        ]
      };
      return {
        ...prev,
        messages,
        ...(clearChoices ? { choices: [] } : {}),
      };
    });
  };

  // Effect, watch for changes to prompt in localState
  useEffect(() => {
    const synced = syncedDraftRef.current;
    const sameConversation = synced.conversationId === conversationId;
    const draftChanged = synced.draftText !== draftText;
    syncedDraftRef.current = { conversationId, draftText };
    if (shouldSend) {
      sendMessage({localState, setLocalState});
      setShouldSend(false);
      setIgnoreChanges(false);
      setPrompt("");
    } else if (ignoreChanges) {
      setIgnoreChanges(false); // Ignored once
    } else if (!sameConversation || draftChanged) {
      setPrompt(draftText);
    }
  }, [localState.messages]);

  // Handle changes to the prompt
  const debouncedSave = useDebounce(savePrompt, 300);
  const handleChange = (e) => {
    setPrompt(e.target.value);
    debouncedSave();
  };

  // A clickable suggestion (team follow-up, hint) fills the prompt without sending.
  useEffect(() => {
    const insert = (event) => {
      const text = String(event?.detail?.text ?? "").trim();
      if (!text) return;
      const next = buildPromptDraft(localState, text);
      if (!next) return;
      const nextText =
        next.messages[next.messages.length - 1]?.content?.[0]?.text || text;
      debouncedSave.cancel();
      setIgnoreChanges(true);
      setPrompt(nextText);
      setLocalState(next);
      window.requestAnimationFrame?.(() => {
        document.querySelector('textarea[name="prompt"]')?.focus?.();
      });
    };
    window.addEventListener(PROMPT_INSERT_EVENT, insert);
    return () => window.removeEventListener(PROMPT_INSERT_EVENT, insert);
  }, [debouncedSave, localState, setLocalState]);
  
  const hasUnprocessedFile = async () => {
    for (const attachment of attachments) {
      if (attachment?.type !== "file" || !attachment.fileId) continue;
      const meta = await loadFileMeta(attachment.fileId);
      if (!meta) continue;
      const fileType = getFileType(meta);
      if (
        (fileType === "pdf" || fileType === "docx") &&
        !modelSupportsFileType(localState.settings.model, fileType)
      ) {
        return true;
      }
    }
    return false;
  };

  // Handle form submission with prompt and files
  const handleSend = async (event, nextPrompt) => {
      event.preventDefault();
      const promptToSend = typeof nextPrompt === "string" ? nextPrompt : prompt;
      if (promptToSend?.trim() === "" && attachments.length === 0) return;
      if (isDataClassificationBlocked(localState)) {
        notifyError(
          t("conversation.data_classification.send_blocked"),
          { autoClose: 5000 },
        );
        return;
      }
      if (await hasUnprocessedFile()) {
        openModal("unprocessedFiles");
        return;
      }
      debouncedSave.cancel();
      savePrompt(promptToSend, { clearChoices: true });
      setShouldSend(true);
  };
  
  const openSpeechMode = () => {
    setSpeechModeOpen(true);
    void speechSession.start();
  };

  const closeSpeechMode = () => {
    speechSession.stop();
    setSpeechModeOpen(false);
  };

  return (
    <>
    {speechModeOpen && (
      <SpeechModePanel
        phase={speechSession.phase}
        level={speechSession.level}
        error={speechSession.error}
        notice={speechSession.notice}
        onClose={closeSpeechMode}
        onInterrupt={speechSession.interrupt}
        onSendNow={speechSession.sendNow}
        onRetry={speechSession.retry}
      />
    )}
    <div className="prompt-area overflow-x-hidden w-full flex flex-shrink-0 flex-col 
 bg-base-100 text-base-content mobile:h-fit justify-center 
    sm:overflow-y-auto rounded-2xl shadow-bottom dark:shadow-darkBottom
    md:max-w-[85vw] xl:max-w-[1300px] transition-[max-width] duration-300 ease-in-out motion-reduce:transition-none mx-auto">
        {/* Attachments Container */}
        <AttachmentsContainer
          localState={localState}
          setLocalState={setLocalState}
        />
        <ModelNoToolsWarning localState={localState} />
        <div className={`flex w-full flex-col ${isShort ? "gap-1" : "gap-4"} relative select-none rounded-2xl shadow-lg text-base-content bg-base-100`} >
        {/* Prompt Text Area */}
        <PromptTextArea
          teamMembers={teamMembers}
          localState={localState}
          setLocalState={setLocalState}
          handleSend={handleSend}
          handleChange={handleChange}
          prompt={prompt}
          placeholder={
            placeholder ??
            (metaChatSend
              ? t("meta_chat.prompt_placeholder")
              : arcanaChatSend
                ? t("arcana_chat.prompt_placeholder")
                : undefined)
          }
        />
        
        {/* Buttons Section */}
        <div className={`${isShort ? "px-2 py-1" : "px-3 py-2"} w-full h-fit grid grid-cols-[1fr_auto_1fr] items-center bg-base-100 rounded-b-2xl relative`}>
          {/* Buttons on the left */}
          <div className="flex gap-4 items-center justify-start">
            {/* Attach Button */}
            <AttachButton
              localState={localState}
              setLocalState={setLocalState}
            />
               {/* Mic Button */}
            <MicButton
              localState={localState}
              setLocalState={setLocalState}
            />
            {speechModeAvailable && <SpeechModeButton onClick={openSpeechMode} />}
            
          </div>
          {/* Buttons in the center */}
          <div className="flex gap-4 items-center justify-center">
            {!ephemeralChat && (
              <>
                {isFeatureEnabled("workspaces") &&
                  experience.seesWorkspaces &&
                  experience.ui.workspaces && (
                    <WorkspaceAttachButton
                      localState={localState}
                      setLocalState={setLocalState}
                    />
                  )}
                {/* Tools Button */}
                {experience.level !== "beginner" && experience.ui.tools && (
                  <ToolsButton
                    localState={localState}
                    setLocalState={setLocalState}
                  />
                )}
              </>
            )}
            {/* Settings Button */}
            <SettingsButton
              localState={localState}
              setLocalState={setLocalState}
              userData={userData}
              modelsData={modelsData}
            />
            {/* Model Selector — the compact header keeps its own.
                It shrinks first, so Abort/Send never lose their place. */}
            <div className={`${isCompact ? "hidden" : "hidden md:flex"} min-w-0`}>
              {canChooseModel ? (
                <ModelButton
                  localState={localState}
                  setLocalState={setLocalState}
                  modelsData={modelsData}
                />
              ) : (
                <span
                  className="truncate text-xs font-medium text-base-content/70"
                  title={t("user_settings.experience.model_locked")}
                >
                  {modelName}
                </span>
              )}
            </div>
            {/* Data safety indicator */}
            <div className={isCompact ? "hidden" : "hidden md:flex"}>
              <WarningExternalModel
                localState={localState}
                userData={userData}
                portalPanel
                compact
              />
            </div>
          </div>
          {/* Buttons on the right */}
          <div className="flex gap-4 items-center justify-end min-w-0">
            {/* Abort button (when loading) */}
            <AbortButton
              localState={localState}
              setLocalState={setLocalState}
            />
            {/* If not loading, show send button */}
            <SendButton
              localState={localState}
              setLocalState={setLocalState}
              handleSend={handleSend}
              prompt={prompt}
            />
          </div>
        </div>
      </div>
      </div>
    </>
  );
}
