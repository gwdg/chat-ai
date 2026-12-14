import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Download } from "lucide-react";

import {
  countQuestionsBySkill,
  skillKeysWithLernseite,
} from "../../utils/gaiaContent";
import { downloadText } from "../../utils/download";

const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

/** Skills that still need a learning page or a quiz question. */
export default function CourseContentGaps({ course }) {
  const { t } = useTranslation();
  const rows = useMemo(() => {
    const skills = course.skillsDoc?.skills || [];
    const pages = skillKeysWithLernseite(course.lernseiten);
    const counts = countQuestionsBySkill(course.questions);
    return skills.map((skill) => ({
      key: skill.key,
      name: skill.name,
      topic:
        (course.groups || []).find(
          (group) => group.topic.key === skill.topicKey,
        )?.topic.name || skill.topicKey,
      missingPage: !pages.has(skill.key),
      missingQuestions: !(counts.get(skill.key) > 0),
    }));
  }, [course]);

  const gaps = rows.filter((row) => row.missingPage || row.missingQuestions);
  const missingPages = gaps.filter((row) => row.missingPage).length;
  const missingQuestions = gaps.filter((row) => row.missingQuestions).length;

  const exportCsv = () => {
    const header = "skill,topic,learning_page,questions";
    const lines = gaps.map((row) =>
      [
        csvCell(row.name),
        csvCell(row.topic),
        csvCell(row.missingPage ? "missing" : "present"),
        csvCell(row.missingQuestions ? "missing" : "present"),
      ].join(","),
    );
    downloadText(
      [header, ...lines].join("\n"),
      "text/csv;charset=utf-8",
      "course-content-gaps.csv",
    );
  };

  return (
    <section
      data-guide="course-content-gaps"
      className="rounded-xl border border-base-300 bg-base-100 p-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-base-content">
            {t("course.gaps.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-base-content/70">
            {t("course.gaps.description", {
              pages: missingPages,
              questions: missingQuestions,
            })}
          </p>
        </div>
        {gaps.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-xs gap-1"
            onClick={exportCsv}
          >
            <Download size={12} aria-hidden="true" />
            {t("course.gaps.export")}
          </button>
        )}
      </div>
      {gaps.length === 0 ? (
        <p className="mt-2 text-xs text-base-content/60">
          {t("course.gaps.none")}
        </p>
      ) : (
        <ul className="mt-2 flex max-h-48 flex-col gap-1 overflow-auto">
          {gaps.slice(0, 20).map((row) => (
            <li
              key={row.key}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-base-300 bg-base-100 px-2.5 py-1.5 text-xs"
            >
              <span className="min-w-0">
                <span className="font-medium text-base-content">{row.name}</span>
                <span className="ml-1.5 text-[11px] text-base-content/60">
                  {row.topic}
                </span>
              </span>
              <span className="flex flex-wrap gap-1">
                {row.missingPage && (
                  <span className="badge badge-warning badge-outline badge-xs">
                    {t("course.gaps.page")}
                  </span>
                )}
                {row.missingQuestions && (
                  <span className="badge badge-warning badge-outline badge-xs">
                    {t("course.gaps.questions")}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
