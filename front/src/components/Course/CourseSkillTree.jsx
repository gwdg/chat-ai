import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  buildSkillTree,
  skillTreeEdgePath,
  SKILL_NODE_HEIGHT,
  SKILL_NODE_WIDTH,
} from "../../utils/courseSkillTree";
import { skillReady } from "../../utils/courseProgress";
import { useCourseProgress } from "./CourseProgressContext";
import CourseSkillDetail from "./CourseSkillDetail";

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
  onOpenMaterial,
  onOpenWorkedExample,
  onFocusSkill,
  onViewMaterial,
  showAllDefault = false,
}) {
  const { t } = useTranslation();
  const { status, byKey } = useCourseProgress();
  const [topicKey, setTopicKey] = useState("");
  const [selectedKey, setSelectedKey] = useState("");
  const [showAll, setShowAll] = useState(showAllDefault);
  const [view, setView] = useState("tree");

  const skills = course.skillsDoc?.skills || [];
  const skillByKey = useMemo(
    () => new Map(skills.map((skill) => [skill.key, skill])),
    [skills],
  );

  // A learner starts with the root skills. A follow-up appears only once every
  // known prerequisite has reached READY_LEVEL; anything already practised stays
  // visible so a skill is never lost after an answer. Without levels (no
  // consent/service) the full tree stays available instead of hiding content.
  const unlocked = useMemo(() => {
    if (status !== "ready" || showAll) {
      return new Set(skills.map((skill) => skill.key));
    }
    const visible = new Set();
    const knownPrerequisites = (skill) =>
      (skill.prerequisites || []).filter((key) => skillByKey.has(key));
    for (const skill of skills) {
      if (knownPrerequisites(skill).length === 0) visible.add(skill.key);
      if (Number(byKey.get(skill.key)?.attempts || 0) > 0) {
        visible.add(skill.key);
      }
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const skill of skills) {
        if (visible.has(skill.key)) continue;
        const prerequisites = knownPrerequisites(skill);
        if (
          prerequisites.length > 0 &&
          prerequisites.every((key) => visible.has(key)) &&
          skillReady(skill, byKey, skillByKey)
        ) {
          visible.add(skill.key);
          changed = true;
        }
      }
    }
    return visible;
  }, [skills, skillByKey, byKey, status, showAll]);

  const visibleSkills = useMemo(
    () => skills.filter((skill) => unlocked.has(skill.key)),
    [skills, unlocked],
  );
  const hiddenCount = skills.length - visibleSkills.length;
  const layout = useMemo(
    () => buildSkillTree(visibleSkills, { topicKey }),
    [visibleSkills, topicKey],
  );

  // A level change can lock the selected skill again; do not keep a detail for
  // a node that is no longer in the graph.
  useEffect(() => {
    if (selectedKey && !layout.nodes.some((node) => node.skill.key === selectedKey)) {
      setSelectedKey("");
    }
  }, [layout.nodes, selectedKey]);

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

      {status === "ready" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-base-content/60">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-success" />
                {t("course.tree.legend_strong")}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-warning" />
                {t("course.tree.legend_progress")}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-error" />
                {t("course.tree.legend_weak")}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-base-300" />
                {t("course.tree.legend_not_started")}
              </span>
            </div>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                className="toggle toggle-xs"
                checked={showAll}
                onChange={(event) => setShowAll(event.target.checked)}
              />
              {t("course.tree.show_all")}
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              aria-pressed={view === "tree"}
              className={`btn btn-xs ${view === "tree" ? "btn-active" : "btn-ghost"}`}
              onClick={() => setView("tree")}
            >
              {t("course.tree.view_tree")}
            </button>
            <button
              type="button"
              aria-pressed={view === "list"}
              className={`btn btn-xs ${view === "list" ? "btn-active" : "btn-ghost"}`}
              onClick={() => setView("list")}
            >
              {t("course.tree.view_list")}
            </button>
          </div>
          <p className="text-[11px] text-base-content/60">
            {t("course.tree.unlocked", {
              n: visibleSkills.length,
              total: skills.length,
            })}
            {!showAll && hiddenCount > 0
              ? ` · ${t("course.tree.locked_hint", { n: hiddenCount })}`
              : ""}
          </p>
        </>
      )}

      <div aria-live="polite" className="sr-only">
        {selectedKey
          ? t("course.tree.aria_node", {
              name: skillByKey.get(selectedKey)?.name || selectedKey,
              level: (() => {
                const row = byKey.get(selectedKey);
                const level = Number(row?.level || 0);
                return Number(row?.attempts || 0) > 0
                  ? `${level.toFixed(1)}/10`
                  : t("course.progress.not_started");
              })(),
            })
          : ""}
      </div>

      {selectedKey ? (
        <CourseSkillDetail
          course={course}
          skillKey={selectedKey}
          onClose={() => setSelectedKey("")}
          onOpenLernseite={onOpenLernseite}
          onQuizSkill={onQuizSkill}
          onChatSkill={onChatSkill}
          onOpenMaterial={onOpenMaterial}
          onOpenWorkedExample={onOpenWorkedExample}
          onFocusSkill={onFocusSkill}
          onViewMaterial={onViewMaterial}
        />
      ) : (
        <p className="text-xs text-base-content/60">{t("course.tree.hint")}</p>
      )}

      {view === "tree" ? (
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
            const row = byKey.get(node.skill.key);
            const level = Number(row?.level || 0);
            const practised = Number(row?.attempts || 0) > 0;
            const tone = current
              ? "border-primary bg-primary/10 text-base-content"
              : !related
                ? "border-base-300/60 bg-base-100/60 text-base-content/40"
                : practised
                  ? level >= 8
                    ? "border-success/60 bg-success/5 text-base-content"
                    : level >= 4
                      ? "border-warning/60 bg-warning/5 text-base-content"
                      : "border-error/50 bg-error/5 text-base-content"
                  : "border-base-300 bg-base-100 text-base-content hover:border-primary/60";
            return (
              <button
                key={node.skill.key}
                type="button"
                aria-pressed={current}
                aria-label={t("course.tree.aria_node", {
                  name: node.skill.name,
                  level: practised
                    ? `${level.toFixed(1)}/10`
                    : t("course.progress.not_started"),
                })}
                title={`${node.skill.name} — ${
                  practised ? `${level.toFixed(1)}/10` : t("course.progress.not_started")
                }`}
                onClick={() =>
                  setSelectedKey(current ? "" : node.skill.key)
                }
                style={{
                  left: node.x,
                  top: node.y,
                  width: SKILL_NODE_WIDTH,
                  height: SKILL_NODE_HEIGHT,
                }}
                className={`absolute flex flex-col justify-center gap-0.5 overflow-hidden rounded-lg border px-2.5 py-1.5 text-left transition-colors motion-reduce:transition-none ${tone}`}
              >
                <span className="line-clamp-2 text-[11px] font-medium leading-snug">
                  {node.skill.name}
                </span>
                <span className="flex items-center justify-between gap-1 text-[10px] text-base-content/50">
                  <span className="truncate">
                    {node.skill.concept || node.skill.topicKey}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {practised ? level.toFixed(1) : "—"}
                  </span>
                </span>
                <span className="mt-0.5 h-1 w-full rounded-full bg-base-300">
                  {practised && (
                    <span
                      className={`block h-1 rounded-full ${
                        level >= 8
                          ? "bg-success"
                          : level >= 4
                            ? "bg-warning"
                            : "bg-error"
                      }`}
                      style={{ width: `${Math.min(100, level * 10)}%` }}
                    />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      ) : (
        <ul
          data-guide="course-skill-list"
          className="flex max-h-[70vh] flex-col gap-1 overflow-auto rounded-xl border border-base-300 bg-base-100 p-2"
        >
          {[...layout.nodes]
            .sort((a, b) => a.depth - b.depth || a.y - b.y)
            .map((node) => {
              const row = byKey.get(node.skill.key);
              const level = Number(row?.level || 0);
              const practised = Number(row?.attempts || 0) > 0;
              const active = node.skill.key === selectedKey;
              return (
                <li key={node.skill.key}>
                  <button
                    type="button"
                    aria-pressed={active}
                    aria-label={t("course.tree.aria_node", {
                      name: node.skill.name,
                      level: practised
                        ? `${level.toFixed(1)}/10`
                        : t("course.progress.not_started"),
                    })}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs motion-reduce:transition-none ${
                      active
                        ? "border-primary bg-primary/10"
                        : "border-base-300 bg-base-100 hover:border-primary/60"
                    }`}
                    onClick={() =>
                      setSelectedKey(active ? "" : node.skill.key)
                    }
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {node.skill.name}
                      </span>
                      <span className="text-[10px] text-base-content/50">
                        {node.skill.topicKey}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          !practised
                            ? "bg-base-300"
                            : level >= 8
                              ? "bg-success"
                              : level >= 4
                                ? "bg-warning"
                                : "bg-error"
                        }`}
                      />
                      <span className="tabular-nums text-[10px] text-base-content/60">
                        {practised ? level.toFixed(1) : "—"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
        </ul>
      )}
    </div>
  );
}
