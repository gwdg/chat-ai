import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Award, RefreshCw } from "lucide-react";

import TopicProgressBar from "./TopicProgressBar";
import { useCourseProgress } from "./CourseProgressContext";
import { topicProgress } from "../../utils/courseProgress";

/**
 * The course page's competence sidebar: one 0-10 level per skill, grouped by
 * topic, with the topic's min-max range beside its name.
 *
 * The levels come from the course-wide `CourseProgressProvider`, so the skills
 * browser and the tree read the same answer instead of making their own calls.
 */
export default function CourseProgressSidebar({ course, onSelectSkill }) {
  const { t } = useTranslation();
  const { status, profile, byKey, reload } = useCourseProgress();

  const groups = useMemo(
    () =>
      (course.groups || [])
        .map((group) => ({
          topic: group.topic,
          skills: group.skills,
          items: group.skills.map((skill) => {
            const row = byKey.get(skill.key);
            return {
              skill: skill.key,
              name: skill.name,
              level: Number(row?.level || 0),
              attempts: Number(row?.attempts || 0),
            };
          }),
          progress: topicProgress(group.skills, byKey),
        }))
        .filter((group) => group.items.length > 0),
    [course.groups, byKey],
  );

  return (
    <aside
      data-guide="course-progress"
      className="hidden h-full min-h-0 w-72 shrink-0 flex-col border-l border-base-300 bg-base-100 xl:flex"
    >
      <header className="flex items-center justify-between gap-2 border-b border-base-300 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Award size={16} className="text-accent" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-base-content">
            {t("course.progress.title")}
          </h2>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-xs btn-square"
          onClick={reload}
          aria-label={t("course.progress.retry")}
          title={t("course.progress.retry")}
          disabled={status === "loading"}
        >
          <RefreshCw size={13} aria-hidden="true" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {status === "consent" && (
          <p className="text-xs leading-relaxed text-base-content/70">
            {t("course.progress.consent_required")}
          </p>
        )}
        {status === "loading" && (
          <div className="flex items-center gap-2 py-4 text-xs text-base-content/70">
            <span className="loading loading-spinner loading-xs" />
            {t("course.progress.loading")}
          </div>
        )}
        {status === "error" && (
          <p className="text-xs leading-relaxed text-error">
            {t("course.progress.load_error")}
          </p>
        )}
        {(status === "ready" || status === "idle") && (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-base-300 bg-base-200/60 px-3 py-2">
              <p className="text-[11px] text-base-content/60">
                {t("course.progress.overall")}
              </p>
              <p className="text-lg font-semibold text-base-content">
                {Number(profile?.overall || 0).toFixed(1)}
                <span className="text-xs font-normal text-base-content/60">/10</span>
              </p>
            </div>
            {groups.map((group) => (
              <section key={group.topic.key} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="min-w-0 flex-1 text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
                    {group.topic.name}
                  </h3>
                  <TopicProgressBar progress={group.progress} />
                </div>
                <ul className="flex flex-col">
                  {group.items.map((row) => (
                    <li
                      key={row.skill}
                      className="border-b border-base-300/60 last:border-b-0"
                      title={row.skill}
                    >
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-2 py-1 text-left hover:text-primary"
                        onClick={() => onSelectSkill?.(row.skill)}
                      >
                        <span className="min-w-0 flex-1 truncate text-[11px] text-base-content/80">
                          {row.name}
                        </span>
                        <span
                          className={`badge badge-xs ${
                            row.level >= 8
                              ? "badge-success badge-outline"
                              : row.level >= 3
                                ? "badge-ghost"
                                : "badge-warning badge-outline"
                          }`}
                        >
                          {row.attempts ? `${row.level.toFixed(1)}/10` : "–"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
