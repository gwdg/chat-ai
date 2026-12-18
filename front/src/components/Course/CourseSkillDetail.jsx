import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BookOpen,
  FileText,
  ListChecks,
  Loader2,
  MessageSquare,
  X,
} from "lucide-react";

import { useFilePreview } from "../../context/FilePreviewContext";
import { useToast } from "../../hooks/useToast";
import { questionsForSkill } from "../../utils/gaiaContent";
import { workedExamplesForSkill } from "../../utils/workedExamples";
import { loadCourseMaterialFiles, materialMatchesSkill } from "../../utils/courseMaterials";
import { topicProgress } from "../../utils/courseProgress";
import {
  formatKnowledgeGain,
  formatKnowledgeLevel,
  knowledgeSkillRows,
} from "../../utils/courseKnowledge";
import { useCourseKnowledge } from "../../hooks/useCourseKnowledge";
import { useCourseProgress } from "./CourseProgressContext";
import CourseMasteryChart from "./CourseMasteryChart";
import TopicProgressBar from "./TopicProgressBar";

const messageOf = (error) =>
  error instanceof Error ? error.message : String(error);

/**
 * One skill's materials and next actions, shared by the skills browser and the
 * skill tree. It pulls the level from the page-wide progress provider, lists
 * every learning page that names the skill, offers the filtered practice quiz,
 * and shows the course material whose tags point at the skill's topic.
 */
