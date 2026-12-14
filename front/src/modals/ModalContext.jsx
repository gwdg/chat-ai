// ModalContext.jsx
import { createContext, useContext, useState } from "react";

// Import your modal components
import HelpToolsModal from "./Help/HelpToolsModal";
import HelpSystemPromptModal from "./Help/HelpSystemPromptModal";
import HelpModelsModal from "./Help/HelpModelsModal";
import HelpArcanaModal from "./Help/HelpArcanaModal";
import HelpTemperatureModal from "./Help/HelpTemperatureModal";
import HelpTopPModal from "./Help/HelpTopPModal";
import HelpMemoryModal from "./Help/HelpMemoryModal";
import HelpChoiceProposer from "./Help/HelpChoiceProposer";
import UserSettingsModal from "./UserSettings/UserSettingsModal";
import UserMemoryModal from "./UserSettings/UserMemoryModal";
import SyncOnboardingModal from "./UserSettings/SyncOnboardingModal";
import ShareSettingsModal from "./Chat/ShareSettingsModal";
import ClearCacheModal from "./UserSettings/ClearCacheModal";
import ErrorBadRequestModal from "./Alert/ErrorBadRequestModal";
import ErrorSessionExpiredModal from "./Alert/ErrorSessionExpiredModal";
import DeleteChatModal from "../components/Sidebar/Modals/DeleteChatModal";
import RenameChatModal from "../components/Sidebar/Modals/RenameChatModal";
import ExportChatModal from "../components/Sidebar/Modals/ExportChatModal";
import ImportPersonaModal from "../components/Sidebar/Modals/ImportPersonaModal";
import CourseSubscribeModal from "../components/Sidebar/Modals/CourseSubscribeModal";
import FolderEditorModal from "../components/Sidebar/Modals/FolderEditorModal";
import DeleteFolderModal from "../components/Sidebar/Modals/DeleteFolderModal";
import DeleteUnsortedChatsModal from "../components/Sidebar/Modals/DeleteUnsortedChatsModal";
import MoveChatModal from "../components/Sidebar/Modals/MoveChatModal";
import OrganizeChatsModal from "../components/Sidebar/Modals/OrganizeChatsModal";
import ClearMemoryModal from "./UserSettings/ClearMemoryModal";
import ConfirmActionModal from "./Alert/ConfirmActionModal";
import FolderAccessModal from "./Alert/FolderAccessModal";
import UnsentFilesModal from "./Alert/UnsentFilesModal";
import UnprocessedFilesModal from "./Alert/UnprocessedFilesModal";
import ServiceOfflineModal from "./Alert/ServiceOfflineModal";
import MigrateDataModal from "./Alert/MigrateDataModal";
import McpServerNameModal from "./Alert/McpServerNameModal";
import ConversationConflict from "./Chat/ConversationConflict";
import SummarizeChatModal from "./Chat/SummarizeChatModal";
import WorkspaceInstructionsModal from "./Chat/WorkspaceInstructionsModal";

import { useDispatch, useStore } from "react-redux";
import { selectWarning } from "../Redux/reducers/interfaceSettingsSlice";
import { useToast } from "../hooks/useToast";
import { useImportConversation } from "../hooks/useImportConversation";
import HelpWebSearchModal from "./Help/HelpWebSearchModal";
import WebSearchDisclaimer from "./Alert/WebSearchDisclaimer";
import WelcomeModal from "./Help/WelcomeModal";
import HelpMCPModal from "./Help/HelpMCPModal";
import ImportSettingsDisclaimerModal from "./Alert/ImportSettingsDisclaimerModal";
import HelpReasoningModal from "./Help/HelpReasoningModal";
import HelpExperienceModal from "./Help/HelpExperienceModal";
import CreateWorkspaceModal from "./Workspace/CreateWorkspaceModal";
import AddSourceModal from "./Workspace/AddSourceModal";
import TransferConfirmModal from "./Workspace/TransferConfirmModal";
import MoveToModal from "./Workspace/MoveToModal";
import AddMountModal from "./Workspace/AddMountModal";
import AttachChatModal from "./Workspace/AttachChatModal";
import AttachAgentModal from "./Workspace/AttachAgentModal";
import AttachAgentSessionModal from "./Workspace/AttachAgentSessionModal";
import CreateEntryModal from "./Workspace/CreateEntryModal";
import TeamMemberModal from "./Workspace/TeamMemberModal";
import TeamSuggestModal from "./Workspace/TeamSuggestModal";
import TeamCatalogueModal from "./Workspace/TeamCatalogueModal";
import PromptTraceModal from "./Chat/PromptTraceModal";
import TeamSaveArtefactModal from "./Workspace/TeamSaveArtefactModal";
import GitMenuModal from "./Workspace/GitMenuModal";
import GitChangesModal from "./Workspace/GitChangesModal";
import GitCloneModal from "./Workspace/GitCloneModal";
import GitBranchesModal from "./Workspace/GitBranchesModal";
import GitRemoteModal from "./Workspace/GitRemoteModal";
import GitHistoryModal from "./Workspace/GitHistoryModal";
import McpServerModal from "./McpServer/McpServerModal";
import McpServerDetailsModal from "./McpServer/McpServerDetailsModal";
import ArcanaCreateModal from "./Arcana/ArcanaCreateModal";
import AddAgentModal from "./Agent/AddAgentModal";
import AgentToolsModal from "./Agent/AgentToolsModal";
import RenameAgentSessionModal from "./Agent/RenameAgentSessionModal";
import BugReportModal from "./Feedback/BugReportModal";
import FeedbackNoticeModal from "./Feedback/FeedbackNoticeModal";
import FeedbackHistoryModal from "./UserSettings/FeedbackHistoryModal";

