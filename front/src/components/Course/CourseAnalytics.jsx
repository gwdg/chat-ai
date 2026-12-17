import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Award, RefreshCw, Search, Users } from "lucide-react";

import { getCourseStatistics, setQuestionReview } from "../../apis/saiaGaia";
import CourseContentGaps from "./CourseContentGaps";
import { downloadText } from "../../utils/download";
import CourseCoverage from "./CourseCoverage";
import { QUIZ_TYPE_LABEL_KEY } from "./quizAnswer";

const QUALITY_ORDER = ["too_hard", "too_easy", "insufficient", "good"];

const percent = (value) => `${Math.round(Number(value || 0) * 100)} %`;
const number = (value) => Number(value || 0).toLocaleString();
const level = (value) => Number(value || 0).toFixed(1);
const wilson = (correct, attempts) => {
  if (!attempts) return null;
  const z = 1.96;
  const p = correct / attempts;
  const denominator = 1 + (z * z) / attempts;
  const centre = p + (z * z) / (2 * attempts);
  const margin =
    z * Math.sqrt((p * (1 - p)) / attempts + (z * z) / (4 * attempts * attempts));
  return [
    Math.max(0, (centre - margin) / denominator),
    Math.min(1, (centre + margin) / denominator),
  ];
};

const dateText = (seconds) =>
  seconds ? new Date(Number(seconds) * 1000).toLocaleDateString() : "—";

/**
 * The teaching view's analytics: aggregate participation, scoring and question
 * quality from saia-gaia. No learner identity is stored or returned by the
 * service; everything here is a course-level aggregate.
 *
 * The question table is the navigation tool: a trainer filters by quality,
 * skill or text, opens a question with its answers and explanation, and can
 * jump into the practice view for that question's skill.
 */