export default function CourseSkillDetail({
  course,
  skillKey,
  framed = true,
  onClose,
  onOpenLernseite,
  onQuizSkill,
  onChatSkill,
  onOpenMaterial,
  onOpenWorkedExample,
  onFocusSkill,
  onViewMaterial,
}) {
  const { t } = useTranslation();
  const { status, byKey } = useCourseProgress();
  const knowledge = useCourseKnowledge(course, { scope: "learner" });
  const { openFilePreview } = useFilePreview();
  const { notifyError } = useToast();
  const [material, setMaterial] = useState({
    status: "loading",
    files: [],
    error: null,
  });
  const [opening, setOpening] = useState("");

  const skill = useMemo(
    () =>
      (course.skillsDoc?.skills || []).find((entry) => entry.key === skillKey) ||
      null,
    [course.skillsDoc, skillKey],
  );
  const group = useMemo(
    () =>
      (course.groups || []).find(
        (entry) => entry.topic.key === skill?.topicKey,
      ) || null,
    [course.groups, skill],
  );
  const progress = useMemo(
    () => (group ? topicProgress(group.skills, byKey) : null),
    [group, byKey],
  );
  const traceRow = useMemo(() => {
    if (!knowledge.payload) return null;
    return (
      knowledgeSkillRows(knowledge.payload, course).find(
        (entry) => entry.key === skillKey,
      ) || null
    );
  }, [knowledge.payload, course, skillKey]);
  const skillCurve = knowledge.payload?.curves?.skills?.[skillKey] || [];
  const row = skill ? byKey.get(skill.key) : null;
  const learningPages = useMemo(
    () => (course.lernseiten || []).filter((entry) => entry.skill === skillKey),
    [course.lernseiten, skillKey],
  );
  const questionCount = useMemo(
    () => questionsForSkill(course.questions, skillKey).length,
    [course.questions, skillKey],
  );
  const workedExamples = useMemo(
    () => workedExamplesForSkill(course.workedExamples, skillKey),
    [course.workedExamples, skillKey],
  );

  useEffect(() => {
    let cancelled = false;
    setMaterial({ status: "loading", files: [], error: null });
    loadCourseMaterialFiles(course)
      .then((files) => {
        if (!cancelled) setMaterial({ status: "ready", files, error: null });
      })
      .catch((error) => {
        if (!cancelled) {
          setMaterial({
            status: "error",
            files: [],
            error: messageOf(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [course]);

  const matchedFiles = useMemo(
    () =>
      material.files
        .filter((file) => materialMatchesSkill(file, skill))
        .slice(0, 12),
    [material.files, skill],
  );

  if (!skill) return null;

  const previewFile = async (file) => {
    const key = `${file.collection}\u0000${file.name}`;
    if (opening) return;
    setOpening(key);
    onViewMaterial?.(file, skill.key);
    try {
      const { openArcanaDocumentPreview } = await import(
        "../../utils/arcanaDocumentPreview"
      );
      await openArcanaDocumentPreview({
        document: { collection: file.collection, filename: file.name },
        openFilePreview,
      });
    } catch (error) {
      notifyError(
        t("course.material.preview_error", { reason: messageOf(error) }),
      );
    } finally {
      setOpening("");
    }
  };

  return (
    <section
      data-guide="course-skill-detail"
      className={
        framed
          ? "flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3"
          : "flex flex-col gap-3"
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-base-content">
            {skill.name}
          </h3>
          <p className="mt-0.5 text-[11px] text-base-content/60">
            {group?.topic.name || skill.topicKey}
            {skill.concept ? ` · ${skill.concept}` : ""}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            className="btn btn-ghost btn-xs btn-square"
            onClick={onClose}
            aria-label={t("course.tree.clear")}
            title={t("course.tree.clear")}
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {skill.description && (
        <p className="text-xs leading-relaxed text-base-content/70">
          {skill.description}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="badge badge-ghost badge-sm">
          {status === "ready" || status === "idle"
            ? row?.attempts
              ? `${Number(row.level).toFixed(1)}/10`
              : t("course.progress.not_started")
            : t("course.skills.level_unavailable")}
        </span>
        {progress && <TopicProgressBar progress={progress} />}
        {questionCount > 0 && (
          <span className="badge badge-ghost badge-sm">
            {t("course.skills.questions", { n: questionCount })}
          </span>
        )}
        {skill.prerequisiteSkills.length > 0 && (
          <span
            className="badge badge-ghost badge-sm max-w-full"
            title={skill.prerequisiteSkills
              .map((entry) => entry.name)
              .join(", ")}
          >
            {t("course.skills.needs", {
              names: skill.prerequisiteSkills.map((entry) => entry.name).join(", "),
            })}
          </span>
        )}
      </div>

      {traceRow?.attempts > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`badge badge-sm ${
              Number(traceRow.gainLevel || 0) > 0.05
                ? "badge-success badge-outline"
                : Number(traceRow.gainLevel || 0) < -0.05
                  ? "badge-error badge-outline"
                  : "badge-ghost"
            }`}
          >
            {t("course.knowledge.gain")} {formatKnowledgeGain(traceRow.gainLevel)}
          </span>
          <span className="text-[11px] text-base-content/60">
            {t("course.skill_detail.trace_levels", {
              initial: formatKnowledgeLevel(traceRow.initialLevel),
              final: formatKnowledgeLevel(traceRow.finalLevel),
            })}
          </span>
          {skillCurve.length > 1 && (
            <details className="w-full">
              <summary className="cursor-pointer text-[11px] text-base-content/60 hover:text-primary">
                {t("course.skill_detail.trace_curve")}
              </summary>
              <CourseMasteryChart points={skillCurve} compact className="mt-1" />
            </details>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {onOpenLernseite &&
          learningPages.map((entry) => (
          <button
            key={entry.url}
            type="button"
            className="btn btn-ghost btn-xs gap-1"
            onClick={() => onOpenLernseite?.(entry)}
          >
            <BookOpen size={13} aria-hidden="true" />
            {entry.title}
          </button>
        ))}
        {onQuizSkill && questionCount > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-xs gap-1"
            onClick={() => onQuizSkill(skill)}
          >
            <ListChecks size={13} aria-hidden="true" />
            {t("course.skills.quiz")}
          </button>
        )}
        {onOpenWorkedExample &&
          workedExamples.map((example) => (
            <button
              key={example.id}
              type="button"
              className="btn btn-ghost btn-xs gap-1"
              onClick={() => onOpenWorkedExample(example)}
            >
              <FileText size={13} aria-hidden="true" />
              {example.title}
            </button>
          ))}
        {onChatSkill && (
          <button
            type="button"
            className="btn btn-ghost btn-xs gap-1"
            onClick={() => onChatSkill(skill)}
          >
            <MessageSquare size={13} aria-hidden="true" />
            {t("course.skills.chat")}
          </button>
        )}
        {onFocusSkill && (
          <button
            type="button"
            className="btn btn-primary btn-xs gap-1"
            onClick={() => onFocusSkill(skill)}
          >
            {t("course.skill_detail.focus")}
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-base-content/70">
            {t("course.skill_detail.material_title")}
          </p>
          {onOpenMaterial && (
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={onOpenMaterial}
            >
              {t("course.skill_detail.all_material")}
            </button>
          )}
        </div>
        {material.status === "loading" && (
          <p className="flex items-center gap-1.5 text-[11px] text-base-content/60">
            <Loader2 size={12} className="animate-spin" aria-hidden="true" />
            {t("course.skill_detail.material_loading")}
          </p>
        )}
        {material.status === "error" && (
          <p className="text-[11px] text-error">
            {t("course.skill_detail.material_error")}
          </p>
        )}
        {material.status === "ready" && matchedFiles.length === 0 && (
          <p className="text-[11px] text-base-content/60">
            {t("course.skill_detail.material_empty")}
          </p>
        )}
        {material.status === "ready" && matchedFiles.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {matchedFiles.map((file) => (
              <li key={`${file.collection}\u0000${file.name}`}>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs gap-1"
                  onClick={() => void previewFile(file)}
                  disabled={Boolean(opening)}
                  title={t("course.material.preview")}
                >
                  {opening === `${file.collection}\u0000${file.name}` ? (
                    <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <FileText size={12} aria-hidden="true" />
                  )}
                  {file.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
