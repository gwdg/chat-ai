import { getCourseProfile } from "../../../../../apis/saiaGaia";
import { ensureCourse } from "../../../../../utils/courseCatalog";

export const COURSE_PROGRESS_TOOL = "get_course_skill_levels";

const DESCRIPTION = [
  "Show the learner's mastery of a course's skills as a number from 0 to 10, where 10/10 means full mastery.",
  "Call it when the learner asks how well they know a skill, what to practise next, or which level they have reached.",
  "Pass course with a course id to read another course; omit it for this chat's course.",
  "Pass skill with a skill key or name to narrow the answer; omit it for the complete list of the course's skills, weakest first.",
  "The service returns the current values; never invent a level when it cannot be read.",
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

/**
 * The `get_course_skill_levels` function tool for one course chat.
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
    ],
    run: async (name, args = {}) => {
      if (name !== COURSE_PROGRESS_TOOL) throw new Error(`Unknown tool: ${name}`);
      const requestedCourse = String(args?.course || "").trim();
      const targetCourseId = requestedCourse || id;
      let course;
      try {
        course = await ensureCourse(targetCourseId);
      } catch {
        return `The course "${targetCourseId}" could not be loaded, so the skill levels are unavailable right now.`;
      }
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
    },
  };
}
