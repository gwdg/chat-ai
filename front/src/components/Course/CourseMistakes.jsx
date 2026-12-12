import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ListChecks, RotateCcw, Trash2 } from "lucide-react";

import { useCourseMistakes } from "../../hooks/useCourseMistakes";

/**
 * The learner's personal mistake notebook. It lists the questions answered
 * wrongly in this browser and can start an adaptive retry session with them.
 */
export default function CourseMistakes({ course, onRetry }) {
  const { t } = useTranslation();
  const mistakes = useCourseMistakes(course);
  const byId = useMemo(
    () => new Map((course.questions || []).map((question) => [question.id, question])),
    [course.questions],
  );
  const due = new Set(mistakes.dueIds);
  const questions = mistakes.ids
    .map((id) => byId.get(id))
    .filter(Boolean)
    .sort((a, b) => {
      const aDue = due.has(a.id) ? 0 : 1;
      const bDue = due.has(b.id) ? 0 : 1;
      return aDue - bDue;
    });

  return (
    <div data-guide="course-mistakes" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-base-content">
            <RotateCcw size={14} className="text-accent" aria-hidden="true" />
            {t("course.mistakes.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-base-content/70">
            {t("course.mistakes.description")}
          </p>
        </div>
        {questions.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {mistakes.dueCount > 0 && (
              <button
                type="button"
                className="btn btn-accent btn-sm gap-1"
                onClick={() => onRetry?.(mistakes.dueIds)}
              >
                <ListChecks size={14} aria-hidden="true" />
                {t("course.mistakes.retry_due", { n: mistakes.dueCount })}
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm gap-1"
              onClick={() => onRetry?.(questions.map((question) => question.id))}
            >
              {t("course.mistakes.retry_all", { n: questions.length })}
            </button>
          </div>
        )}
      </div>

      {questions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-base-300 px-4 py-6 text-sm text-base-content/70">
          {t("course.mistakes.empty")}
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {questions.map((question) => {
            const skills = (question.skills || [])
              .map(
                (key) =>
                  (course.skillsDoc?.skills || []).find(
                    (skill) => skill.key === key,
                  )?.name || key,
              )
              .join(", ");
            return (
              <li
                key={question.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-base-300 bg-base-100 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-base-content">
                    {question.question}
                  </p>
                  <p className="mt-0.5 text-[11px] text-base-content/60">
                    {skills || t("course.mistakes.no_skill")}
                    {" · "}
                    {due.has(question.id)
                      ? t("course.mistakes.due_now")
                      : t("course.mistakes.scheduled", {
                          date: new Date(
                            mistakes.entries[question.id]?.due || Date.now(),
                          ).toLocaleDateString(),
                        })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs gap-1"
                    onClick={() => onRetry?.([question.id])}
                  >
                    <ListChecks size={12} aria-hidden="true" />
                    {t("course.mistakes.retry_one")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs gap-1"
                    onClick={() => mistakes.resolve(question.id)}
                  >
                    {t("course.mistakes.resolve")}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {questions.length > 0 && (
        <button
          type="button"
          className="btn btn-ghost btn-xs gap-1 self-start text-error"
          onClick={mistakes.clear}
        >
          <Trash2 size={12} aria-hidden="true" />
          {t("course.mistakes.clear")}
        </button>
      )}
    </div>
  );
}
