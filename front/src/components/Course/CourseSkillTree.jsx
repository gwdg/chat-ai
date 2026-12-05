import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, ListChecks, MessageSquare } from "lucide-react";

import {
  countQuestionsBySkill,
  skillKeysWithLernseite,
} from "../../utils/gaiaContent";
import {
  buildSkillTree,
  skillTreeEdgePath,
  SKILL_NODE_HEIGHT,
  SKILL_NODE_WIDTH,
} from "../../utils/courseSkillTree";

/**
 * The course's prerequisite graph.
 *
 * Skills sit in layers by prerequisite depth, so every edge points from a
 * foundation to the skill that needs it. Selecting a skill highlights its
 * immediate prerequisites and dependents and opens the same actions the list
 * view offers (learning page, quiz, ask the tutor).
 */
export default function CourseSkillTree({
  course,
  onOpenLernseite,
  onQuizSkill,
  onChatSkill,
}) {
  const { t } = useTranslation();
  const [topicKey, setTopicKey] = useState("");
  const [selectedKey, setSelectedKey] = useState("");

  const skills = course.skillsDoc?.skills || [];
  const layout = useMemo(
    () => buildSkillTree(skills, { topicKey }),
    [skills, topicKey],
  );
  const questionCounts = useMemo(
    () => countQuestionsBySkill(course.questions),
    [course.questions],
  );
  const lernseiteSkills = useMemo(
    () => skillKeysWithLernseite(course.lernseiten),
    [course.lernseiten],
  );
  const lernseiteBySkill = useMemo(() => {
    const map = new Map();
    for (const entry of course.lernseiten) {
      if (entry.skill && !map.has(entry.skill)) map.set(entry.skill, entry);
    }
    return map;
  }, [course.lernseiten]);

  const selected = useMemo(
    () => layout.nodes.find((node) => node.skill.key === selectedKey) || null,
    [layout.nodes, selectedKey],
  );
  const connected = useMemo(() => {
    if (!selected) return { nodes: new Set(), edges: new Set() };
    const nodes = new Set([selected.skill.key]);
    const edges = new Set();
    layout.edges.forEach((edge) => {
      if (edge.from.skill.key === selectedKey) {
        nodes.add(edge.to.skill.key);
        edges.add(edge);
      } else if (edge.to.skill.key === selectedKey) {
        nodes.add(edge.from.skill.key);
        edges.add(edge);
      }
    });
    return { nodes, edges };
  }, [layout.edges, selected, selectedKey]);

  const skill = selected?.skill || null;
  const count = skill ? questionCounts.get(skill.key) || 0 : 0;
  const lernseite = skill ? lernseiteBySkill.get(skill.key) : null;

  if (layout.nodes.length === 0) {
    return (
      <div
        data-guide="course-skill-tree"
        className="rounded-xl border border-dashed border-base-300 px-4 py-6 text-center text-sm text-base-content/70"
      >
        {t("course.tree.empty")}
      </div>
    );
  }

  return (
    <div data-guide="course-skill-tree" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <label className="form-control w-full max-w-xs">
          <span className="mb-1 text-xs font-medium text-base-content/70">
            {t("course.tree.topic_filter")}
          </span>
          <select
            className="select select-sm select-bordered w-full"
            value={topicKey}
            onChange={(event) => {
              setTopicKey(event.target.value);
              setSelectedKey("");
            }}
          >
            <option value="">{t("course.tree.all_topics")}</option>
            {course.groups.map((group) => (
              <option key={group.topic.key} value={group.topic.key}>
                {group.topic.name}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-base-content/60">
          {t("course.tree.legend", {
            nodes: layout.nodes.length,
            edges: layout.edges.length,
          })}
        </p>
      </div>

      {skill ? (
        <section
          data-guide="course-skill-tree-detail"
          className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-base-content">
                {skill.name}
              </p>
              {skill.description && (
                <p className="mt-1 text-xs leading-relaxed text-base-content/70">
                  {skill.description}
                </p>
              )}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => setSelectedKey("")}
            >
              {t("course.tree.clear")}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {count > 0 && (
              <span className="badge badge-ghost badge-sm">
                {t("course.skills.questions", { n: count })}
              </span>
            )}
            {skill.prerequisiteSkills.length > 0 && (
              <span className="badge badge-ghost badge-sm max-w-full">
                {t("course.skills.needs", {
                  names: skill.prerequisiteSkills
                    .map((entry) => entry.name)
                    .join(", "),
                })}
              </span>
            )}
            {lernseiteSkills.has(skill.key) && (
              <span className="badge badge-outline badge-success badge-sm">
                {t("course.skills.lernseite")}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {lernseite && (
              <button
                type="button"
                className="btn btn-ghost btn-xs gap-1"
                onClick={() => onOpenLernseite?.(lernseite)}
              >
                <BookOpen size={13} aria-hidden="true" />
                {t("course.skills.open_lernseite")}
              </button>
            )}
            {count > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-xs gap-1"
                onClick={() => onQuizSkill?.(skill)}
              >
                <ListChecks size={13} aria-hidden="true" />
                {t("course.skills.quiz")}
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-xs gap-1"
              onClick={() => onChatSkill?.(skill)}
              title={t("course.skills.chat_about")}
            >
              <MessageSquare size={13} aria-hidden="true" />
              {t("course.skills.chat")}
            </button>
          </div>
        </section>
      ) : (
        <p className="text-xs text-base-content/60">{t("course.tree.hint")}</p>
      )}

      <div className="max-h-[70vh] overflow-auto rounded-xl border border-base-300 bg-base-100">
        <div
          className="relative"
          style={{ width: layout.width, height: layout.height }}
        >
          <svg
            className="pointer-events-none absolute inset-0"
            width={layout.width}
            height={layout.height}
            aria-hidden="true"
          >
            {layout.edges.map((edge) => {
              const active = connected.edges.has(edge);
              return (
                <path
                  key={`${edge.from.skill.key}->${edge.to.skill.key}`}
                  d={skillTreeEdgePath(edge)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={active ? 2 : 1.25}
                  className={active ? "text-primary" : "text-base-300"}
                />
              );
            })}
          </svg>
          {layout.nodes.map((node) => {
            const current = node.skill.key === selectedKey;
            const related =
              !selected || current || connected.nodes.has(node.skill.key);
            return (
              <button
                key={node.skill.key}
                type="button"
                aria-pressed={current}
                title={node.skill.name}
                onClick={() =>
                  setSelectedKey(current ? "" : node.skill.key)
                }
                style={{
                  left: node.x,
                  top: node.y,
                  width: SKILL_NODE_WIDTH,
                  height: SKILL_NODE_HEIGHT,
                }}
                className={`absolute flex flex-col justify-center gap-0.5 overflow-hidden rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                  current
                    ? "border-primary bg-primary/10 text-base-content"
                    : related
                      ? "border-base-300 bg-base-100 text-base-content hover:border-primary/60"
                      : "border-base-300/60 bg-base-100/60 text-base-content/40"
                }`}
              >
                <span className="line-clamp-2 text-[11px] font-medium leading-snug">
                  {node.skill.name}
                </span>
                <span className="truncate text-[10px] text-base-content/50">
                  {node.skill.concept || node.skill.topicKey}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
