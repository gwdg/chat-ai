import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { CalendarDays, CircleHelp, X } from "lucide-react";

import AnnouncementBar from "../components/Header/AnnouncementBar";
import Header from "../components/Header/Header";
import CollapsibleFooter from "../components/Footer/CollapsibleFooter";
import SidebarWrapper from "../components/Sidebar/SidebarWrapper";
import Conversation from "../components/Conversation/Conversation";
import CloseChatButton from "../components/Conversation/CloseChatButton";
import HallucinationWarning from "../components/Conversation/HallucinationWarning";
import CoursePlannerPanel from "../components/Course/CoursePlannerPanel";
import { MetaChatSendContext } from "../context/MetaChatContext";
import { abortRequest } from "../apis/chatCompletions";
import { createConversation, getConversation, updateConversation } from "../db";
import { useCourseMetaChatSend } from "../hooks/useCourseMetaChatSend";
import { useUpdateModelsData } from "../hooks/useUpdateModelsData";
import { useUpdateUserData } from "../hooks/useUpdateUserData";
import { selectUserSettings } from "../Redux/reducers/userSettingsReducer";
import { useBrand } from "../config/BrandProvider";
import { courseRoleFromUser } from "../config/courseRoles";
import { getDefaultConversation } from "../utils/conversationUtils";
import { listCourses } from "../utils/courseCatalog";
import { sendPrompt } from "../utils/promptSend";

const CONVERSATION_ID = "course-meta-chat";

/**
 * `/course/meta` — the planning chat across every course.
 *
 * It is a hidden conversation (`isMetaChat`), so it never appears in the chat
 * list, an export, a backup or the sync archive. The system prompt carries the
 * followed courses and the local planner; the tools read and write the same
 * planner the side panel edits.
 */
