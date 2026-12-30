import { useMemo } from "react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { Add, Course, OverflowMenuVertical } from "@carbon/icons-react";
import { Bot, ChevronDown, Trash2 } from "lucide-react";

import Tooltip from "../Others/Tooltip";
import { SECTION_RHYTHM } from "./sectionSpacing";
import { useModal } from "../../modals/ModalContext";
import { deleteConversation } from "../../db";
import { useToast } from "../../hooks/useToast";
import {
  selectCollapsedTopics,
  toggleTopic,
} from "../../Redux/reducers/interfaceSettingsSlice";
import {
  unsubscribeCourse,
  useCourseSubscriptions,
} from "../../utils/courseSubscriptions";

/**
 * The GAIA sidebar's Courses section.
 *
 * Courses are personas with a `course` block, but a student should not have to
 * open the persona library every time. The section lists the courses the user
 * subscribed to and opens one on its own page (`/course/<id>`), exactly like a
 * course link in a chat does. The `+` control opens the subscribe dialog, which
 * reads the persona catalogue.
 *
 * Chats started from a course carry that course id on their persona. They
 * belong under the course, not in the Chats section, so this component renders
 * them nested below their course row. The sidebar's normal "New chat" control
 * keeps that context and starts another chat of the same course.
 *
 * Which brands show this section is brand data (`ui.courses`), read by the
 * sidebar (`brandFeatureFlag("courses")`); this component renders only after
 * that gate.
 */
