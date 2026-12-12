import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, Check, ListTodo, Trash2 } from "lucide-react";

import { useCoursePlanner } from "../../hooks/useCoursePlanner";
import { upcomingItems } from "../../utils/coursePlanner";

const dateText = (value) => {
  if (!value) return "";
  const text = String(value);
  const date = /T\d/.test(text) ? new Date(text) : new Date(`${text}T00:00:00`);
  return Number.isNaN(date.getTime()) ? text : date.toLocaleDateString();
};

/**
 * The local course planner: exams, "what's next" actions and a free note
 * across every course. It is the same data the course Meta chat reads and
 * writes, so an entry made here is visible there and the other way round.
 */
export default function CoursePlannerPanel({ courses = [], className = "" }) {
  const { t } = useTranslation();
  const planner = useCoursePlanner();
  const [exam, setExam] = useState({
    courseId: "",
    title: "",
    date: "",
    note: "",
  });
  const [action, setAction] = useState({ courseId: "", text: "", due: "" });

  const items = upcomingItems(planner.planner, courses);
  const courseOptions = (
    <>
      <option value="">{t("course.planner.all_courses")}</option>
      {courses.map((course) => (
        <option key={course.id} value={course.id}>
          {course.title || course.id}
        </option>
      ))}
    </>
  );

  const addExam = () => {
    if (!exam.title.trim() || !exam.date) return;
    planner.addExam(exam);
    setExam({ courseId: exam.courseId, title: "", date: "", note: "" });
  };

  const addAction = () => {
    if (!action.text.trim()) return;
    planner.addNextAction(action);
    setAction({ courseId: action.courseId, text: "", due: "" });
  };

  return (
    <section
      data-guide="course-planner"
      className={`flex min-h-0 flex-col gap-3 overflow-auto rounded-xl border border-base-300 bg-base-100 p-3 ${className}`}
      aria-label={t("course.planner.title")}
    >
      <header>
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-base-content">
          <CalendarDays size={15} className="text-accent" aria-hidden="true" />
          {t("course.planner.title")}
        </h2>
        <p className="mt-0.5 text-[11px] leading-relaxed text-base-content/60">
          {t("course.planner.description")}
        </p>
      </header>

      <label className="form-control">
        <span className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
          {t("course.planner.notes")}
        </span>
        <textarea
          className="textarea textarea-bordered textarea-xs min-h-16"
          value={planner.planner.notes}
          placeholder={t("course.planner.notes_placeholder")}
          onChange={(event) => planner.setNotes(event.target.value)}
        />
      </label>

      <div className="rounded-lg border border-base-300 p-2">
        <h3 className="mb-1.5 text-xs font-semibold text-base-content">
          {t("course.planner.add_exam")}
        </h3>
        <div className="flex flex-col gap-1.5">
          <select
            className="select select-xs"
            value={exam.courseId}
            aria-label={t("course.planner.course")}
            onChange={(event) =>
              setExam((current) => ({ ...current, courseId: event.target.value }))
            }
          >
            {courseOptions}
          </select>
          <div className="flex gap-1.5">
            <input
              className="input input-xs input-bordered min-w-0 flex-1"
              value={exam.title}
              placeholder={t("course.planner.exam_title")}
              aria-label={t("course.planner.exam_title")}
              onChange={(event) =>
                setExam((current) => ({ ...current, title: event.target.value }))
              }
            />
            <input
              type="date"
              className="input input-xs input-bordered"
              value={exam.date}
              aria-label={t("course.planner.date")}
              onChange={(event) =>
                setExam((current) => ({ ...current, date: event.target.value }))
              }
            />
          </div>
          <button
            type="button"
            className="btn btn-accent btn-xs self-end"
            onClick={addExam}
            disabled={!exam.title.trim() || !exam.date}
          >
            {t("course.planner.add")}
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-base-300 p-2">
        <h3 className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-base-content">
          <ListTodo size={13} aria-hidden="true" />
          {t("course.planner.add_action")}
        </h3>
        <div className="flex flex-col gap-1.5">
          <select
            className="select select-xs"
            value={action.courseId}
            aria-label={t("course.planner.course")}
            onChange={(event) =>
              setAction((current) => ({
                ...current,
                courseId: event.target.value,
              }))
            }
          >
            {courseOptions}
          </select>
          <div className="flex gap-1.5">
            <input
              className="input input-xs input-bordered min-w-0 flex-1"
              value={action.text}
              placeholder={t("course.planner.action_text")}
              aria-label={t("course.planner.action_text")}
              onChange={(event) =>
                setAction((current) => ({ ...current, text: event.target.value }))
              }
            />
            <input
              type="date"
              className="input input-xs input-bordered"
              value={action.due}
              aria-label={t("course.planner.due")}
              onChange={(event) =>
                setAction((current) => ({ ...current, due: event.target.value }))
              }
            />
          </div>
          <button
            type="button"
            className="btn btn-accent btn-xs self-end"
            onClick={addAction}
            disabled={!action.text.trim()}
          >
            {t("course.planner.add")}
          </button>
        </div>
      </div>

      <div>
        <h3 className="mb-1.5 text-xs font-semibold text-base-content">
          {t("course.planner.upcoming")}
        </h3>
        {items.length === 0 ? (
          <p className="text-[11px] text-base-content/60">
            {t("course.planner.empty")}
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <li
                key={`${item.kind}-${item.id}`}
                className={`rounded-lg border px-2 py-1.5 text-[11px] ${
                  item.overdue
                    ? "border-error/50 bg-error/5"
                    : "border-base-300"
                }`}
              >
                <div className="flex items-start gap-1.5">
                  {item.kind === "next" && (
                    <button
                      type="button"
                      className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-base-300 text-base-content/40 hover:border-success hover:text-success"
                      aria-label={t("course.planner.mark_done")}
                      title={t("course.planner.mark_done")}
                      onClick={() => planner.toggleNextAction(item.id, true)}
                    >
                      <Check size={11} aria-hidden="true" />
                    </button>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-base-content">
                      {item.kind === "exam"
                        ? t("course.planner.exam_row", { title: item.title })
                        : item.text}
                    </p>
                    <p className="text-base-content/55">
                      {item.courseTitle ? `${item.courseTitle} · ` : ""}
                      {dateText(item.date) || t("course.planner.no_date")}
                      {item.daysLeft !== null && (
                        <>
                          {" · "}
                          {item.overdue
                            ? t("course.planner.overdue", {
                                n: Math.abs(item.daysLeft),
                              })
                            : t("course.planner.days_left", { n: item.daysLeft })}
                        </>
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 text-base-content/40 hover:text-error"
                    aria-label={t("course.planner.remove")}
                    title={t("course.planner.remove")}
                    onClick={() =>
                      item.kind === "exam"
                        ? planner.removeExam(item.id)
                        : planner.removeNextAction(item.id)
                    }
                  >
                    <Trash2 size={12} aria-hidden="true" />
                  </button>
                </div>
                {item.kind === "exam" && item.note && (
                  <p className="mt-1 pl-0 text-base-content/55">{item.note}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
