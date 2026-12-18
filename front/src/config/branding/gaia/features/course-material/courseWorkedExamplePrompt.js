// Pure helpers for the worked-example chat card and its tool. No React and no
// network access here, so the matching rules and the model-facing text can be
// tested on their own.
import {
  activeWorkedExamples,
  pickWorkedExample,
} from "../../../../../utils/workedExamples";
import { normalize, skillMapOf, skillNamesOf } from "./courseMaterialText";

export const WORKED_EXAMPLE_FENCE_LANGUAGE = "gaia-worked-example";
export const COURSE_WORKED_EXAMPLE_TOOL = "show_course_worked_example";

/** Reads the fenced block. Only `course` and `id` are honoured. */
export function parseWorkedExampleFence(source) {
  try {
    const data = JSON.parse(String(source ?? ""));
    const course = String(data?.course ?? "").trim();
    const id = String(data?.id ?? "").trim();
    if (!course || !id) return null;
    return { course, id };
  } catch {
    return null;
  }
}

/** The example a fence payload names. */
export function findWorkedExample(course, key) {
  const wanted = normalize(key);
  if (!wanted) return null;
  const examples = activeWorkedExamples(course?.workedExamples);
  return (
    examples.find((example) => normalize(example.id) === wanted) ||
    examples.find(
      (example) =>
        normalize(example.id) === wanted ||
        normalize(example.id).endsWith(`/${wanted}`),
    ) ||
    null
  );
}

export function workedExamplePool(course, { search = "", skill = "" } = {}) {
  const examples = activeWorkedExamples(course?.workedExamples);
  if (examples.length === 0) return [];
  const skills = skillMapOf(course);
  let pool = examples;

  const wantedSkill = normalize(skill);
  if (wantedSkill) {
    const byKey = examples.filter((example) =>
      (example.skills || []).some((key) => normalize(key) === wantedSkill),
    );
    const byName = examples.filter((example) =>
      (example.skills || []).some((key) =>
        normalize(skills.get(key)?.name).includes(wantedSkill),
      ),
    );
    if (byKey.length) pool = byKey;
    else if (byName.length) pool = byName;
  }

  const tokens = normalize(search)
    .split(/[^0-9a-zäöüß]+/)
    .filter((word) => word.length > 2);
  if (tokens.length === 0) return pool;

  let best = null;
  let bestScore = 0;
  for (const example of pool) {
    const haystack = normalize(
      [
        example.title,
        example.infotext,
        ...(example.skills || []),
        ...skillNamesOf(example, skills),
      ].join(" "),
    );
    const score = tokens.filter((token) => haystack.includes(token)).length;
    if (score > bestScore) {
      best = example;
      bestScore = score;
    }
  }
  return best ? [best] : pool;
}

export function pickCourseWorkedExample(course, options = {}) {
  const pool = workedExamplePool(course, options);
  if (pool.length === 0) return null;
  return pickWorkedExample(pool, options);
}

/** The block the model must paste into its reply. */
export function workedExampleFenceFor(course, example) {
  return [
    "```" + WORKED_EXAMPLE_FENCE_LANGUAGE,
    JSON.stringify({ course: course.id, id: example.id }),
    "```",
  ].join("\n");
}

/**
 * The tool result. It names the example and the block; the steps, future
 * events and tutor-only answers/instructions never travel through the model.
 */
export function formatWorkedExampleToolResult({ course, example }) {
  const skills = skillMapOf(course);
  const names = skillNamesOf(example, skills);
  const lines = [
    `Worked example from the course "${course.title}": ${example.title} (${example.id}).`,
    names.length
      ? `Skills: ${names.join(", ")}.`
      : "This example has no skill assigned.",
    "The card renders the example's description and links to the course page, where the learner steps through it. Do not reproduce the steps or questions in your reply, and do not invent any content. One short sentence introducing the example is enough; add this block exactly once at the end of your reply:",
    "",
    workedExampleFenceFor(course, example),
  ];
  return lines.join("\n");
}
