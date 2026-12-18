import { useTranslation } from "react-i18next";
import { Award, RefreshCw, TrendingUp } from "lucide-react";

import { useCourseKnowledge } from "../../hooks/useCourseKnowledge";
import {
  formatKnowledgeGain,
  formatKnowledgeLevel,
  knowledgeHighlights,
  knowledgePracticedRows,
  knowledgeSkillRows,
} from "../../utils/courseKnowledge";
import CourseMasteryChart from "./CourseMasteryChart";
import { QUIZ_TYPE_LABEL_KEY } from "./quizAnswer";

const percent = (value) => `${Math.round(Number(value || 0) * 100)} %`;
const number = (value) => Number(value || 0).toLocaleString();

const EFFECTIVENESS_KEY = {
  effective: "effective",
  weak: "weak",
  mixed: "mixed",
  "few attempts": "few_attempts",
  unseen: "unseen",
};

const effectivenessKey = (label) =>
  EFFECTIVENESS_KEY[String(label || "").toLowerCase()] || "unseen";

const gainTone = (value) => {
  const number = Number(value || 0);
  if (number > 0.05) return "badge-success badge-outline";
  if (number < -0.05) return "badge-error badge-outline";
  return "badge-ghost";
};

/**
 * The knowledge-tracing surface, shared by the learner's Progress tab and the
 * trainer's Knowledge tab.
 *
 * The same service answer has two shapes of interest: the learner sees their
 * trajectory and the skills that moved most, while the trainer sees the cohort
 * aggregate and the question effectiveness. Counts and per-question data are
 * withheld from the learner, and a cohort below five learners keeps only the
 * aggregate counts, mirroring the analytics tab's small-cohort policy.
 */
