import {
  ensureCourseSynced,
  getCourseProfile,
  getMyKnowledgeTrace,
} from "../../../../../apis/saiaGaia";
import { ensureCourse } from "../../../../../utils/courseCatalog";
import {
  formatKnowledgeGain,
  formatKnowledgeLevel,
  knowledgeSkillRows,
  normalizeKnowledgeTrace,
} from "../../../../../utils/courseKnowledge";

export const COURSE_PROGRESS_TOOL = "get_course_skill_levels";
export const COURSE_GAIN_TOOL = "get_my_learning_gain";

const DESCRIPTION = [
  "Show the learner's mastery of a course's skills as a number from 0 to 10, where 10/10 means full mastery.",
  "Call it when the learner asks how well they know a skill, what to practise next, or which level they have reached.",
  "Pass course with a course id to read another course; omit it for this chat's course.",
  "Pass skill with a skill key or name to narrow the answer; omit it for the complete list of the course's skills, weakest first.",
  "The service returns the current values; never invent a level when it cannot be read.",
].join(" ");

const GAIN_DESCRIPTION = [
  "Show how much the learner's mastery changed over their stored attempts: initial and final BKT level and the gain per skill, as a number from 0 to 10.",
  "Call it when the learner asks whether they improved, how much they gained, or how their mastery developed over time.",
  "Use get_course_skill_levels for the current level; this tool reports the traced trajectory and may differ slightly.",
  "Pass skill to narrow the answer; omit it for every practised skill, largest gain first.",
  "Never invent a gain when the service returns none.",
].join(" ");

const PARAMETERS = {
  type: "object",
  properties: {
    course: {
      type: "string",
      description:
        "A course id. Omit to read this chat's own course.",
    },
    skill: {
      type: "string",
      description:
        "A skill key or name of the course. Omit for every skill of the course plus the overall level.",
    },
  },
  additionalProperties: false,
};

const levelText = (row) =>
  `${row.level.toFixed(1)}/10 (${row.attempts} attempt${row.attempts === 1 ? "" : "s"})`;

async function courseFor(id: string, requested: string) {
  const targetCourseId = String(requested || "").trim() || id;
  try {
    const course = await ensureCourse(targetCourseId);
    return { course, targetCourseId, error: null };
  } catch {
    return {
      course: null,
      targetCourseId,
      error: `The course "${targetCourseId}" could not be loaded, so the skill levels are unavailable right now.`,
    };
  }
}

async function runProgress(id: string, args: Record<string, unknown>) {
  const { course, error } = await courseFor(id, String(args?.course || ""));
  if (!course) return error;
  const skills = course.skillsDoc?.skills || [];
  const wanted = String(args?.skill || "").trim().toLowerCase();
  const selected = wanted
    ? skills.filter((skill) =>
        [skill.key, skill.name, skill.concept]
          .join(" ")
          .toLowerCase()
          .includes(wanted),
      )
    : [];
  let profile;
  try {
    profile = await getCourseProfile(
      course.id,
      skills.map((skill) => skill.key),
    );
  } catch {
    return "The learning-progress service is not available right now, so I cannot read the skill levels. Do not guess a level.";
  }
  const byKey = new Map(
    (profile.skills || []).map((row) => [row.skill, row]),
  );
  const names = new Map(skills.map((skill) => [skill.key, skill.name]));
  let rows = [...byKey.values()];
  if (selected.length) {
    const keys = new Set(selected.map((skill) => skill.key));
    rows = rows.filter((row) => keys.has(row.skill));
  } else {
    rows.sort((a, b) => a.level - b.level || a.attempts - b.attempts);
  }
  if (rows.length === 0) {
    return "No skill levels are stored for this course yet. Every skill starts at 0/10.";
  }
  const lines = rows.map(
    (row) =>
      `- ${names.get(row.skill) || row.skill} (${row.skill}): ${levelText(row)}${
        row.next_review
          ? `, next review ${new Date(row.next_review * 1000).toLocaleDateString()}`
          : ""
      }`,
  );
  return [
    `Course: ${course.title || course.id} (${course.id})`,
    `Overall level: ${Number(profile.overall || 0).toFixed(1)}/10`,
    selected.length
      ? "Requested skills:"
      : `All ${rows.length} skills, weakest first (0/10 is no mastery, 10/10 is full mastery):`,
    ...lines,
  ].join("\n");
}

