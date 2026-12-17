import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, RefreshCw } from "lucide-react";

import SandboxedHtmlPreview from "../Others/SandboxedHtmlPreview";
import { getCourseStatistics } from "../../apis/saiaGaia";
import { loadCourseDocument } from "../../utils/courseCatalog";

const dateText = (seconds) =>
  seconds ? new Date(Number(seconds) * 1000).toLocaleDateString() : "—";

/**
 * The teaching view of a course's learning pages: one row per page with how
 * often it was opened, and the page itself in the pane beside it when a row is
 * selected. Usage comes from the aggregate course statistics; a missing
 * service only removes the numbers, not the preview.
 */
export default function CourseLearningPageReview({ course }) {
  const { t } = useTranslation();
  const [stats, setStats] = useState({ status: "loading", materials: [] });
  const [selectedUrl, setSelectedUrl] = useState("");
  const [doc, setDoc] = useState({ status: "idle", html: "", error: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStats({ status: "loading", materials: [] });
    getCourseStatistics(course.id)
      .then((data) => {
        if (!cancelled) {
          setStats({ status: "ready", materials: data.materials || [] });
        }
      })
      .catch(() => {
        if (!cancelled) setStats({ status: "error", materials: [] });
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

  const pages = useMemo(
    () =>
      (course.lernseiten || []).map((entry) => {
        const row = stats.materials.find(
          (item) => item.kind === "lernseite" && item.item === entry.url,
        );
        return {
          ...entry,
          views: Number(row?.views || 0),
          completed: Number(row?.completed || 0),
          learners: Number(row?.learners || 0),
          last_viewed: row?.last_viewed ?? null,
        };
      }),
    [course.lernseiten, stats.materials],
  );

  const materialRows = useMemo(
    () => stats.materials.filter((item) => item.kind === "material"),
    [stats.materials],
  );

  const selected = pages.find((page) => page.url === selectedUrl) || null;

  useEffect(() => {
    if (!selectedUrl) {
      setDoc({ status: "idle", html: "", error: null });
      return undefined;
    }
    let cancelled = false;
    setDoc({ status: "loading", html: "", error: null });
    loadCourseDocument(selectedUrl)
      .then((html) => {
        if (!cancelled) setDoc({ status: "ready", html, error: null });
      })
      .catch((error) => {
        if (!cancelled) {
          setDoc({
            status: "error",
            html: "",
            error: error instanceof Error ? error.message : String(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedUrl, reloadKey]);

  return (
    <div data-guide="course-learning-page-review" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-base-content">
            <BookOpen size={14} className="text-accent" aria-hidden="true" />
            {t("course.learning_review.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-base-content/70">
            {t("course.learning_review.description")}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-xs gap-1"
          onClick={() => setReloadKey((value) => value + 1)}
          disabled={stats.status === "loading"}
        >
          <RefreshCw size={12} aria-hidden="true" />
          {t("course.material.retry")}
        </button>
      </div>

      <div className="flex min-h-0 flex-col gap-3">
        <section className="min-w-0 rounded-xl border border-base-300 bg-base-100">
          {stats.status === "error" && (
            <p className="border-b border-base-300 px-3 py-2 text-[11px] text-base-content/60">
              {t("course.learning_review.stats_unavailable")}
            </p>
          )}
          <div className="max-h-[70vh] overflow-auto">
            <table className="table table-xs">
              <thead className="sticky top-0 bg-base-200">
                <tr>
                  <th>{t("course.learning_review.page")}</th>
                  <th>{t("course.analytics.skill")}</th>
                  <th className="text-right">{t("course.analytics.views")}</th>
                  <th className="text-right">
                    {t("course.analytics.completed")}
                  </th>
                  <th className="text-right">
                    {t("course.analytics.learners")}
                  </th>
                  <th>{t("course.analytics.last_viewed")}</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((page) => (
                  <tr
                    key={page.url}
                    className={
                      page.url === selectedUrl
                        ? "bg-primary/5"
                        : "hover:bg-base-200/60"
                    }
                  >
                    <td>
                      <button
                        type="button"
                        className="text-left text-xs font-medium text-base-content hover:text-primary"
                        onClick={() =>
                          setSelectedUrl(
                            page.url === selectedUrl ? "" : page.url,
                          )
                        }
                      >
                        {page.title}
                      </button>
                    </td>
                    <td className="text-[11px] text-base-content/70">
                      {skillByKey.get(page.skill)?.name || page.skill || "—"}
                    </td>
                    <td className="text-right">{page.views}</td>
                    <td className="text-right">{page.completed}</td>
                    <td className="text-right">{page.learners}</td>
                    <td className="text-[11px] text-base-content/70">
                      {dateText(page.last_viewed)}
                    </td>
                  </tr>
                ))}
                {pages.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-6 text-center text-xs text-base-content/60"
                    >
                      {t("course.lernseiten.empty")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {materialRows.length > 0 && (
            <div className="border-t border-base-300 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
                {t("course.learning_review.material_usage")}
              </p>
              <ul className="mt-1 flex flex-col gap-0.5">
                {materialRows.map((row) => (
                  <li
                    key={`${row.item}:${row.skill}`}
                    className="flex items-center justify-between gap-2 text-[11px] text-base-content/70"
                  >
                    <span className="min-w-0 truncate" title={row.item}>
                      {row.item}
                    </span>
                    <span className="shrink-0">
                      {t("course.learning_review.views_learners", {
                        views: row.views,
                        learners: row.learners,
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="flex min-h-[50vh] min-w-0 flex-col rounded-xl border border-base-300 bg-base-100 p-2">
          {!selectedUrl ? (
            <p className="m-auto max-w-sm text-center text-sm text-base-content/60">
              {t("course.learning_review.preview_hint")}
            </p>
          ) : doc.status === "loading" ? (
            <div className="flex flex-1 items-center justify-center">
              <span className="loading loading-spinner loading-md" />
              <span className="sr-only">{t("course.lernseiten.loading")}</span>
            </div>
          ) : doc.status === "error" ? (
            <div className="flex flex-1 flex-col items-start gap-2 p-3">
              <p className="text-sm text-error">
                {t("course.lernseiten.load_error")}
              </p>
              <p className="break-all text-xs text-base-content/60">
                {doc.error}
              </p>
            </div>
          ) : (
            <SandboxedHtmlPreview
              key={selectedUrl}
              content={doc.html}
              title={selected?.title || selectedUrl}
              relaxedByDefault
              showModeToggle={false}
              heightClass="min-h-[50vh]"
            />
          )}
        </section>
      </div>
    </div>
  );
}