export default function CourseAnalytics({
  course,
  onPracticeSkill,
  section = "all",
}) {
  const { t } = useTranslation();
  const [state, setState] = useState({
    status: "loading",
    stats: null,
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);
  const [quality, setQuality] = useState("all");
  const [skillFilter, setSkillFilter] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("quality");
  const [selectedId, setSelectedId] = useState("");
  const [review, setReview] = useState({ status: "open", note: "" });
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewSaved, setReviewSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading", stats: null, error: null });
    getCourseStatistics(course.id)
      .then((stats) => {
        if (!cancelled) setState({ status: "ready", stats, error: null });
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            status: "error",
            stats: null,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [course.id, reloadKey]);

  const skillByKey = useMemo(
    () =>
      new Map(
        (course.skillsDoc?.skills || []).map((skill) => [skill.key, skill]),
      ),
    [course.skillsDoc],
  );
  const questionById = useMemo(
    () => new Map((course.questions || []).map((question) => [question.id, question])),
    [course.questions],
  );

  const skills = useMemo(
    () =>
      [...(state.stats?.skills || [])]
        .map((row) => ({
          ...row,
          name: skillByKey.get(row.skill)?.name || row.skill,
        }))
        .sort(
          (a, b) =>
            Number(a.average_level || 0) - Number(b.average_level || 0) ||
            a.name.localeCompare(b.name),
        ),
    [state.stats, skillByKey],
  );

  const questions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = (state.stats?.questions || [])
      .map((row) => ({
        ...row,
        data: questionById.get(row.question) || null,
        skillNames: (row.skills || []).map(
          (key) => skillByKey.get(key)?.name || key,
        ),
      }))
      .filter((row) => {
        if (quality !== "all" && row.quality !== quality) return false;
        if (skillFilter && !(row.skills || []).includes(skillFilter)) return false;
        if (!needle) return true;
        return [row.question, ...(row.skillNames || []), row.data?.question]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      });
    const byQuality = (row) => QUALITY_ORDER.indexOf(row.quality);
    rows.sort((a, b) => {
      if (sort === "correct") {
        return (
          Number(a.correct_rate || 0) - Number(b.correct_rate || 0) ||
          Number(b.attempts || 0) - Number(a.attempts || 0)
        );
      }
      if (sort === "attempts") {
        return (
          Number(b.attempts || 0) - Number(a.attempts || 0) ||
          Number(b.served || 0) - Number(a.served || 0)
        );
      }
      return (
        byQuality(a) - byQuality(b) ||
        Number(a.correct_rate || 0) - Number(b.correct_rate || 0) ||
        Number(b.attempts || 0) - Number(a.attempts || 0)
      );
    });
    return rows;
  }, [state.stats, questionById, skillByKey, quality, skillFilter, query, sort]);

  const selected = useMemo(
    () => questions.find((row) => row.question === selectedId) || null,
    [questions, selectedId],
  );

  const distractor = useMemo(() => {
    if (!selected) return null;
    const correct = new Set(selected.data?.correct || []);
    let top = null;
    for (const row of selected.selections || []) {
      const index = Number(row.index);
      if (correct.has(index)) continue;
      if (!top || Number(row.count) > Number(top.count)) {
        top = { index, count: Number(row.count) };
      }
    }
    if (!top || top.count <= 0 || !selected.attempts) return null;
    return {
      ...top,
      letter: String.fromCharCode(65 + top.index),
      percent: top.count / selected.attempts,
    };
  }, [selected]);

  useEffect(() => {
    setReview({
      status: selected?.review?.status || "open",
      note: selected?.review?.note || "",
    });
    setReviewSaved(false);
  }, [selectedId, selected?.review?.status, selected?.review?.note]);

  const learningUsage = useMemo(() => {
    const recorded = state.stats?.materials || [];
    const rows = (course.lernseiten || []).map((entry) => {
      const row = recorded.find(
        (item) => item.kind === "lernseite" && item.item === entry.url,
      );
      return {
        kind: "lernseite",
        item: entry.url,
        title: entry.title || entry.url,
        skill: entry.skill || "",
        views: Number(row?.views || 0),
        completed: Number(row?.completed || 0),
        completers: Number(row?.completers || 0),
        learners: Number(row?.learners || 0),
        last_viewed: row?.last_viewed ?? null,
      };
    });
    for (const row of recorded) {
      if (row.kind !== "material") continue;
      rows.push({
        kind: "material",
        item: row.item,
        title: row.item,
        skill: row.skill || "",
        views: Number(row.views || 0),
        completed: Number(row.completed || 0),
        completers: Number(row.completers || 0),
        learners: Number(row.learners || 0),
        last_viewed: row.last_viewed ?? null,
      });
    }
    return rows;
  }, [course.lernseiten, state.stats]);

  const correlationRows = useMemo(
    () =>
      [...skills]
        .filter(
          (row) => Number(row.attempts || 0) > 0 || Number(row.material_views || 0) > 0,
        )
        .sort(
          (a, b) =>
            Number(a.path_position || 999) - Number(b.path_position || 999) ||
            String(a.name).localeCompare(String(b.name)),
        ),
    [skills],
  );

  const saveReview = async () => {
    if (!selected || reviewSaving) return;
    setReviewSaving(true);
    try {
      const saved = await setQuestionReview(course.id, {
        question: selected.question,
        status: review.status,
        note: review.note,
      });
      setState((current) => ({
        ...current,
        stats: current.stats
          ? {
              ...current.stats,
              questions: (current.stats.questions || []).map((row) =>
                row.question === selected.question
                  ? { ...row, review: saved }
                  : row,
              ),
            }
          : current.stats,
      }));
      setReviewSaved(true);
    } catch {
      // Keep the draft; the service is optional.
    } finally {
      setReviewSaving(false);
    }
  };

  const topicRows = useMemo(() => {
    const rows = skills;
    return (course.groups || [])
      .map((group) => {
        const keys = new Set(group.skills.map((skill) => skill.key));
        const items = rows.filter((row) => keys.has(row.skill));
        if (!items.length) return null;
        const attempts = items.reduce((sum, row) => sum + Number(row.attempts || 0), 0);
        const correct = items.reduce((sum, row) => sum + Number(row.correct || 0), 0);
        const levels = items
          .filter((row) => Number(row.attempts || 0) > 0)
          .map((row) => Number(row.average_level || 0));
        const materialViews = items.reduce(
          (sum, row) => sum + Number(row.material_views || 0),
          0,
        );
        return {
          key: group.topic.key,
          name: group.topic.name,
          skills: items.length,
          attempts,
          correct,
          correctRate: attempts ? correct / attempts : 0,
          averageLevel: levels.length
            ? levels.reduce((sum, value) => sum + value, 0) / levels.length
            : 0,
          materialViews,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.averageLevel - b.averageLevel);
  }, [course.groups, skills]);

  const exportAnalyticsCsv = () => {
    const header = "skill,topic,attempts,correct,correct_rate,average_level,material_views,material_learners";
    const lines = skills.map((row) =>
      [
        row.name,
        row.topicKey || "",
        row.attempts,
        row.correct,
        row.correct_rate,
        row.average_level,
        row.material_views,
        row.material_learners,
      ]
        .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
        .join(","),
    );
    downloadText(
      [header, ...lines].join("\n"),
      "text/csv;charset=utf-8",
      "course-analytics.csv",
    );
  };

  const stats = state.stats;
  const all = section === "all";
  const smallCohort = Number(stats?.participants || 0) < 5;
  const showQuestions = all || section === "questions";
  const showLearning = all || section === "learning";
  const maxBand = Math.max(1, ...(stats?.score_bands || []).map((band) => band.students));

  if (state.status === "loading") {
    return (
      <div className="flex items-center justify-center rounded-xl border border-base-300 py-12">
        <span className="loading loading-spinner loading-md" />
        <span className="sr-only">{t("course.analytics.loading")}</span>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex flex-col items-start gap-2 rounded-xl border border-error/40 bg-error/5 px-4 py-3">
        <p className="text-sm text-error">{t("course.analytics.load_error")}</p>
        <p className="break-all text-xs text-base-content/60">{state.error}</p>
        <button
          type="button"
          className="btn btn-ghost btn-xs gap-1"
          onClick={() => setReloadKey((value) => value + 1)}
        >
          <RefreshCw size={12} aria-hidden="true" />
          {t("course.analytics.retry")}
        </button>
      </div>
    );
  }

  return (
    <div data-guide="course-analytics" className="flex flex-col gap-4">
      {all && (
        <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-relaxed text-base-content/70">
          {t("course.analytics.description")}
        </p>
        <button
          type="button"
          className="btn btn-ghost btn-xs"
          onClick={exportAnalyticsCsv}
        >
          {t("course.analytics.export_csv")}
        </button>
      </div>
      {Number(stats?.participants || 0) < 5 && (
        <p className="rounded-lg border border-warning/40 bg-warning/5 px-3 py-2 text-xs leading-relaxed text-base-content/80">
          {t("course.analytics.small_cohort")}
        </p>
      )}

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-xl border border-base-300 bg-base-100 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-base-content/60">
            <Users size={12} aria-hidden="true" />
            {t("course.analytics.participants")}
          </p>
          <p className="mt-1 text-xl font-semibold text-base-content">
            {number(stats.participants)}
          </p>
        </article>
        <article className="rounded-xl border border-base-300 bg-base-100 p-3">
          <p className="text-[11px] text-base-content/60">
            {t("course.analytics.attempts")}
          </p>
          <p className="mt-1 text-xl font-semibold text-base-content">
            {number(stats.attempts)}
          </p>
          <p className="text-[11px] text-base-content/60">
            {t("course.analytics.correct_rate")}: {percent(stats.correct_rate)}
          </p>
        </article>
        <article className="rounded-xl border border-base-300 bg-base-100 p-3">
          <p className="flex items-center gap-1.5 text-[11px] text-base-content/60">
            <Award size={12} aria-hidden="true" />
            {t("course.analytics.average_level")}
          </p>
          <p className="mt-1 text-xl font-semibold text-base-content">
            {level(stats.average_level)}
            <span className="text-xs font-normal text-base-content/60">/10</span>
          </p>
        </article>
        <article className="rounded-xl border border-base-300 bg-base-100 p-3">
          <p className="text-[11px] text-base-content/60">
            {t("course.analytics.score_bands")}
          </p>
          <div className="mt-1 flex flex-col gap-1">
            {(stats.score_bands || []).map((band) => (
              <div
                key={`${band.min}-${band.max}`}
                className="flex items-center gap-2 text-[11px] text-base-content/70"
              >
                <span className="w-14 shrink-0">
                  {t("course.analytics.band", { min: band.min, max: band.max })}
                </span>
                <span className="h-1.5 min-w-0 flex-1 rounded-full bg-base-300">
                  <span
                    className="block h-1.5 rounded-full bg-primary/60"
                    style={{ width: `${(band.students / maxBand) * 100}%` }}
                  />
                </span>
                <span className="w-6 shrink-0 text-right">{band.students}</span>
              </div>
            ))}
            {!stats.score_bands?.length && (
              <span className="text-[11px] text-base-content/60">
                {t("course.analytics.no_participants")}
              </span>
            )}
          </div>
        </article>
      </div>

      <CourseCoverage course={course} />
      <CourseContentGaps course={course} />

      <section className="rounded-xl border border-base-300 bg-base-100">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 px-3 py-2">
          <div>
            <h3 className="text-sm font-semibold text-base-content">
              {t("course.analytics.skills_title")}
            </h3>
            <p className="text-[11px] text-base-content/60">
              {t("course.analytics.skills_description")}
            </p>
          </div>
          {skillFilter && (
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => setSkillFilter("")}
            >
              {t("course.analytics.clear_filter")}
            </button>
          )}
        </header>
        <div className="max-h-64 overflow-auto">
          <table className="table table-xs">
            <thead className="sticky top-0 bg-base-200">
              <tr>
                <th>{t("course.analytics.skill")}</th>
                <th className="text-right">{t("course.analytics.students")}</th>
                <th className="text-right">{t("course.analytics.attempts")}</th>
                <th className="text-right">{t("course.analytics.correct_rate")}</th>
                <th className="text-right">
                  {t("course.analytics.average_level")}
                </th>
              </tr>
            </thead>
            <tbody>
              {skills.map((row) => {
                const active = skillFilter === row.skill;
                return (
                  <tr
                    key={row.skill}
                    className={active ? "bg-primary/5" : "hover:bg-base-200/60"}
                  >
                    <td>
                      <button
                        type="button"
                        className="text-left text-xs font-medium text-base-content hover:text-primary"
                        onClick={() =>
                          setSkillFilter(active ? "" : row.skill)
                        }
                        title={t("course.analytics.filter_skill", {
                          name: row.name,
                        })}
                      >
                        {row.name}
                      </button>
                    </td>
                    <td className="text-right">{number(row.students)}</td>
                    <td className="text-right">{number(row.attempts)}</td>
                    <td className="text-right">
                      {row.attempts ? percent(row.correct_rate) : "—"}
                    </td>
                    <td className="text-right">
                      {row.attempts ? level(row.average_level) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section
        data-guide="course-topic-heatmap"
        className="rounded-xl border border-base-300 bg-base-100"
      >
        <header className="border-b border-base-300 px-3 py-2">
          <h3 className="text-sm font-semibold text-base-content">
            {t("course.analytics.heatmap_title")}
          </h3>
          <p className="text-[11px] text-base-content/60">
            {t("course.analytics.heatmap_description")}
          </p>
        </header>
        <div className="max-h-64 overflow-auto px-3">
          <table className="table table-xs">
            <thead className="sticky top-0 bg-base-200">
              <tr>
                <th>{t("course.analytics.skill")}</th>
                <th className="text-right">{t("course.analytics.skills")}</th>
                <th className="text-right">{t("course.analytics.average_level")}</th>
                <th className="text-right">{t("course.analytics.correct_rate")}</th>
                <th className="text-right">{t("course.analytics.material_views_short")}</th>
              </tr>
            </thead>
            <tbody>
              {topicRows.map((row) => {
                const tone =
                  row.averageLevel >= 8
                    ? "bg-success/10"
                    : row.averageLevel >= 4
                      ? "bg-warning/10"
                      : row.attempts
                        ? "bg-error/10"
                        : "";
                return (
                  <tr key={row.key} className={tone}>
                    <td className="text-xs">{row.name}</td>
                    <td className="text-right">{row.skills}</td>
                    <td className="text-right">
                      {row.attempts ? `${row.averageLevel.toFixed(1)}/10` : "—"}
                    </td>
                    <td className="text-right">
                      {row.attempts ? `${Math.round(row.correctRate * 100)} %` : "—"}
                    </td>
                    <td className="text-right">{row.materialViews}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}

      {showLearning && (
        <section
          data-guide="course-material-usage"
          className="flex flex-col gap-2 rounded-xl border border-base-300 bg-base-100"
        >
          <header className="border-b border-base-300 px-3 py-2">
            <h3 className="text-sm font-semibold text-base-content">
              {t("course.analytics.material_usage_title")}
            </h3>
            <p className="text-[11px] text-base-content/60">
              {t("course.analytics.material_usage_description")}
            </p>
          </header>
          <div className="max-h-80 overflow-auto px-3">
            <table className="table table-xs">
              <thead className="sticky top-0 bg-base-200">
                <tr>
                  <th>{t("course.analytics.material_item")}</th>
                  <th>{t("course.analytics.material_kind")}</th>
                  <th>{t("course.analytics.skill")}</th>
                  <th className="text-right">{t("course.analytics.views")}</th>
                  <th className="text-right">{t("course.analytics.completed")}</th>
                  <th className="text-right">{t("course.analytics.learners")}</th>
                  <th>{t("course.analytics.last_viewed")}</th>
                </tr>
              </thead>
              <tbody>
                {learningUsage.map((row) => (
                  <tr key={`${row.kind}:${row.item}:${row.skill}`}>
                    <td className="max-w-[24rem] break-words text-xs">
                      {row.title}
                    </td>
                    <td className="text-[11px] text-base-content/70">
                      {t(`course.analytics.material_kind_${row.kind}`)}
                    </td>
                    <td className="text-[11px] text-base-content/70">
                      {skillByKey.get(row.skill)?.name || row.skill || "—"}
                    </td>
                    <td className="text-right">{number(row.views)}</td>
                    <td className="text-right">{number(row.completed)}</td>
                    <td className="text-right">{number(row.learners)}</td>
                    <td className="text-[11px] text-base-content/70">
                      {dateText(row.last_viewed)}
                    </td>
                  </tr>
                ))}
                {learningUsage.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-6 text-center text-xs text-base-content/60"
                    >
                      {t("course.analytics.no_usage")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showQuestions && (
      <section className="flex flex-col gap-2 rounded-xl border border-base-300 bg-base-100">
        <header className="flex flex-wrap items-end justify-between gap-2 border-b border-base-300 px-3 py-2">
          <div>
            <h3 className="text-sm font-semibold text-base-content">
              {t("course.analytics.questions_title")}
            </h3>
            <p className="text-[11px] text-base-content/60">
              {t("course.analytics.questions_description")}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="form-control">
              <span className="mb-1 text-[10px] text-base-content/60">
                {t("course.analytics.quality_filter")}
              </span>
              <select
                className="select select-xs"
                value={quality}
                onChange={(event) => setQuality(event.target.value)}
              >
                <option value="all">{t("course.analytics.quality_all")}</option>
                {QUALITY_ORDER.map((key) => (
                  <option key={key} value={key}>
                    {t(`course.analytics.quality_${key}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-control">
              <span className="mb-1 text-[10px] text-base-content/60">
                {t("course.analytics.sort")}
              </span>
              <select
                className="select select-xs"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="quality">
                  {t("course.analytics.sort_quality")}
                </option>
                <option value="attempts">
                  {t("course.analytics.sort_attempts")}
                </option>
                <option value="correct">
                  {t("course.analytics.sort_correct")}
                </option>
              </select>
            </label>
          </div>
        </header>

        <div className="px-3">
          <label className="input input-xs flex w-full items-center gap-2">
            <Search size={12} aria-hidden="true" />
            <input
              type="search"
              className="grow"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("course.analytics.search_questions")}
              aria-label={t("course.analytics.search_questions")}
            />
          </label>
        </div>

        <div className="max-h-80 overflow-auto px-3">
          <table className="table table-xs">
            <thead className="sticky top-0 bg-base-200">
              <tr>
                <th>{t("course.analytics.question")}</th>
                <th>{t("course.analytics.skill")}</th>
                <th className="text-right">{t("course.analytics.served")}</th>
                <th className="text-right">{t("course.analytics.attempts")}</th>
                <th className="text-right">{t("course.analytics.correct_rate")}</th>
                <th>{t("course.analytics.quality")}</th>
              </tr>
            </thead>
            <tbody>
              {questions.map((row) => (
                <tr
                  key={row.question}
                  className={
                    row.question === selectedId
                      ? "bg-primary/5"
                      : "hover:bg-base-200/60"
                  }
                >
                  <td className="max-w-[28rem]">
                    <button
                      type="button"
                      className="line-clamp-2 text-left text-xs text-base-content hover:text-primary"
                      onClick={() =>
                        setSelectedId(
                          row.question === selectedId ? "" : row.question,
                        )
                      }
                      title={row.data?.question || row.question}
                    >
                      {row.data?.question || row.question}
                    </button>
                  </td>
                  <td className="text-[11px] text-base-content/70">
                    {row.skillNames.slice(0, 2).join(", ")}
                    {row.skillNames.length > 2 ? " …" : ""}
                  </td>
                  <td className="text-right">{number(row.served)}</td>
                  <td className="text-right">{number(row.attempts)}</td>
                  <td className="text-right">
                    {row.attempts ? (
                      <span
                        title={(() => {
                          const interval = wilson(row.correct, row.attempts);
                          return interval
                            ? `95 % CI ${Math.round(interval[0] * 100)}–${Math.round(interval[1] * 100)} %`
                            : "";
                        })()}
                      >
                        {percent(row.correct_rate)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <span
                      className={`badge badge-xs ${
                        row.quality === "good"
                          ? "badge-success badge-outline"
                          : row.quality === "too_easy"
                            ? "badge-warning badge-outline"
                            : row.quality === "too_hard"
                              ? "badge-error badge-outline"
                              : "badge-ghost"
                      }`}
                    >
                      {t(`course.analytics.quality_${row.quality}`)}
                    </span>
                  </td>
                </tr>
              ))}
              {questions.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-xs text-base-content/60">
                    {t("course.analytics.no_questions")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {selected && (
          <article className="mx-3 mb-3 flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="badge badge-ghost badge-sm">
                {t(
                  QUIZ_TYPE_LABEL_KEY[selected.data?.type] ||
                    "course.quiz.type_single",
                )}
              </span>
              <span className="badge badge-ghost badge-sm">
                {t("course.analytics.served_attempts", {
                  served: number(selected.served),
                  attempts: number(selected.attempts),
                })}
              </span>
              <span className="badge badge-ghost badge-sm">
                {t("course.analytics.correct_rate")}:{" "}
                {selected.attempts ? percent(selected.correct_rate) : "—"}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-xs ml-auto"
                onClick={() => setSelectedId("")}
              >
                {t("course.analytics.close")}
              </button>
            </div>
            <p className="text-sm font-medium leading-relaxed text-base-content">
              {selected.data?.question || selected.question}
            </p>
            {(selected.data?.answers || []).length > 0 && (
              <>
                {selected.attempts > 0 && (
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
                    {t("course.analytics.answer_distribution")}
                  </p>
                )}
                <ul className="flex flex-col gap-1">
                  {selected.data.answers.map((answer, index) => {
                    const correct = (selected.data.correct || []).includes(index);
                    const chosen = (selected.selections || []).find(
                      (row) => Number(row.index) === index,
                    );
                    const count = Number(chosen?.count || 0);
                    const share = selected.attempts
                      ? count / selected.attempts
                      : 0;
                    return (
                      <li
                        key={index}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs leading-relaxed ${
                          correct
                            ? "border-success/50 bg-success/10 text-base-content"
                            : "border-base-300 bg-base-100 text-base-content/80"
                        }`}
                      >
                        <span className="mr-1.5 text-base-content/50">
                          {String.fromCharCode(65 + index)}
                        </span>
                        {answer}
                        {correct && (
                          <span className="ml-1.5 text-[10px] font-semibold text-success">
                            {t("course.analytics.correct_answer")}
                          </span>
                        )}
                        {selected.attempts > 0 && (
                          <span className="mt-1 flex items-center gap-2 text-[10px] text-base-content/60">
                            <span className="h-1 w-16 overflow-hidden rounded-full bg-base-300">
                              <span
                                className="block h-1 rounded-full bg-primary/60"
                                style={{
                                  width: `${Math.min(100, share * 100)}%`,
                                }}
                              />
                            </span>
                            {t("course.analytics.selected_share", {
                              count,
                              percent: Math.round(share * 100),
                            })}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            {distractor && (
              <p className="rounded-lg bg-warning/10 px-2.5 py-1.5 text-xs leading-relaxed text-warning">
                {t("course.analytics.distractor_hint", {
                  letter: distractor.letter,
                  percent: Math.round(distractor.percent * 100),
                })}
              </p>
            )}
            {selected.data?.explanation && (
              <p className="rounded-lg border border-base-300 bg-base-100 px-2.5 py-1.5 text-xs leading-relaxed text-base-content/80">
                {selected.data.explanation}
              </p>
            )}
            <div className="rounded-lg border border-base-300 bg-base-100 p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
                  {t("course.analytics.review_label")}
                  <select
                    className="select select-xs ml-1"
                    value={review.status}
                    onChange={(event) =>
                      setReview((current) => ({
                        ...current,
                        status: event.target.value,
                      }))
                    }
                  >
                    {["open", "ok", "rewrite", "retire"].map((status) => (
                      <option key={status} value={status}>
                        {t(`course.analytics.review_${status}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="btn btn-primary btn-xs ml-auto"
                  onClick={() => void saveReview()}
                  disabled={reviewSaving}
                >
                  {t("course.analytics.review_save")}
                </button>
                {reviewSaved && (
                  <span className="text-[10px] text-success">
                    {t("course.analytics.review_saved")}
                  </span>
                )}
              </div>
              <textarea
                className="textarea textarea-bordered mt-2 min-h-16 w-full text-xs"
                value={review.note}
                onChange={(event) =>
                  setReview((current) => ({
                    ...current,
                    note: event.target.value,
                  }))
                }
                placeholder={t("course.analytics.review_note")}
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(selected.skills || []).map((key) => (
                <button
                  key={key}
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => setSkillFilter(key)}
                >
                  {skillByKey.get(key)?.name || key}
                </button>
              ))}
              {onPracticeSkill && (selected.skills || []).length > 0 && (
                <button
                  type="button"
                  className="btn btn-primary btn-xs ml-auto"
                  onClick={() => onPracticeSkill(selected.skills[0])}
                >
                  {t("course.analytics.practice_skill")}
                </button>
              )}
            </div>
          </article>
        )}
      </section>
      )}

      {all && !smallCohort && (
        <section
          data-guide="course-outcome-correlation"
          className="flex flex-col gap-2 rounded-xl border border-base-300 bg-base-100"
        >
          <header className="flex flex-wrap items-end justify-between gap-2 border-b border-base-300 px-3 py-2">
            <div>
              <h3 className="text-sm font-semibold text-base-content">
                {t("course.analytics.correlation_title")}
              </h3>
              <p className="text-[11px] text-base-content/60">
                {t("course.analytics.correlation_description")}
              </p>
            </div>
            <span className="badge badge-ghost badge-sm">
              {stats.material_outcome_correlation != null
                ? t("course.analytics.correlation_value", {
                    value: Number(
                      stats.material_outcome_correlation,
                    ).toFixed(2),
                  })
                : t("course.analytics.correlation_not_enough")}
            </span>
          </header>
          <div className="max-h-80 overflow-auto px-3">
            <table className="table table-xs">
              <thead className="sticky top-0 bg-base-200">
                <tr>
                  <th>{t("course.analytics.skill")}</th>
                  <th className="text-right">
                    {t("course.analytics.path_position")}
                  </th>
                  <th className="text-right">
                    {t("course.analytics.material_views_short")}
                  </th>
                  <th className="text-right">
                    {t("course.analytics.attempts")}
                  </th>
                  <th className="text-right">
                    {t("course.analytics.correct_rate")}
                  </th>
                  <th className="text-right">
                    {t("course.analytics.viewer_rate")}
                  </th>
                  <th className="text-right">
                    {t("course.analytics.non_viewer_rate")}
                  </th>
                  <th className="text-right">{t("course.analytics.lift")}</th>
                </tr>
              </thead>
              <tbody>
                {correlationRows.map((row) => (
                  <tr key={row.skill}>
                    <td className="text-xs">{row.name}</td>
                    <td className="text-right">
                      {row.path_position ?? "—"}
                    </td>
                    <td className="text-right">
                      {number(row.material_views)} / {number(row.material_learners)}
                    </td>
                    <td className="text-right">{number(row.attempts)}</td>
                    <td className="text-right">
                      {row.attempts ? percent(row.correct_rate) : "—"}
                    </td>
                    <td className="text-right">
                      {row.viewer_attempts
                        ? percent(row.viewer_correct_rate)
                        : "—"}
                    </td>
                    <td className="text-right">
                      {row.non_viewer_attempts
                        ? percent(row.non_viewer_correct_rate)
                        : "—"}
                    </td>
                    <td className="text-right">
                      {row.viewer_lift != null
                        ? `${row.viewer_lift >= 0 ? "+" : ""}${Math.round(
                            row.viewer_lift * 100,
                          )} pp`
                        : "—"}
                    </td>
                  </tr>
                ))}
                {correlationRows.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-6 text-center text-xs text-base-content/60"
                    >
                      {t("course.analytics.no_usage")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
