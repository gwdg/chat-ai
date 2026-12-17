import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { GraduationCap, Search, TriangleAlert } from "lucide-react";
import { useLocation, useNavigate } from "react-router";

import BaseModal from "../../../modals/BaseModal";
import { deleteConversation, listConversationMetas } from "../../../db";
import { useToast } from "../../../hooks/useToast";
import { listCourses } from "../../../utils/courseCatalog";
import {
  subscribeCourse,
  unsubscribeCourse,
  useCourseSubscriptions,
} from "../../../utils/courseSubscriptions";

/**
 * The `+` dialog of the Courses sidebar section.
 *
 * It reads the persona library's course entries (`listCourses`) and toggles a
 * local subscription. Subscribing writes the title and description with the id,
 * so the sidebar still shows the course when the catalogue cannot be reached.
 */
export default function CourseSubscribeModal({
  isOpen,
  onClose,
  notifySuccess,
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const notify = notifySuccess ?? toast.notifySuccess;
  const subscriptions = useCourseSubscriptions();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [pendingCourse, setPendingCourse] = useState(null);
  const [working, setWorking] = useState(false);

  const subscribedIds = useMemo(
    () => new Set(subscriptions.map((course) => course.id)),
    [subscriptions],
  );

  const load = async (force = false) => {
    setLoading(true);
    setError("");
    try {
      setCourses(await listCourses({ force }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    void load();
    // `load` is re-created every render; the dialog only reloads when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return courses;
    return courses.filter((course) =>
      [course.title, course.description, course.id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    );
  }, [courses, query]);

  const toggle = (course) => {
    if (subscribedIds.has(course.id)) {
      // Unsubscribing deletes the course's chats, so it asks first, exactly
      // like the row menu in the sidebar.
      setPendingCourse(course);
      return;
    }
    subscribeCourse(course);
    notify?.(t("courses.subscribed_to", { title: course.title }));
  };

  const confirmUnsubscribe = async () => {
    if (!pendingCourse || working) return;
    setWorking(true);
    try {
      const metas = await listConversationMetas();
      const chats = (metas || []).filter(
        (meta) =>
          String(meta?.persona?.courseId || "").trim() === pendingCourse.id,
      );
      for (const chat of chats) {
        if (chat?.id) await deleteConversation(chat.id);
      }
      unsubscribeCourse(pendingCourse.id);
      notify?.(t("courses.unsubscribed_from", { title: pendingCourse.title }));
      const openChat = location.pathname.match(/^\/chat\/(.+)$/)?.[1];
      if (openChat && chats.some((chat) => chat.id === openChat)) {
        navigate("/chat/");
      }
      setPendingCourse(null);
    } catch (error) {
      console.error("Failed to unsubscribe course", error);
      toast.notifyError?.(t("folders.error_generic"));
    } finally {
      setWorking(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="courses.subscribe_title"
      maxWidth="max-w-lg"
    >
      <p className="mb-3 text-xs text-base-content/70">
        {t("courses.subscribe_hint")}
      </p>

      {pendingCourse && (
        <div
          role="alertdialog"
          aria-label={t("courses.unsubscribe")}
          data-guide="course-unsubscribe-confirm"
          className="mb-2 rounded-lg border border-error/40 bg-error/5 px-2 py-2 text-[11px] text-base-content/80"
        >
          <p className="flex items-start gap-1.5">
            <TriangleAlert size={13} className="mt-0.5 shrink-0 text-error" />
            <span>
              {t("courses.unsubscribe_warning", {
                title: pendingCourse.title,
              })}
            </span>
          </p>
          <div className="mt-2 flex justify-end gap-1.5">
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => setPendingCourse(null)}
              disabled={working}
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className="btn btn-error btn-xs"
              onClick={() => void confirmUnsubscribe()}
              disabled={working}
            >
              {t("courses.unsubscribe_confirm")}
            </button>
          </div>
        </div>
      )}

      <label className="mb-2 flex items-center gap-2 rounded-lg border border-base-300 px-2">
        <Search size={14} className="shrink-0 text-base-content/40" />
        <input
          className="input input-sm h-9 min-w-0 flex-1 border-0 bg-transparent px-0 focus:outline-none"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("courses.search_placeholder")}
          aria-label={t("courses.search_placeholder")}
        />
      </label>

      {loading ? (
        <p className="px-2 py-4 text-center text-xs text-base-content/50">
          {t("courses.loading")}
        </p>
      ) : error ? (
        <div className="flex items-start gap-1.5 rounded-lg bg-error/10 px-2 py-2 text-[11px] text-error">
          <TriangleAlert size={13} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1 break-words">
            {t("courses.load_error", { error })}
          </span>
          <button
            type="button"
            onClick={() => void load(true)}
            className="shrink-0 rounded px-1 font-semibold underline"
          >
            {t("courses.retry")}
          </button>
        </div>
      ) : visible.length === 0 ? (
        <p className="px-2 py-4 text-center text-xs text-base-content/50">
          {courses.length === 0
            ? t("courses.none_available")
            : t("courses.no_results")}
        </p>
      ) : (
        <ul
          data-guide="course-subscribe-list"
          className="max-h-[52vh] space-y-0.5 overflow-y-auto"
        >
          {visible.map((course) => {
            const subscribed = subscribedIds.has(course.id);
            return (
              <li
                key={course.id}
                className="flex items-center gap-2 rounded-xl px-2 py-2 transition hover:bg-base-200"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-base-200/70">
                  <GraduationCap size={16} className="text-accent" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">
                    {course.title}
                  </span>
                  {course.description && (
                    <span className="mt-0.5 line-clamp-2 block text-[11px] text-base-content/55">
                      {course.description}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => toggle(course)}
                  data-guide="course-subscribe-toggle"
                  className={`btn btn-xs shrink-0 ${
                    subscribed ? "btn-ghost" : "btn-primary"
                  }`}
                  aria-pressed={subscribed}
                >
                  {subscribed ? t("courses.subscribed") : t("courses.subscribe")}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 flex justify-end">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          {t("common.close")}
        </button>
      </div>
    </BaseModal>
  );
}