export default function CourseList({
  conversationsByCourse,
  renderConversationRow,
}: {
  /** Course chats keyed by the course id stored on the conversation persona. */
  conversationsByCourse?: Map<string, any[]>;
  /** The sidebar's shared chat row renderer (selection, menus, drag & drop). */
  renderConversationRow?: (
    conv: any,
    options?: {
      showMetadata?: boolean;
      showModified?: boolean;
      showCreated?: boolean;
      accentHex?: string;
      flush?: boolean;
    },
  ) => ReactNode;
} = {}) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { openModal, confirmAction } = useModal();
  const { notifySuccess, notifyError } = useToast();
  const collapsedTopicIds = useSelector(selectCollapsedTopics) ?? [];
  const collapsed = collapsedTopicIds.includes("__courses__");
  const subscribedCourses = useCourseSubscriptions();

  // A chat keeps its course id even after the user unsubscribes. Such a course
  // must stay visible, otherwise its chats would disappear with it, so the list
  // merges the bookmarks with the courses that still have chats.
  const courses = useMemo(() => {
    const seen = new Set(subscribedCourses.map((course) => course.id));
    const merged = [...subscribedCourses];
    conversationsByCourse?.forEach((conversations, courseId) => {
      if (seen.has(courseId) || conversations.length === 0) return;
      seen.add(courseId);
      const persona = conversations[0]?.persona ?? {};
      merged.push({
        id: courseId,
        title: String(persona.title ?? "").trim() || courseId,
        description: String(persona.description ?? "").trim(),
      });
    });
    return merged;
  }, [subscribedCourses, conversationsByCourse]);

  const subscribedCourseIds = useMemo(
    () => new Set(subscribedCourses.map((course) => course.id)),
    [subscribedCourses],
  );

  const activeCourseId = location.pathname.startsWith("/course/")
    ? (() => {
        try {
          return decodeURIComponent(location.pathname.slice("/course/".length));
        } catch {
          return location.pathname.slice("/course/".length);
        }
      })()
    : null;

  const openCourse = (id: string) =>
    navigate(`/course/${encodeURIComponent(id)}`);

  // Ending a subscription deletes the course's chats, so it always goes through
  // the confirmation dialog. The chats belong to the course and have no home in
  // the Chats section, so leaving them behind would make them unreachable.
  const unsubscribeWithChats = (course: { id: string; title: string }) => {
    const courseChats = conversationsByCourse?.get(course.id) ?? [];
    confirmAction(
      {
        messageKey: "courses.unsubscribe_warning",
        messageValues: { title: course.title },
        confirmKey: "courses.unsubscribe_confirm",
        danger: true,
        showDontShowAgain: false,
      },
      async () => {
        try {
          for (const conversation of courseChats) {
            if (conversation?.id) await deleteConversation(conversation.id);
          }
          unsubscribeCourse(course.id);
          if (
            courseChats.some(
              (conversation) =>
                conversation?.id &&
                location.pathname === `/chat/${conversation.id}`,
            )
          ) {
            navigate("/chat/");
          }
          notifySuccess(
            t("courses.unsubscribed_from", { title: course.title }),
          );
        } catch (error) {
          console.error("Failed to unsubscribe course", error);
          notifyError(t("folders.error_generic"));
        }
      },
    );
  };

  return (
    <div className={`px-3 ${SECTION_RHYTHM}`} data-guide="courses">
      <div className="-mx-2 mb-1 flex min-h-8 items-center gap-1 rounded-lg bg-base-200/70 px-3 py-1">
        <button
          type="button"
          onClick={() => dispatch(toggleTopic("__courses__"))}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-md text-left text-[11px] font-semibold uppercase tracking-wide text-base-content/70 transition hover:text-base-content"
          aria-expanded={!collapsed}
        >
          <ChevronDown
            size={12}
            className={`shrink-0 transition-transform ${collapsed ? "-rotate-90" : ""}`}
          />
          <Course size={12} className="shrink-0" />
          <Tooltip text={t("courses.tooltip")} className="min-w-0 flex-1">
            <span className="block truncate">{t("courses.section_title")}</span>
          </Tooltip>
        </button>
        <span className="text-[11px] font-normal tabular-nums text-base-content/70">
          {courses.length}
        </span>
        <button
          type="button"
          onClick={() => openModal("courseSubscribe")}
          data-guide="courses-add"
          className="flex h-6 w-6 items-center justify-center rounded-md text-base-content/70 transition hover:bg-base-200 hover:text-accent"
          title={t("courses.add")}
          aria-label={t("courses.add")}
        >
          <Add size={15} />
        </button>
      </div>

      {!collapsed && (
        <button
          type="button"
          onClick={() => navigate("/course/meta")}
          data-guide="course-meta"
          aria-current={location.pathname === "/course/meta" ? "page" : undefined}
          className={`mb-0.5 flex w-full items-center gap-2 rounded-xl px-2 py-1 text-left transition hover:bg-base-200 ${
            location.pathname === "/course/meta" ? "bg-base-200 shadow-sm" : ""
          }`}
          title={t("courses.meta_hint")}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center">
            <Bot size={16} className="text-primary" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium">
              {t("courses.meta")}
            </span>
            <span className="block truncate text-[10px] text-base-content/70">
              {t("courses.meta_hint")}
            </span>
          </span>
        </button>
      )}

      {collapsed ? null : courses.length === 0 ? (
        <button
          type="button"
          onClick={() => openModal("courseSubscribe")}
          data-guide="courses-empty-add"
          className="flex w-full items-center gap-1.5 rounded-xl border border-dashed border-base-300 px-3 py-2 text-left text-xs text-base-content/60 transition hover:border-accent/40 hover:bg-base-200/60"
        >
          {t("courses.add_empty")}
        </button>
      ) : (
        <div className="space-y-0.5">
          {courses.map((course) => {
            const active = activeCourseId === course.id;
            const courseChats = conversationsByCourse?.get(course.id) ?? [];
            const collapseId = `__course__:${course.id}`;
            const courseCollapsed = collapsedTopicIds.includes(collapseId);
            return (
              <div
                key={course.id}
                data-guide="course-group"
                className={`group rounded-xl transition ${
                  active ? "bg-base-200 shadow-sm" : ""
                }`}
              >
                <div className="flex items-center gap-1 rounded-xl px-2 py-1 text-base-content transition hover:bg-base-200">
                  <button
                    type="button"
                    onClick={() => dispatch(toggleTopic(collapseId))}
                    data-guide="course-collapse"
                    aria-expanded={!courseCollapsed}
                    aria-label={
                      courseCollapsed
                        ? t("courses.expand")
                        : t("courses.collapse")
                    }
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-base-content/70 transition hover:bg-base-300"
                  >
                    <ChevronDown
                      size={12}
                      className={`pointer-events-none transition-transform duration-200 ${
                        courseCollapsed ? "-rotate-90" : "rotate-0"
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => openCourse(course.id)}
                    data-guide="course-row"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    title={course.title}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                      <Course size={16} className="text-accent" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium">
                        {course.title}
                      </span>
                      <span className="block truncate text-[10px] text-base-content/70">
                        {course.description || t("course.badge")}
                      </span>
                    </span>
                  </button>
                  {courseChats.length > 0 && (
                    <span className="shrink-0 text-[11px] font-normal tabular-nums text-base-content/70">
                      {courseChats.length}
                    </span>
                  )}
                  <Popover className="relative shrink-0">
                    <PopoverButton
                      className={`flex h-6 w-6 items-center justify-center rounded-md text-base-content/70 transition hover:bg-base-300 hover:text-base-content focus-visible:opacity-100 group-hover:opacity-100 touch:opacity-100 ${
                        window.innerWidth < 1024 ? "opacity-100" : "opacity-0"
                      }`}
                      title={t("courses.options")}
                      aria-label={t("courses.options")}
                    >
                      <OverflowMenuVertical size={16} />
                    </PopoverButton>
                    <PopoverPanel
                      anchor={{ to: "bottom end", gap: 4, padding: 8 }}
                      className="z-50 w-48 rounded-xl border border-base-300 bg-base-100 p-1 shadow-lg"
                    >
                      {({ close }) => (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              openCourse(course.id);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                          >
                            <Course size={14} />
                            {t("courses.open")}
                          </button>
                          {subscribedCourseIds.has(course.id) && (
                            <button
                              type="button"
                              onClick={() => {
                                close();
                                unsubscribeWithChats(course);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-error transition hover:bg-error/10"
                            >
                              <Trash2 size={14} />
                              {t("courses.unsubscribe")}
                            </button>
                          )}
                        </>
                      )}
                    </PopoverPanel>
                  </Popover>
                </div>

                {!courseCollapsed && (
                  <div className="ml-3 mr-1 flex flex-col gap-1 border-l border-base-300 pb-1 pl-2">
                    {courseChats.map((conv) =>
                      renderConversationRow?.(conv, { accentHex: undefined }),
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
