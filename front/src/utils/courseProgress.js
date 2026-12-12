// Pure helpers behind the course's competency display and learning path.
//
// `saia-gaia` returns one 0-10 level per skill. A topic (the course's
// high-level competency) is shown as the min-max range of its skills, so a
// topic with one strong and one weak skill is visible as a range instead of a
// single average that hides the gap.

/** The prerequisite level at which a skill counts as ready to learn. */
export const READY_LEVEL = 4;
/** A practised skill below this level is worth strengthening. */
export const STRENGTHEN_LEVEL = 6;

/** `skillKey -> profile row` for a `get_course_profile` answer. */
export function levelMap(profile) {
  const map = new Map();
  for (const row of profile?.skills || []) {
    if (row?.skill) map.set(row.skill, row);
  }
  return map;
}

const levelOf = (row) => (row?.attempts ? Number(row.level || 0) : 0);
const isDue = (row) =>
  Boolean(row?.next_review) && Number(row.next_review) * 1000 <= Date.now();

/** Min, max, average and coverage of one topic's skills. */
export function topicProgress(skills, byKey) {
  const rows = (skills || []).map((skill) => byKey.get(skill.key) || null);
  const levels = rows.map(levelOf);
  const practiced = rows.filter((row) => Number(row?.attempts || 0) > 0).length;
  const total = rows.length;
  if (!total) {
    return { min: 0, max: 0, average: 0, practiced: 0, total: 0 };
  }
  const min = Math.min(...levels);
  const max = Math.max(...levels);
  const average =
    levels.reduce((sum, value) => sum + value, 0) / levels.length;
  return { min, max, average, practiced, total };
}

const prerequisitesOf = (skill, skillByKey) =>
  (skill?.prerequisites || []).filter((key) => skillByKey.has(key));

/** True when every known prerequisite has reached READY_LEVEL. */
export function skillReady(skill, byKey, skillByKey) {
  return prerequisitesOf(skill, skillByKey).every(
    (key) => levelOf(byKey.get(key)) >= READY_LEVEL,
  );
}

const reasonFor = (row, kind) => {
  if (kind === "new") return "new";
  if (isDue(row)) return "review_due";
  if (Number(row?.level || 0) < STRENGTHEN_LEVEL) return "weak";
  return "practice";
};

const add = (list, seen, entry) => {
  if (!entry?.skill || seen.has(entry.skill.key)) return;
  seen.add(entry.skill.key);
  list.push(entry);
};

/**
 * Build the ordered learning plan for one intent.
 *
 * `auto` mixes new material with due/weak practice; `new` and `strengthen`
 * restrict it; `focus` puts a chosen skill first and adds weak prerequisites as
 * a warm-up. Every card carries a reason the UI can explain.
 */
export function buildLearningPlan({
  course,
  byKey,
  intent = "auto",
  focusKey = "",
  limit = 5,
}) {
  const skills = course?.skillsDoc?.skills || [];
  const skillByKey = new Map(skills.map((skill) => [skill.key, skill]));
  const newSkills = [];
  const strengthen = [];
  for (const skill of skills) {
    const row = byKey.get(skill.key);
    const attempts = Number(row?.attempts || 0);
    if (attempts === 0 && skillReady(skill, byKey, skillByKey)) {
      newSkills.push({ skill, row, reason: "new" });
    } else if (
      attempts > 0 &&
      (Number(row?.level || 0) < STRENGTHEN_LEVEL || isDue(row))
    ) {
      strengthen.push({
        skill,
        row,
        reason: reasonFor(row, "strengthen"),
      });
    }
  }
  strengthen.sort(
    (a, b) =>
      (isDue(b.row) ? 1 : 0) - (isDue(a.row) ? 1 : 0) ||
      levelOf(a.row) - levelOf(b.row) ||
      Number(a.row?.next_review || 0) - Number(b.row?.next_review || 0),
  );

  const plan = [];
  const seen = new Set();
  const focus = focusKey ? skillByKey.get(focusKey) : null;

  if (intent === "focus" && focus) {
    for (const key of prerequisitesOf(focus, skillByKey)) {
      const row = byKey.get(key);
      if (levelOf(row) < READY_LEVEL) {
        add(plan, seen, {
          skill: skillByKey.get(key),
          row,
          reason: "prerequisite",
        });
      }
    }
    add(plan, seen, {
      skill: focus,
      row: byKey.get(focus.key),
      reason: "chosen",
    });
    for (const entry of strengthen) add(plan, seen, entry);
    return plan.slice(0, limit);
  }

  if (intent === "new") {
    for (const entry of newSkills) add(plan, seen, entry);
    return plan.slice(0, limit);
  }

  if (intent === "strengthen") {
    for (const entry of strengthen) add(plan, seen, entry);
    return plan.slice(0, limit);
  }

  if (intent === "weak") {
    for (const entry of [...strengthen]
      .filter((row) => Number(row.row?.level || 0) < STRENGTHEN_LEVEL)
      .sort((a, b) => levelOf(a.row) - levelOf(b.row))) {
      add(plan, seen, entry);
    }
    return plan.slice(0, limit);
  }

  // automatic: one new item, then practice, and one weak skill from a
  // different topic when the list stays short. It is deliberately small: a
  // session should be finishable.
  if (newSkills.length) add(plan, seen, newSkills[0]);
  for (const entry of strengthen.slice(0, 2)) add(plan, seen, entry);
  const newTopics = new Set(plan.map((entry) => entry.skill.topicKey));
  const weakElsewhere = [...strengthen, ...newSkills].find(
    (entry) =>
      !seen.has(entry.skill.key) && !newTopics.has(entry.skill.topicKey),
  );
  if (weakElsewhere) add(plan, seen, weakElsewhere);
  if (plan.length < 2) {
    for (const entry of newSkills) add(plan, seen, entry);
  }
  return plan.slice(0, limit);
}