async function runGain(id: string, args: Record<string, unknown>) {
  const { course, error } = await courseFor(id, String(args?.course || ""));
  if (!course) return error;
  try {
    await ensureCourseSynced(course);
  } catch {
    // The trace request reports the missing course bank below.
  }
  let trace;
  try {
    trace = await getMyKnowledgeTrace(course.id, { includeCurves: false });
  } catch (err) {
    if ((err as { code?: string })?.code === "TOOL_UNAVAILABLE") {
      return "Knowledge tracing is not available on this deployment, so I cannot report a learning gain. Do not guess one.";
    }
    return "The learning-progress service is not available right now, so I cannot read the learning gain. Do not guess a gain.";
  }
  const normalized = normalizeKnowledgeTrace(trace, "learner");
  const wanted = String(args?.skill || "").trim().toLowerCase();
  const selected = wanted
    ? (course.skillsDoc?.skills || []).filter((skill) =>
        [skill.key, skill.name, skill.concept]
          .join(" ")
          .toLowerCase()
          .includes(wanted),
      )
    : [];
  const selectedKeys = new Set(selected.map((skill) => skill.key));
  let rows = knowledgeSkillRows(normalized, course).filter(
    (row) => row.attempts > 0,
  );
  if (selected.length) {
    rows = rows.filter((row) => selectedKeys.has(row.key));
  } else {
    rows.sort(
      (a, b) =>
        Number(b.gainLevel || 0) - Number(a.gainLevel || 0) ||
        a.name.localeCompare(b.name),
    );
  }
  if (rows.length === 0) {
    return selected.length
      ? "No stored learning gain matches that skill yet."
      : "No attempts are stored for this course yet, so there is no learning gain to report.";
  }
  const lines = rows.map(
    (row) =>
      `- ${row.name} (${row.key}): ${formatKnowledgeGain(
        row.gainLevel,
      )}/10, ${formatKnowledgeLevel(
        row.initialLevel,
      )} → ${formatKnowledgeLevel(row.finalLevel)} (${row.attempts} attempt${
        row.attempts === 1 ? "" : "s"
      })`,
  );
  return [
    `Course: ${course.title || course.id} (${course.id})`,
    `Average final level: ${formatKnowledgeLevel(
      normalized.summary.averageFinalLevel,
    )}/10`,
    `Average learning gain: ${formatKnowledgeGain(
      normalized.summary.averageGainLevel,
    )}/10`,
    selected.length
      ? "Requested skills:"
      : "Practised skills, largest gain first (0/10 is no mastery, 10/10 is full mastery):",
    ...lines,
  ].join("\n");
}

/**
 * The `get_course_skill_levels` and `get_my_learning_gain` function tools for
 * one course chat. The second one reads the learner's BKT trajectory instead of
 * the live level, so “have I improved?” does not have to be inferred from a
 * snapshot.
 */
export function courseProgressTool({ courseId } = {}) {
  const id = String(courseId || "").trim();
  if (!id) return null;

  return {
    definitions: [
      {
        type: "function",
        function: {
          name: COURSE_PROGRESS_TOOL,
          description: DESCRIPTION,
          parameters: PARAMETERS,
        },
      },
      {
        type: "function",
        function: {
          name: COURSE_GAIN_TOOL,
          description: GAIN_DESCRIPTION,
          parameters: PARAMETERS,
        },
      },
    ],
    run: async (name: string, args: Record<string, unknown> = {}) => {
      if (name === COURSE_PROGRESS_TOOL) return runProgress(id, args);
      if (name === COURSE_GAIN_TOOL) return runGain(id, args);
      throw new Error(`Unknown tool: ${name}`);
    },
  };
}
