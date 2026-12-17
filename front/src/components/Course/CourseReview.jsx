import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import SandboxedHtmlPreview from "../Others/SandboxedHtmlPreview";
import CourseAnalytics from "./CourseAnalytics";
import CourseCoverage from "./CourseCoverage";
import CourseLearningPageReview from "./CourseLearningPageReview";
import { loadCourseDocument } from "../../utils/courseCatalog";

/**
 * The lecturer view. Skills embeds the course's own review page with the
 * solutions; Quiz shows the aggregate question usage and only the selected
 * question's details; Learning pages shows usage and previews the clicked page;
 * Analytics is the overview.
 */
export default function CourseReview({
  course,
  tab = "analytics",
  onPracticeSkill,
}) {
  const { t } = useTranslation();
  const url = tab === "skills" ? course.overviews.skills : "";
  const [doc, setDoc] = useState({ status: "idle", html: "", error: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!url) {
      setDoc({ status: "missing", html: "", error: null });
      return undefined;
    }
    let cancelled = false;
    setDoc({ status: "loading", html: "", error: null });
    loadCourseDocument(url)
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
  }, [url, reloadKey]);

  if (tab === "analytics") {
    return <CourseAnalytics course={course} onPracticeSkill={onPracticeSkill} />;
  }

  if (tab === "lernseiten") {
    return <CourseLearningPageReview course={course} />;
  }

  if (tab === "quiz") {
    return (
      <div data-guide="course-review" className="flex flex-col gap-4">
        <p className="rounded-xl border border-warning/40 bg-warning/5 px-3 py-2 text-xs leading-relaxed text-base-content/80">
          {t("course.review.description")}
        </p>
        <CourseCoverage course={course} />
        <CourseAnalytics
          course={course}
          section="questions"
          onPracticeSkill={onPracticeSkill}
        />
      </div>
    );
  }

  return (
    <div data-guide="course-review" className="flex flex-col gap-4">
      <p className="rounded-xl border border-warning/40 bg-warning/5 px-3 py-2 text-xs leading-relaxed text-base-content/80">
        {t("course.review.description")}
      </p>

      <CourseCoverage course={course} />

      {doc.status === "missing" && (
        <p className="text-sm text-base-content/70">{t("course.review.missing")}</p>
      )}

      {doc.status === "loading" && (
        <div className="flex items-center justify-center rounded-xl border border-base-300 py-12">
          <span className="loading loading-spinner loading-md" />
          <span className="sr-only">{t("course.review.loading")}</span>
        </div>
      )}

      {doc.status === "error" && (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-error/40 bg-error/5 px-4 py-3">
          <p className="text-sm text-error">{t("course.review.load_error")}</p>
          <p className="break-all text-xs text-base-content/60">{doc.error}</p>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            {t("course.retry")}
          </button>
        </div>
      )}

      {doc.status === "ready" && (
        <SandboxedHtmlPreview
          key={url}
          content={doc.html}
          title={t("course.tab_skills")}
          relaxedByDefault
          showModeToggle={false}
        />
      )}
    </div>
  );
}