export default function CourseKnowledgePanel({
  course,
  scope = "learner",
  framed = true,
  onOpenSkill,
}) {
  const { t } = useTranslation();
  const knowledge = useCourseKnowledge(course, { scope });
  const trainer = scope === "course";

  const shell = (content) => (
    <section
      data-guide="course-knowledge"
      className={
        framed
          ? "flex flex-col gap-3 rounded-xl border border-base-300 bg-base-100 p-3"
          : "flex flex-col gap-3"
      }
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-base-content">
            {trainer ? (
              <TrendingUp size={15} className="text-accent" aria-hidden="true" />
            ) : (
              <Award size={15} className="text-accent" aria-hidden="true" />
            )}
            {trainer
              ? t("course.knowledge.title")
              : t("course.knowledge.learner_title")}
          </h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-base-content/60">
            {trainer
              ? t("course.knowledge.subtitle")
              : t("course.knowledge.learner_subtitle")}
          </p>
        </div>
        {knowledge.status === "ready" && (
          <button
            type="button"
            className="btn btn-ghost btn-xs gap-1"
            onClick={knowledge.reload}
            aria-label={t("course.knowledge.retry")}
            title={t("course.knowledge.retry")}
          >
            <RefreshCw size={12} aria-hidden="true" />
            {t("course.knowledge.retry")}
          </button>
        )}
      </header>
      {content}
    </section>
  );

  if (knowledge.status === "consent") {
    return shell(
      <p className="text-xs leading-relaxed text-base-content/70">
        {t("course.knowledge.consent_required")}
      </p>,
    );
  }

  if (knowledge.status === "loading" || knowledge.status === "idle") {
    return shell(
      <div className="flex items-center gap-2 py-4 text-xs text-base-content/70">
        <span className="loading loading-spinner loading-xs" />
        {t("course.knowledge.loading")}
      </div>,
    );
  }

  if (knowledge.status === "unavailable") {
    return shell(
      <p className="rounded-lg border border-base-300 bg-base-200/40 px-3 py-2 text-xs leading-relaxed text-base-content/70">
        {t("course.knowledge.unavailable")}
      </p>,
    );
  }

  if (knowledge.status === "error") {
    return shell(
      <div className="flex flex-col items-start gap-2 rounded-lg border border-error/40 bg-error/5 px-3 py-2">
        <p className="text-xs text-error">{t("course.knowledge.load_error")}</p>
        <p className="break-all text-[11px] text-base-content/60">
          {knowledge.error}
        </p>
        <button
          type="button"
          className="btn btn-ghost btn-xs gap-1"
          onClick={knowledge.reload}
        >
          <RefreshCw size={12} aria-hidden="true" />
          {t("course.knowledge.retry")}
        </button>
      </div>,
    );
  }

  const trace = knowledge.payload;
  const summary = trace.summary;
  const rows = knowledgeSkillRows(trace, course);
  const smallCohort =
    trainer && summary.participants > 0 && summary.participants < 5;
  const highlights = knowledgeHighlights(rows, 3);
  const practised = knowledgePracticedRows(rows, 6);
  const questionById = new Map(
    (course?.questions || []).map((question) => [question.id, question]),
  );
  const questionRows = [...(trace.questions || [])]
    .filter((row) => row.attempts > 0)
    .sort(
      (a, b) =>
        b.attempts - a.attempts ||
        String(a.id).localeCompare(String(b.id)),
    );
  const sortedRows = [...rows].sort(
    (a, b) =>
      (a.attempts > 0 ? 0 : 1) - (b.attempts > 0 ? 0 : 1) ||
      a.position - b.position ||
      a.name.localeCompare(b.name),
  );

  const summaryCards = trainer
    ? [
        {
          key: "participants",
          label: t("course.knowledge.participants"),
          value: number(summary.participants),
        },
        {
          key: "attempts",
          label: t("course.knowledge.attempts"),
          value: number(summary.attempts),
          hint: `${t("course.knowledge.correct_rate")}: ${percent(
            summary.correctRate,
          )}`,
        },
        {
          key: "final",
          label: t("course.knowledge.average_final"),
          value: formatKnowledgeLevel(summary.averageFinalLevel),
          suffix: "/10",
        },
        {
          key: "gain",
          label: t("course.knowledge.average_gain"),
          value: formatKnowledgeGain(summary.averageGainLevel),
          suffix: "/10",
        },
      ]
    : [
        {
          key: "attempts",
          label: t("course.knowledge.attempts"),
          value: number(summary.attempts),
          hint: `${t("course.knowledge.correct_rate")}: ${percent(
            summary.correctRate,
          )}`,
        },
        {
          key: "final",
          label: t("course.knowledge.average_final"),
          value: formatKnowledgeLevel(summary.averageFinalLevel),
          suffix: "/10",
        },
        {
          key: "gain",
          label: t("course.knowledge.average_gain"),
          value: formatKnowledgeGain(summary.averageGainLevel),
          suffix: "/10",
        },
        {
          key: "skills",
          label: t("course.knowledge.skills_practiced"),
          value: number(summary.skillsPracticed),
          suffix: summary.skillsTotal ? `/${summary.skillsTotal}` : "",
        },
      ];

  return shell(
    <>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <article
            key={card.key}
            className="rounded-xl border border-base-300 bg-base-200/30 p-3"
          >
            <p className="text-[11px] text-base-content/60">{card.label}</p>
            <p className="mt-1 text-xl font-semibold text-base-content">
              {card.value}
              {card.suffix && (
                <span className="text-xs font-normal text-base-content/60">
                  {card.suffix}
                </span>
              )}
            </p>
            {card.hint && (
              <p className="text-[11px] text-base-content/60">{card.hint}</p>
            )}
          </article>
        ))}
      </div>

      {smallCohort && (
        <p className="rounded-lg border border-warning/40 bg-warning/5 px-3 py-2 text-xs leading-relaxed text-base-content/80">
          {t("course.knowledge.small_cohort")}
        </p>
      )}

      {trainer && summary.model.fittedSkills === 0 && (
        <p className="rounded-lg border border-base-300 bg-base-200/40 px-3 py-2 text-[11px] leading-relaxed text-base-content/70">
          {t("course.knowledge.model_defaults")}
        </p>
      )}

      {!smallCohort && trace.curves.overall.length > 0 && (
        <section
          data-guide="course-knowledge-curve"
          className="rounded-xl border border-base-300 bg-base-100 p-3"
        >
          <h3 className="text-sm font-semibold text-base-content">
            {t("course.knowledge.overall_curve")}
          </h3>
          <p className="text-[11px] text-base-content/60">
            {t("course.knowledge.overall_curve_description")}
          </p>
          <CourseMasteryChart
            points={trace.curves.overall}
            className="mt-2"
          />
        </section>
      )}

      {!trainer && (highlights.improved.length > 0 || highlights.attention.length > 0) && (
        <section
          data-guide="course-knowledge-highlights"
          className="grid gap-2 md:grid-cols-2"
        >
          {highlights.improved.length > 0 && (
            <div className="rounded-xl border border-success/30 bg-success/5 p-3">
              <h3 className="text-xs font-semibold text-base-content">
                {t("course.knowledge.most_improved")}
              </h3>
              <ul className="mt-1.5 flex flex-col gap-1">
                {highlights.improved.map((row) => (
                  <li key={row.key}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 text-left text-xs text-base-content/80 hover:text-primary"
                      onClick={() => onOpenSkill?.(row.key)}
                    >
                      <span className="min-w-0 flex-1 truncate">{row.name}</span>
                      <span className="badge badge-xs badge-success badge-outline">
                        {formatKnowledgeGain(row.gainLevel)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {highlights.attention.length > 0 && (
            <div className="rounded-xl border border-warning/40 bg-warning/5 p-3">
              <h3 className="text-xs font-semibold text-base-content">
                {t("course.knowledge.needs_attention")}
              </h3>
              <ul className="mt-1.5 flex flex-col gap-1">
                {highlights.attention.map((row) => (
                  <li key={row.key}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 text-left text-xs text-base-content/80 hover:text-primary"
                      onClick={() => onOpenSkill?.(row.key)}
                    >
                      <span className="min-w-0 flex-1 truncate">{row.name}</span>
                      <span className="badge badge-xs badge-ghost">
                        {formatKnowledgeLevel(row.finalLevel)}/10
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {trainer && !smallCohort && practised.length > 0 && (
        <section className="rounded-xl border border-base-300 bg-base-100 p-3">
          <h3 className="text-sm font-semibold text-base-content">
            {t("course.knowledge.most_practiced")}
          </h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {practised.map((row) => (
              <article
                key={row.key}
                className="rounded-lg border border-base-300 bg-base-200/30 p-2"
              >
                <h4 className="truncate text-xs font-medium text-base-content">
                  {row.name}
                </h4>
                <p className="text-[11px] text-base-content/60">
                  {t("course.knowledge.skill_curve_meta", {
                    learners: row.learners,
                    attempts: row.attempts,
                    gain: formatKnowledgeGain(row.gainLevel),
                  })}
                </p>
                <CourseMasteryChart points={row.curve} compact className="mt-1" />
              </article>
            ))}
          </div>
        </section>
      )}

      <section
        data-guide="course-knowledge-skills"
        className="rounded-xl border border-base-300 bg-base-100"
      >
        <header className="border-b border-base-300 px-3 py-2">
          <h3 className="text-sm font-semibold text-base-content">
            {t("course.knowledge.skills_title")}
          </h3>
          <p className="text-[11px] text-base-content/60">
            {t("course.knowledge.skills_description")}
          </p>
        </header>
        <div className="max-h-80 overflow-auto px-3">
          <table className="table table-xs">
            <thead className="sticky top-0 bg-base-200">
              <tr>
                <th>{t("course.knowledge.skill")}</th>
                {trainer && (
                  <th className="text-right">{t("course.knowledge.learners")}</th>
                )}
                <th className="text-right">{t("course.knowledge.attempts")}</th>
                <th className="text-right">{t("course.knowledge.initial")}</th>
                <th className="text-right">{t("course.knowledge.final")}</th>
                <th className="text-right">{t("course.knowledge.gain")}</th>
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row) => (
                <tr key={row.key} className="hover:bg-base-200/60">
                  <td>
                    <span className="text-xs font-medium text-base-content">
                      {row.name}
                    </span>
                    {row.topic && (
                      <span className="block text-[11px] text-base-content/60">
                        {row.topic}
                      </span>
                    )}
                  </td>
                  {trainer && (
                    <td className="text-right">{number(row.learners)}</td>
                  )}
                  <td className="text-right">{number(row.attempts)}</td>
                  <td className="text-right">
                    {formatKnowledgeLevel(row.initialLevel)}
                  </td>
                  <td className="text-right">
                    {formatKnowledgeLevel(row.finalLevel)}
                  </td>
                  <td className="text-right">
                    {row.attempts > 0 ? (
                      <span className={`badge badge-xs ${gainTone(row.gainLevel)}`}>
                        {formatKnowledgeGain(row.gainLevel)}
                      </span>
                    ) : (
                      <span className="text-[11px] text-base-content/50">
                        {t("course.knowledge.not_started")}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {trainer && !smallCohort && (
        <section
          data-guide="course-knowledge-questions"
          className="rounded-xl border border-base-300 bg-base-100"
        >
          <header className="border-b border-base-300 px-3 py-2">
            <h3 className="text-sm font-semibold text-base-content">
              {t("course.knowledge.questions_title")}
            </h3>
            <p className="text-[11px] text-base-content/60">
              {t("course.knowledge.questions_description")}
            </p>
          </header>
          <div className="max-h-80 overflow-auto px-3">
            <table className="table table-xs">
              <thead className="sticky top-0 bg-base-200">
                <tr>
                  <th>{t("course.knowledge.question")}</th>
                  <th>{t("course.knowledge.type")}</th>
                  <th className="text-right">{t("course.knowledge.attempts")}</th>
                  <th className="text-right">
                    {t("course.knowledge.correct_rate")}
                  </th>
                  <th className="text-right">
                    {t("course.knowledge.question_gain")}
                  </th>
                  <th>{t("course.knowledge.effectiveness")}</th>
                </tr>
              </thead>
              <tbody>
                {questionRows.map((row) => {
                  const question = questionById.get(row.id);
                  return (
                    <tr key={row.id} className="hover:bg-base-200/60">
                      <td className="max-w-[24rem] break-words text-xs">
                        {question?.question || row.id}
                      </td>
                      <td className="text-[11px] text-base-content/70">
                        {question?.type
                          ? t(
                              QUIZ_TYPE_LABEL_KEY[question.type] ||
                                "course.quiz.type_open",
                            )
                          : "—"}
                      </td>
                      <td className="text-right">{number(row.attempts)}</td>
                      <td className="text-right">
                        {row.correctRate === null
                          ? "—"
                          : percent(row.correctRate)}
                      </td>
                      <td className="text-right">
                        {row.averageGain === null
                          ? "—"
                          : row.averageGain.toFixed(3)}
                      </td>
                      <td>
                        <span
                          className={`badge badge-xs ${
                            row.effectiveness === "effective"
                              ? "badge-success badge-outline"
                              : row.effectiveness === "weak"
                                ? "badge-error badge-outline"
                                : "badge-ghost"
                          }`}
                        >
                          {t(
                            `course.knowledge.effectiveness_${effectivenessKey(
                              row.effectiveness,
                            )}`,
                          )}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {questionRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-6 text-center text-xs text-base-content/60"
                    >
                      {t("course.knowledge.no_questions")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {trainer && rows.some((row) => row.bkt) && (
        <details className="rounded-xl border border-base-300 bg-base-100 px-3 py-2">
          <summary className="cursor-pointer text-xs font-semibold text-base-content">
            {t("course.knowledge.bkt_title")}
          </summary>
          <p className="mt-1 text-[11px] text-base-content/60">
            {t("course.knowledge.bkt_description")}
          </p>
          <div className="mt-1 overflow-auto">
            <table className="table table-xs">
              <thead>
                <tr>
                  <th>{t("course.knowledge.skill")}</th>
                  <th className="text-right">{t("course.knowledge.bkt_prior")}</th>
                  <th className="text-right">{t("course.knowledge.bkt_learn")}</th>
                  <th className="text-right">{t("course.knowledge.bkt_guess")}</th>
                  <th className="text-right">{t("course.knowledge.bkt_slip")}</th>
                  <th className="text-right">
                    {t("course.knowledge.bkt_observations")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows
                  .filter((row) => row.bkt)
                  .map((row) => (
                    <tr key={row.key}>
                      <td className="text-xs">{row.name}</td>
                      <td className="text-right">
                        {formatKnowledgeLevel(row.bkt.prior)}
                      </td>
                      <td className="text-right">
                        {formatKnowledgeLevel(row.bkt.learn)}
                      </td>
                      <td className="text-right">
                        {formatKnowledgeLevel(row.bkt.guess)}
                      </td>
                      <td className="text-right">
                        {formatKnowledgeLevel(row.bkt.slip)}
                      </td>
                      <td className="text-right">
                        {number(row.bkt.observations)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      <p className="text-[11px] leading-relaxed text-base-content/60">
        {trainer
          ? t("course.knowledge.model_note")
          : t("course.knowledge.learner_note")}
      </p>
    </>
  );
}
