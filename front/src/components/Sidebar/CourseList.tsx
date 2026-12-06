import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { Add, Course, OverflowMenuVertical } from "@carbon/icons-react";
import { ChevronDown, Trash2 } from "lucide-react";

import Tooltip from "../Others/Tooltip";
import { SECTION_RHYTHM } from "./sectionSpacing";
import { useModal } from "../../modals/ModalContext";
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
 * Which brands show this section is brand data (`ui.courses`), read by the
 * sidebar (`brandFeatureFlag("courses")`); this component renders only after
 * that gate.
 */
export default function CourseList() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { openModal } = useModal();
  const collapsedTopicIds = useSelector(selectCollapsedTopics) ?? [];
  const collapsed = collapsedTopicIds.includes("__courses__");
  const courses = useCourseSubscriptions();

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
        <span className="text-[11px] font-normal tabular-nums text-base-content/35">
          {courses.length}
        </span>
        <button
          type="button"
          onClick={() => openModal("courseSubscribe")}
          data-guide="courses-add"
          className="flex h-6 w-6 items-center justify-center rounded-md text-base-content/50 transition hover:bg-base-200 hover:text-accent"
          title={t("courses.add")}
          aria-label={t("courses.add")}
        >
          <Add size={15} />
        </button>
      </div>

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
            return (
              <div
                key={course.id}
                className={`group flex items-center gap-1 rounded-xl px-2 py-1 text-base-content transition hover:bg-base-200 ${
                  active ? "bg-base-200 shadow-sm" : ""
                }`}
              >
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
                    <span className="block truncate text-[10px] text-base-content/45">
                      {course.description || t("course.badge")}
                    </span>
                  </span>
                </button>
                <Popover className="relative shrink-0">
                  <PopoverButton
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-base-content/40 transition hover:bg-base-300 hover:text-base-content focus:opacity-100 group-hover:opacity-100 ${
                      window.innerWidth < 1024 ? "opacity-100" : "opacity-0"
                    }`}
                    title={t("courses.options")}
                    aria-label={t("courses.options")}
                  >
                    <OverflowMenuVertical size={16} />
                  </PopoverButton>
                  <PopoverPanel
                    anchor="bottom end"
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
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            unsubscribeCourse(course.id);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-error transition hover:bg-error/10"
                        >
                          <Trash2 size={14} />
                          {t("courses.unsubscribe")}
                        </button>
                      </>
                    )}
                  </PopoverPanel>
                </Popover>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
