import { useTranslation } from "react-i18next";

/**
 * The course coverage card: learning pages per skill, question types and
 * missing explanations. It is shared by the teaching tabs and the analytics
 * overview.
 */
export default function CourseCoverage({ course }) {
  const { t } = useTranslation();
  const stats = course.stats || {};
  return (
    <section className="rounded-xl border border-base-300 bg-base-100 p-4">
      <h3 className="text-sm font-semibold text-base-content">
        {t("course.review.coverage")}
      </h3>
      <ul className="mt-2 flex flex-col gap-1 text-xs leading-relaxed text-base-content/70">
        <li>
          {t("course.review.skills_with_lernseite", {
            with: stats.skillsWithLernseite || 0,
            total: stats.skills || 0,
          })}
        </li>
        <li>
          {t("course.review.questions_by_type", {
            single: stats.byType?.single_choice || 0,
            multiple: stats.byType?.multiple_choice || 0,
            open: stats.byType?.open_end || 0,
          })}
        </li>
        {(stats.withExplanation || 0) === 0 && (stats.questions || 0) > 0 && (
          <li>{t("course.review.no_explanations")}</li>
        )}
      </ul>
    </section>
  );
}