export default function CourseMetaChatPage() {
  const { t } = useTranslation();
  const userSettings = useSelector(selectUserSettings);
  const modelsData = useUpdateModelsData();
  const userData = useUpdateUserData();
  const { brandId } = useBrand();
  const helpHref =
    courseRoleFromUser(userData, brandId) === "trainer"
      ? "/gaia/lehrende.html"
      : "/gaia/studierende.html";

  const [localState, setLocalState] = useState(() => ({
    ...getDefaultConversation(userSettings),
    id: CONVERSATION_ID,
    title: t("course.meta.title"),
    isMetaChat: true,
  }));
  const [courses, setCourses] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [showPlanner, setShowPlanner] = useState(false);
  const send = useCourseMetaChatSend(modelsData, courses);
  const loading = Boolean(
    localState?.messages?.some((message) => message?.loading),
  );
  const courseLabel =
    courses[0]?.title || t("course.meta.suggestion_course_fallback");
  const suggestions = [
    {
      id: "progress",
      label: t("course.meta.suggestion_progress", { course: courseLabel }),
      prompt: t("course.meta.suggestion_progress_prompt", {
        course: courseLabel,
      }),
    },
    {
      id: "week",
      label: t("course.meta.suggestion_week"),
      prompt: t("course.meta.suggestion_week_prompt"),
    },
    {
      id: "attention",
      label: t("course.meta.suggestion_attention"),
      prompt: t("course.meta.suggestion_attention_prompt"),
    },
  ];
  const ask = (prompt) => {
    if (loading || !send) return;
    void sendPrompt({
      localState,
      setLocalState,
      sendMessage: send,
      prompt,
    });
  };

  const latestStateRef = useRef(localState);
  const loadedRef = useRef(false);
  latestStateRef.current = localState;
  loadedRef.current = loaded;

  useEffect(() => {
    let cancelled = false;
    listCourses()
      .then((list) => {
        if (!cancelled) setCourses(list);
      })
      .catch((error) => {
        console.error("Failed to load the course catalog", error);
        if (!cancelled) setCourses([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let conversation = await getConversation(CONVERSATION_ID);
        if (!conversation) {
          const base = getDefaultConversation(userSettings);
          await createConversation({
            id: CONVERSATION_ID,
            title: t("course.meta.title"),
            settings: base.settings,
            messages: base.messages,
            folderId: null,
            isMetaChat: true,
          });
          conversation = await getConversation(CONVERSATION_ID);
        }
        if (!cancelled && conversation) {
          setLocalState(conversation);
          setLoaded(true);
        }
      } catch (error) {
        console.error("Failed to load the Course Meta chat", error);
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Load once per mount; the conversation is saved below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const timeout = setTimeout(() => {
      const latest = latestStateRef.current;
      if (!latest?.id) return;
      updateConversation(
        CONVERSATION_ID,
        {
          title: latest.title,
          settings: latest.settings,
          messages: latest.messages,
          folderId: latest.folderId ?? null,
          isMetaChat: true,
        },
        true,
      ).catch((error) => {
        console.error("Failed to save the Course Meta chat", error);
      });
    }, 600);
    return () => clearTimeout(timeout);
  }, [localState, loaded]);

  useEffect(
    () => () => {
      abortRequest();
      if (loadedRef.current && latestStateRef.current?.id) {
        const latest = latestStateRef.current;
        void updateConversation(
          CONVERSATION_ID,
          {
            title: latest.title,
            settings: latest.settings,
            messages: latest.messages,
            folderId: latest.folderId ?? null,
            isMetaChat: true,
          },
          true,
        ).catch((error) => {
          console.error("Failed to save the Course Meta chat", error);
        });
      }
    },
    [],
  );

  return (
    <MetaChatSendContext.Provider value={send}>
      <div className="flex h-dvh min-h-0">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="min-w-0 overflow-x-clip">
            <AnnouncementBar />
            <Header
              className="md:hidden"
              localState={localState}
              setLocalState={setLocalState}
              modelsData={modelsData}
              userData={userData}
            />
          </header>

          <div
            className="
              flex-1 min-h-0
              grid
              grid-cols-1 grid-rows-[1fr_auto]
              md:grid-cols-[auto_1fr] md:grid-rows-[1fr_auto]
              md:gap-x-2 gap-y-1 md:pt-1
              bg-base-200
              overflow-hidden
            "
          >
            <SidebarWrapper
              localState={localState}
              setLocalState={setLocalState}
              userData={userData}
              modelsData={modelsData}
            />

            <div className="flex min-h-0 min-w-0 flex-1 gap-2">
              <main
                id="main-content"
                className="flex min-h-0 min-w-0 flex-1 flex-col"
              >
                <h1 className="sr-only">
                  {t("course.meta.title")} · {t("course.meta.subtitle")}
                </h1>
                <div className="mx-auto w-full md:max-w-[85vw] xl:max-w-[1300px]">
                  <HallucinationWarning />
                </div>
                <div
                  data-guide="course-meta-chat"
                  className="mx-auto mb-2 flex w-full items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 shadow-sm md:max-w-[85vw] xl:max-w-[1300px]"
                >
                  <CalendarDays
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <p className="min-w-0 flex-1 text-xs font-semibold text-base-content">
                        {t("course.meta.title")}
                        <span className="ml-1 font-normal text-base-content/60">
                          · {t("course.meta.subtitle")}
                        </span>
                      </p>
                      <div className="ml-auto flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs gap-1"
                          aria-pressed={showPlanner}
                          onClick={() => setShowPlanner((value) => !value)}
                          data-guide="course-meta-planner"
                        >
                          <CalendarDays size={13} aria-hidden="true" />
                          {t("course.meta.open_planner")}
                        </button>
                        <a
                          href={helpHref}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-ghost btn-xs gap-1"
                          title={t("course.help")}
                        >
                          <CircleHelp size={13} aria-hidden="true" />
                          {t("course.help")}
                        </a>
                        <CloseChatButton
                          localState={localState}
                          setLocalState={setLocalState}
                        />
                      </div>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-base-content/70">
                      {t("course.meta.banner_description")}
                    </p>
                    <div
                      className="mt-1.5 flex flex-wrap gap-1.5"
                      data-guide="course-meta-suggestions"
                    >
                      {suggestions.map((suggestion) => (
                        <button
                          key={suggestion.id}
                          type="button"
                          data-guide={`course-meta-suggestion-${suggestion.id}`}
                          className="btn btn-ghost btn-xs gap-1"
                          title={suggestion.prompt}
                          disabled={loading}
                          onClick={() => ask(suggestion.prompt)}
                        >
                          <CalendarDays size={12} aria-hidden="true" />
                          {suggestion.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="min-h-0 flex-1">
                  <Conversation
                    localState={localState}
                    setLocalState={setLocalState}
                    userData={userData}
                    modelsData={modelsData}
                    hideCloseButton
                  />
                </div>
              </main>
              {showPlanner && (
                <CoursePlannerPanel
                  courses={courses}
                  className="hidden w-80 shrink-0 lg:flex"
                />
              )}
            </div>

            <CollapsibleFooter className="row-start-3 col-span-full md:row-start-2 md:col-start-1 md:col-end-3" />
          </div>
        </div>

        {showPlanner && (
          <div
            className="fixed inset-0 z-50 bg-base-300/60 lg:hidden"
            role="presentation"
            onClick={() => setShowPlanner(false)}
          >
            <div
              className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-auto rounded-t-2xl bg-base-100 p-2 shadow-xl"
              role="dialog"
              aria-modal="true"
              aria-label={t("course.planner.title")}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-1 flex justify-end">
                <button
                  type="button"
                  className="btn btn-ghost btn-xs gap-1"
                  onClick={() => setShowPlanner(false)}
                >
                  <X size={13} aria-hidden="true" />
                  {t("common.close")}
                </button>
              </div>
              <CoursePlannerPanel courses={courses} />
            </div>
          </div>
        )}
      </div>
    </MetaChatSendContext.Provider>
  );
}