// A consumer can render while no provider is above it. That happens under Fast
// Refresh: this module is re-executed (so `ModalContext` is a new object) while
// already-mounted components keep the previous one, and the next render then
// reads this default. Without one, `useContext` returned `undefined` and every
// `const { openModal } = useModal()` threw during the hot update. The fallback
// keeps that update from taking the page down; `confirmAction` deliberately does
// nothing, because the real one only runs its callback after the user agreed.
const NO_PROVIDER = {
  openModal: () => {},
  closeModal: () => {},
  confirmAction: () => {},
};

const ModalContext = createContext(NO_PROVIDER);

/**
 * Help dialogs can open *over* another dialog instead of replacing it: they are
 * linked from inside the settings (for example "compare levels" on the Experience
 * tab), and closing the settings to show a reference card loses the reader's
 * place. Every other modal keeps replacing the current one.
 */
const HELP_MODALS = {
  helpModels: HelpModelsModal,
  helpArcana: HelpArcanaModal,
  helpMCP: HelpMCPModal,
  helpMemory: HelpMemoryModal,
  helpChoiceProposer: HelpChoiceProposer,
  helpSystemPrompt: HelpSystemPromptModal,
  helpTemperature: HelpTemperatureModal,
  helpTopP: HelpTopPModal,
  helpTools: HelpToolsModal,
  helpReasoning: HelpReasoningModal,
  helpExperience: HelpExperienceModal,
  helpWebSearch: HelpWebSearchModal,
};

const isHelpModal = (type) =>
  Object.prototype.hasOwnProperty.call(HELP_MODALS, type);

