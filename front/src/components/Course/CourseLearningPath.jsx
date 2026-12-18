import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, FileText, ListChecks, MessageSquare, Sparkles } from "lucide-react";

import { questionsForSkill } from "../../utils/gaiaContent";
import { workedExamplesForSkill } from "../../utils/workedExamples";
import { buildLearningPlan } from "../../utils/courseProgress";
import { useCoursePlan } from "../../hooks/useCoursePlan";
import { useCourseProgress } from "./CourseProgressContext";

const INTENTS = ["auto", "new", "strengthen", "weak", "focus"];

const REASON_KEY = {
  new: "reason_new",
  review_due: "reason_review_due",
  weak: "reason_weak",
  practice: "reason_practice",
  prerequisite: "reason_prerequisite",
  chosen: "reason_chosen",
};

/**
 * “What should I learn next?” — the automatic mix, new material, due/weak
 * practice, or a skill the learner explicitly picks. The plan is computed from
 * the prerequisite graph and the current levels, so a weak prerequisite comes
 * before the skill that needs it.
 */
export default function CourseLearningPath({
  course,
  focusSkill = "",
  onOpenLernseite,
  onQuizSkill,
  onChatSkill,
  onSelectSkill,
  onOpenMaterial,
  onOpenWorkedExample,
}) {
  const { t } = useTranslation();
  const { status, byKey, profile } = useCourseProgress();
  const { plan: studyPlan, update: updateStudyPlan, markSession } =
    useCoursePlan(course);
  const [intent, setIntent] = useState(focusSkill ? "focus" : "auto");
  const [focus, setFocus] = useState(focusSkill || studyPlan.focusSkill);

  useEffect(() => {
    if (!focusSkill) return;
    setFocus(focusSkill);
    setIntent("focus");
  }, [focusSkill]);

  const plan = useMemo(
    () =>
      buildLearningPlan({
        course,
        byKey,
        intent,
        focusKey: focus,
      }),
    [course, byKey, intent, focus],
  );

  const daysToGoal = studyPlan.goalDate
    ? Math.ceil(
        (new Date(`${studyPlan.goalDate}T23:59:59`).getTime() - Date.now()) /
          86400000,
      )
    : null;

  const learningPageFor = (skillKey) =>
    (course.lernseiten || []).find((entry) => entry.skill === skillKey) || null;
  const questionCount = (skillKey) =>
    questionsForSkill(course.questions, skillKey).length;
  const workedExampleFor = (skillKey) =>
    workedExamplesForSkill(course.workedExamples, skillKey)[0] || null;

  if (status === "consent") {
    return (
      <div
        data-guide="course-learning-path"
        className="rounded-xl border border-dashed border-base-300 px-4 py-6 text-sm text-base-content/70"
      >
        {t("course.progress.consent_required")}
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center rounded-xl border border-base-300 py-12">
        <span className="loading loading-spinner loading-md" />
        <span className="sr-only">{t("course.progress.loading")}</span>
      </div>
    );
  }

  if (status === "error") {
    return (
      <p data-guide="course-learning-path" className="text-sm text-error">
        {t("course.progress.load_error")}
      </p>
    );
  }

  return (
    <div data-guide="course-learning-path" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-base-content">
            <Sparkles size={14} className="text-accent" aria-hidden="true" />
            {t("course.path.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-base-content/70">
            {t("course.path.description")}
          </p>
        </div>
        {profile?.overall !== undefined && (
          <span className="badge badge-ghost badge-sm">
            {t("course.progress.overall")}:{" "}
            {Number(profile.overall || 0).toFixed(1)}/10
          </span>
        )}
      </div>

      <section
        data-guide="course-study-plan"
        className="rounded-xl border border-base-300 bg-base-100 p-3"
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="form-control">
            <span className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-base-content/70">
              {t("course.plan.goal")}
            </span>
            <input
              type="date"
              className="input input-xs input-bordered"
              value={studyPlan.goalDate}
              onChange={(event) =>
                updateStudyPlan({ goalDate: event.target.value })
              }
            />
          </label>
          <label className="form-control">
            <span className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-base-content/70">
              {t("course.plan.weekly")}
            </span>
            <select
              className="select select-xs"
              value={studyPlan.weeklySessions}
              onChange={(event) =>
                updateStudyPlan({ weeklySessions: Number(event.target.value) })
              }
            >
              {[1, 2, 3, 4, 5, 6, 7].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          {daysToGoal !== null && (
            <span className="badge badge-ghost badge-sm">
              {daysToGoal >= 0
                ? t("course.plan.days_left", { n: daysToGoal })
                : t("course.plan.goal_passed")}
            </span>
          )}
          {(studyPlan.lastSessionAt || focus) && (
            <button
              type="button"
              className="btn btn-accent btn-sm gap-1"
              onClick={() => {
                markSession();
                onQuizSkill?.(studyPlan.focusSkill || focus || "");
              }}
            >
              {t("course.plan.continue")}
            </button>
          )}
        </div>
        {studyPlan.lastSessionAt && (
          <p className="mt-2 text-[11px] text-base-content/60">
            {t("course.plan.last_session", {
              date: new Date(studyPlan.lastSessionAt).toLocaleDateString(),
            })}
          </p>
        )}
      </section>

      <div
        className="join flex-wrap"
        role="group"
        aria-label={t("course.path.intent_label")}
      >
        {INTENTS.map((value) => (
          <button
            key={value}
            type="button"
            className={`btn btn-sm join-item ${
              intent === value ? "btn-active" : "btn-ghost"
            }`}
            aria-pressed={intent === value}
            onClick={() => setIntent(value)}
          >
            {t(`course.path.intent_${value}`)}
          </button>
        ))}
      </div>

      {intent === "focus" && (
        <label className="form-control w-full max-w-md">
          <span className="mb-1 text-xs font-medium text-base-content/70">
            {t("course.path.choose_skill")}
          </span>
          <select
            className="select select-sm select-bordered w-full"
            value={focus}
            onChange={(event) => {
              const value = event.target.value;
              setFocus(value);
              updateStudyPlan({ focusSkill: value });
            }}
          >
            <option value="">{t("course.path.choose_skill_empty")}</option>
            {(course.groups || []).map((group) => (
              <optgroup key={group.topic.key} label={group.topic.name}>
                {group.skills.map((skill) => (
                  <option key={skill.key} value={skill.key}>
                    {skill.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}

      {plan.length === 0 ? (
        <p className="rounded-xl border border-dashed border-base-300 px-4 py-6 text-sm text-base-content/70">
          {t("course.path.empty")}
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {plan.map((entry, index) => {
            const page = learningPageFor(entry.skill.key);
            const count = questionCount(entry.skill.key);
            const workedExample = workedExampleFor(entry.skill.key);
            const level = Number(entry.row?.level || 0);
            return (
              <li
                key={entry.skill.key}
                className="rounded-xl border border-base-300 bg-base-100 p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-base-content">
                      <span className="mr-1.5 text-base-content/70">
                        {index + 1}.
                      </span>
                      {entry.skill.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-base-content/60">
                      {t(`course.path.${REASON_KEY[entry.reason] || "reason_practice"}`, {
                        topic:
                          course.groups.find(
                            (group) =>
                              group.topic.key === entry.skill.topicKey,
                          )?.topic.name || entry.skill.topicKey,
                      })}
                    </p>
                  </div>
                  <span className="badge badge-ghost badge-sm">
                    {entry.row?.attempts
                      ? `${level.toFixed(1)}/10`
                      : t("course.progress.not_started")}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {page && (
                    <button
                      type="button"
                      className="btn btn-accent btn-xs gap-1"
                      onClick={() => onOpenLernseite?.(page)}
                    >
                      <BookOpen size={13} aria-hidden="true" />
                      {t("course.path.start")}
                    </button>
                  )}
                  {count > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs gap-1"
                      onClick={() => onQuizSkill?.(entry.skill)}
                    >
                      <ListChecks size={13} aria-hidden="true" />
                      {t("course.skills.quiz")}
                    </button>
                  )}
                  {workedExample && onOpenWorkedExample && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs gap-1"
                      onClick={() => onOpenWorkedExample(workedExample)}
                    >
                      <FileText size={13} aria-hidden="true" />
                      {t("course.worked_examples.short")}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs gap-1"
                    onClick={() => onSelectSkill?.(entry.skill.key)}
                  >
                    {t("course.path.details")}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs gap-1"
                    onClick={() => onChatSkill?.(entry.skill)}
                  >
                    <MessageSquare size={13} aria-hidden="true" />
                    {t("course.skills.chat")}
                  </button>
                  {!page && count === 0 && onOpenMaterial && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={onOpenMaterial}
                    >
                      {t("course.skill_detail.all_material")}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
