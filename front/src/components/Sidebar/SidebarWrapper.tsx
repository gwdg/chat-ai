import { useDispatch, useSelector } from "react-redux";
import SidebarRail from "./SidebarRail";
import { selectShowSidebar, toggleSidebar, closeSidebar } from "../../Redux/reducers/interfaceSettingsSlice";

import { usePanelLayout } from "../../hooks/usePanelLayout";

import SidebarPanel from "./SidebarPanel";
import SidebarContent from "./SidebarContent";
import { useCallback, useEffect } from "react";
import SidebarDrawer from "./SidebarDrawer";
import { createNewChatConversation } from "../../workspace/newChat";
import { getDefaultConversation } from "../../utils/conversationUtils";
import { useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { selectUserSettings } from "../../Redux/reducers/userSettingsReducer";
import { useActiveWorkspaceId } from "../../hooks/useActiveWorkspaceId";
import { useImportConversation } from "../../hooks/useImportConversation";
import { useToast } from "../../hooks/useToast";
import { loadCourse } from "../../utils/courseCatalog";

export default function SidebarWrapper({ 
  localState, 
  setLocalState, 
  userData, 
  modelsData 
}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const importConversation = useImportConversation();
  const { notifyError } = useToast();
  const showSidebar = useSelector(selectShowSidebar);
  const userSettings = useSelector(selectUserSettings);
  // A new chat belongs to the workspace the user is in, just as it inherits the
  // open chat's topic. Without a selected workspace nothing changes.
  const activeWorkspaceId = useActiveWorkspaceId(localState?.id);
  const { isCompact, isDockedSidebar } = usePanelLayout();
  // The rail is the tablet/small-laptop affordance. A compact screen (phone or
  // short landscape viewport) reaches the sidebar through the top bar instead.
  const showRail = !isCompact;
  const showDockedPanel = isDockedSidebar;
  const showDrawer = !showDockedPanel;

  // The top "New chat" control (and the rail button and its shortcut) keeps the
  // course context: on a course page or in a course chat it starts another chat
  // of that course instead of a plain one.
  const courseIdFromPage = (() => {
    const prefix = "/course/";
    if (!location.pathname.startsWith(prefix)) return "";
    const raw = location.pathname.slice(prefix.length).split("/")[0];
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  })();
  const newChatCourseId =
    courseIdFromPage ||
    String(localState?.persona?.courseId ?? "").trim();

  useEffect(() => {
    if (!isDockedSidebar) {
      // on tablet, mobile or a short landscape viewport default sidebar to closed
      dispatch(closeSidebar());
    }
  }, [isDockedSidebar, dispatch]);

  const focusPromptInput = useCallback(() => {
    requestAnimationFrame(() => {
      const textarea = document.querySelector<HTMLTextAreaElement>("textarea[name='prompt']");
      if (textarea) {
        textarea.focus();
        const valueLength = textarea.value.length;
        textarea.setSelectionRange(valueLength, valueLength);
      }
    });
  }, []);

  const handleNewConversation = useCallback(async (folderId: string | null = null) => {
    if (newChatCourseId) {
      try {
        const course = await loadCourse(newChatCourseId);
        await importConversation(course.persona, false, null, {
          persona: {
            title: course.title,
            description: course.subtitle,
            category: course.entry?.category || "",
            path: course.personaPath,
            courseId: course.id,
          },
        });
      } catch (error) {
        console.error("Failed to start course chat", error);
        notifyError(t("course.chat_error"));
      }
      return;
    }

    const newConversation = getDefaultConversation(userSettings, folderId ?? null);
    const { id, attached } = await createNewChatConversation(
      activeWorkspaceId,
      newConversation,
    );
    // A chat created in a workspace opens its Files panel, like the workspace
    // row's "+" does. On a compact screen the right panel is closed on arrival
    // instead (see WorkspaceRightPanel), and the sheet must step aside so the
    // new chat is visible.
    navigate(`/chat/${id}`, attached ? { state: { openWorkspacePanel: true } } : undefined);
    if (!isDockedSidebar) dispatch(closeSidebar());
    focusPromptInput();
  }, [
    activeWorkspaceId,
    dispatch,
    focusPromptInput,
    importConversation,
    isDockedSidebar,
    navigate,
    newChatCourseId,
    notifyError,
    t,
    userSettings,
  ]);

  useEffect(() => {
    let shortcutLocked = false;
    let unlockTimer: ReturnType<typeof setTimeout> | null = null;

    const startCooldown = () => {
      shortcutLocked = true;
      if (unlockTimer) {
        clearTimeout(unlockTimer);
      }
      unlockTimer = setTimeout(() => {
        shortcutLocked = false;
        unlockTimer = null;
      }, 800);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || !event.shiftKey) {
        return;
      }

      if (event.key.toLowerCase() !== "o") {
        return;
      }

      if (event.repeat || shortcutLocked) {
        return;
      }

      event.preventDefault();
      startCooldown();

      handleNewConversation().catch((error) => {
        console.error("Failed to start new conversation from shortcut", error);
      });
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (unlockTimer) {
        clearTimeout(unlockTimer);
      }
    };
  }, [handleNewConversation]);

  const sidebarContent = (
    <SidebarContent
      localState={localState}
      setLocalState={setLocalState}
      handleNewConversation={handleNewConversation}
      activeWorkspaceId={activeWorkspaceId}
      userData={userData}
      modelsData={modelsData}
    />
  );

  return (
    <>
      {showRail && (
        <div className="relative flex min-h-0 min-w-[4rem]">
          <div
            aria-hidden={showSidebar && isDockedSidebar ? true : undefined}
            inert={Boolean(showSidebar && isDockedSidebar)}
            className={`h-full absolute
                        transition-all duration-300 ease-in-out
                        ${showSidebar && isDockedSidebar ? "w-[13vw] opacity-0 pointer-events-none" : "w-[4rem] opacity-100"}
          `}
          >
            <SidebarRail
              localState={localState}
              setLocalState={setLocalState}
              userData={userData}
              modelsData={modelsData}
              activeWorkspaceId={activeWorkspaceId}
              onOpen={() => { dispatch(toggleSidebar()) }}
              handleNewConversation={handleNewConversation} />
          </div>

          {showDockedPanel && (
            <div
              aria-hidden={!showSidebar ? true : undefined}
              inert={!showSidebar}
              className={`h-full
                          transition-all duration-300 ease-in-out overflow-hidden
            ${showSidebar ? "opacity-100 w-[15rem]" : "w-[4rem] opacity-0 pointer-events-none"}`}
            >
              <SidebarPanel>{sidebarContent}</SidebarPanel>
            </div>
          )}
        </div>
      )}
      {showDrawer && (
        <SidebarDrawer>{sidebarContent}</SidebarDrawer>
      )}
    </>
  );
}