export function ModalProvider({ children }) {
  const [modalType, setModalType] = useState(null);
  const [modalProps, setModalProps] = useState({});
  // Help dialogs opened from inside another dialog, newest last. Each one closes
  // independently and returns to the dialog underneath.
  const [overlays, setOverlays] = useState([]);
  const { notifySuccess, notifyError } = useToast();

  // For migration
  const store = useStore();
  const dispatch = useDispatch();
  const importConversation = useImportConversation();

  const openModal = (type, props = {}) => {
    // A help link inside a dialog must not dismiss the dialog.
    if (isHelpModal(type) && modalType) {
      setOverlays((previous) => [...previous, { type, props }]);
      return;
    }
    setModalType(type);
    setModalProps({ ...props, notifySuccess });
    setOverlays([]);
  };

  const closeModal = () => {
    setModalType(null);
    setModalProps({});
    setOverlays([]);
  };

  const closeOverlay = () => setOverlays((previous) => previous.slice(0, -1));

  // Run `onConfirm` behind a confirmation dialog, unless the user turned that
  // dialog off with "don't show this again".
  const confirmAction = ({ warningKey, ...props }, onConfirm) => {
    if (!selectWarning(warningKey)(store.getState())) onConfirm();
    else openModal("confirmAction", { ...props, warningKey, onConfirm });
  };

  return (
    <ModalContext.Provider value={{ openModal, closeModal, confirmAction }}>
      {children}
      {/* Welcome Tour Modal */}
      {modalType === "welcome" && (
        <WelcomeModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {/* Sidebar Modals */}
      {modalType === "deleteChat" && (
        <DeleteChatModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "renameChat" && (
        <RenameChatModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "importPersona" && (
        <ImportPersonaModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "courseSubscribe" && (
        <CourseSubscribeModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "createFolder" && (
        <FolderEditorModal
          mode="create"
          isOpen
          onClose={closeModal}
          {...modalProps}
        />
      )}
      {modalType === "renameFolder" && (
        <FolderEditorModal
          mode="rename"
          isOpen
          onClose={closeModal}
          {...modalProps}
        />
      )}
      {modalType === "deleteFolder" && (
        <DeleteFolderModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "deleteUnsortedChats" && (
        <DeleteUnsortedChatsModal
          isOpen
          onClose={closeModal}
          {...modalProps}
        />
      )}
      {/* Chat Modals */}
      {modalType === "shareSettings" && (
        <ShareSettingsModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {/* Help Modals */}
      {modalType === "helpModels" && (
        <HelpModelsModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpArcana" && (
        <HelpArcanaModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpMCP" && (
        <HelpMCPModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpMemory" && (
        <HelpMemoryModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpChoiceProposer" && (
        <HelpChoiceProposer isOpen onClose={closeModal} {...modalProps} />
      )}      
      {modalType === "helpSystemPrompt" && (
        <HelpSystemPromptModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpTemperature" && (
        <HelpTemperatureModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpTopP" && (
        <HelpTopPModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpTools" && (
        <HelpToolsModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpReasoning" && (
        <HelpReasoningModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpExperience" && (
        <HelpExperienceModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "helpWebSearch" && (
        <HelpWebSearchModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {/* User Settings Modals*/}
      {modalType === "userSettings" && (
        <UserSettingsModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "syncOnboarding" && (
        <SyncOnboardingModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "userMemory" && (
        <UserMemoryModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "clearCache" && (
        <ClearCacheModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "clearMemory" && (
        <ClearMemoryModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {/* Error Modals */}
      {modalType === "errorBadRequest" && (
        <ErrorBadRequestModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "errorSessionExpired" && (
        <ErrorSessionExpiredModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "confirmAction" && (
        <ConfirmActionModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "mcpNameChange" && (
        <McpServerNameModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "folderAccess" && (
        <FolderAccessModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {/* General Modals */}
      {modalType === "exportChat" && (
        <ExportChatModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "moveChat" && (
        <MoveChatModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "organizeChats" && (
        <OrganizeChatsModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceCreate" && (
        <CreateWorkspaceModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceEdit" && (
        <CreateWorkspaceModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceAddSource" && (
        <AddSourceModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceTransfer" && (
        <TransferConfirmModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceMoveTo" && (
        <MoveToModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceAddMount" && (
        <AddMountModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceAttachChat" && (
        <AttachChatModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceAttachAgent" && (
        <AttachAgentModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceAttachAgentSession" && (
        <AttachAgentSessionModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceCreateEntry" && (
        <CreateEntryModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "teamMember" && (
        <TeamMemberModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "teamSuggest" && (
        <TeamSuggestModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "promptTrace" && (
        <PromptTraceModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "teamCatalogue" && (
        <TeamCatalogueModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "teamSaveArtefact" && (
        <TeamSaveArtefactModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "gitMenu" && (
        <GitMenuModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "gitChanges" && (
        <GitChangesModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "gitClone" && (
        <GitCloneModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "gitBranches" && (
        <GitBranchesModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "gitRemote" && (
        <GitRemoteModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "gitHistory" && (
        <GitHistoryModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "mcpServerEdit" && (
        <McpServerModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "mcpServerDetails" && (
        <McpServerDetailsModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "arcanaCreate" && (
        <ArcanaCreateModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "agentAdd" && (
        <AddAgentModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "agentEdit" && (
        <AddAgentModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "agentSessionRename" && (
        <RenameAgentSessionModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "agentTools" && (
        <AgentToolsModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "workspaceInstructions" && (
        <WorkspaceInstructionsModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "summarizeChat" && (
        <SummarizeChatModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "unsentFiles" && (
        <UnsentFilesModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "unprocessedFiles" && (
        <UnprocessedFilesModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "serviceOffline" && (
        <ServiceOfflineModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "conversationConflict" && (
        <ConversationConflict isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "disclaimerWebSearch" && (
        <WebSearchDisclaimer isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "importSettingsDisclaimer" && (
        <ImportSettingsDisclaimerModal
          isOpen
          onClose={closeModal}
          {...modalProps}
        />
      )}
      {modalType === "migrate" && (
        <MigrateDataModal
          isOpen
          onClose={closeModal}
          store={store}
          importConversation={importConversation}
          dispatch={dispatch}
          {...modalProps}
        />
      )}
      {modalType === "bugReport" && (
        <BugReportModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "feedbackHistory" && (
        <FeedbackHistoryModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {modalType === "feedbackNotice" && (
        <FeedbackNoticeModal isOpen onClose={closeModal} {...modalProps} />
      )}
      {overlays.map((entry, index) => {
        const Overlay = HELP_MODALS[entry.type];
        if (!Overlay) return null;
        return (
          <Overlay
            key={`${entry.type}:${index}`}
            isOpen
            onClose={closeOverlay}
            {...entry.props}
          />
        );
      })}
    </ModalContext.Provider>
  );
}

let warnedMissingProvider = false;

export function useModal() {
  const context = useContext(ModalContext);
  if (context === NO_PROVIDER && import.meta.env.DEV && !warnedMissingProvider) {
    warnedMissingProvider = true;
    console.warn(
      "useModal() ran without a ModalProvider. A hot update can cause this; reload the page.",
    );
  }
  return context;
}
