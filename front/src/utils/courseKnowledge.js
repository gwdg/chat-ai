// Pure helpers behind the course knowledge-trace views.
//
// `saia-gaia` replays BKT over the stored attempts and returns the same shape
// for the aggregate course view and for one learner. The service is optional,
// so every helper accepts a missing or partial payload and keeps the course
// page usable.

const asNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const asOptionalNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const asArray = (value) => (Array.isArray(value) ? value : []);

const pointsOf = (value) =>
  asArray(value)
    .map((point) => ({
      attempt: asNumber(point?.attempt, 0),
      mastery: asOptionalNumber(point?.mastery),
      level: asNumber(point?.level, 0),
      learners: asNumber(point?.learners, 0),
    }))
    .filter((point) => point.attempt > 0);

/**
 * Normalise one knowledge-trace answer. `fallbackScope` decides how the view
 * reads a payload from a service that predates the `scope` field.
 */
export function normalizeKnowledgeTrace(payload, fallbackScope = "learner") {
  const source = payload && typeof payload === "object" ? payload : {};
  const summarySource =
    source.summary && typeof source.summary === "object" ? source.summary : {};
  const modelSource =
    summarySource.model && typeof summarySource.model === "object"
      ? summarySource.model
      : {};
  const curveSource =
    source.curves && typeof source.curves === "object" ? source.curves : {};

  const skills = asArray(source.skills)
    .map((row) => ({
      key: String(row?.skill || ""),
      name: String(row?.name || row?.skill || ""),
      position: asNumber(row?.position, 0),
      attempts: asNumber(row?.attempts, 0),
      learners: asNumber(row?.learners, 0),
      initial: asOptionalNumber(row?.initial),
      final: asOptionalNumber(row?.final),
      initialLevel:
        asOptionalNumber(row?.initial_level) ??
        (asOptionalNumber(row?.initial) === null
          ? null
          : asOptionalNumber(row.initial) * 10),
      finalLevel:
        asOptionalNumber(row?.final_level) ??
        (asOptionalNumber(row?.final) === null
          ? null
          : asOptionalNumber(row.final) * 10),
      gainLevel: asOptionalNumber(row?.gain_level),
      bkt:
        row?.bkt && typeof row.bkt === "object"
          ? {
              prior: asOptionalNumber(row.bkt.prior),
              learn: asOptionalNumber(row.bkt.learn),
              guess: asOptionalNumber(row.bkt.guess),
              slip: asOptionalNumber(row.bkt.slip),
              forget: asOptionalNumber(row.bkt.forget),
              observations: asNumber(row.bkt.observations, 0),
            }
          : null,
    }))
    .filter((row) => row.key);

  const questions = asArray(source.questions)
    .map((row) => ({
      id: String(row?.question || ""),
      position: asNumber(row?.position, 0),
      skills: asArray(row?.skills).map(String),
      type: String(row?.type || ""),
      tags: asArray(row?.tags).map(String),
      attempts: asNumber(row?.attempts, 0),
      correct: asNumber(row?.correct, 0),
      correctRate: asOptionalNumber(row?.correct_rate),
      averageGain: asOptionalNumber(row?.average_gain),
      effectivenessScore: asOptionalNumber(row?.effectiveness_score),
      effectiveness: String(row?.effectiveness || row?.status || ""),
    }))
    .filter((row) => row.id);

  const skillCurves = {};
  for (const [key, points] of Object.entries(curveSource.skills || {})) {
    const normalized = pointsOf(points);
    if (normalized.length) skillCurves[key] = normalized;
  }

  return {
    course: String(source.course || ""),
    title: String(source.title || ""),
    scope: String(source.scope || fallbackScope),
    summary: {
      attempts: asNumber(summarySource.attempts),
      correct: asNumber(summarySource.correct),
      correctRate: asNumber(summarySource.correct_rate),
      participants: asNumber(summarySource.participants),
      skillsTotal: asNumber(summarySource.skills_total),
      skillsPracticed: asNumber(summarySource.skills_practiced),
      questionsTotal: asNumber(summarySource.questions_total),
      questionsAttempted: asNumber(summarySource.questions_attempted),
      averageGainLevel: asNumber(summarySource.average_gain_level),
      averageFinalLevel: asNumber(summarySource.average_final_level),
      effectiveQuestions: asNumber(summarySource.effective_questions),
      weakQuestions: asNumber(summarySource.weak_questions),
      mixedQuestions: asNumber(summarySource.mixed_questions),
      fewAttemptQuestions: asNumber(summarySource.few_attempt_questions),
      unseenQuestions: asNumber(summarySource.unseen_questions),
      model: {
        fittedSkills: asNumber(modelSource.fitted_skills),
        observations: asNumber(modelSource.observations),
        averagePrior: asOptionalNumber(modelSource.average_prior),
        averageLearn: asOptionalNumber(modelSource.average_learn),
        averageGuess: asOptionalNumber(modelSource.average_guess),
        averageSlip: asOptionalNumber(modelSource.average_slip),
      },
    },
    skills,
    questions,
    curves: {
      overall: pointsOf(curveSource.overall),
      skills: skillCurves,
    },
  };
}

/**
 * Join the trace rows with the course's own skill names, topics and order. A
 * skill the service has not seen yet is kept as a 0-attempt row so the table
 * still matches the course.
 */
export function knowledgeSkillRows(trace, course) {
  const topicNames = new Map();
  for (const group of course?.groups || []) {
    if (group?.topic?.key) topicNames.set(group.topic.key, group.topic.name);
  }
  const courseSkills = course?.skillsDoc?.skills || [];
  const courseByKey = new Map(
    courseSkills.map((skill) => [skill.key, skill]),
  );
  const rows = [];
  const seen = new Set();
  for (const row of trace?.skills || []) {
    seen.add(row.key);
    const skill = courseByKey.get(row.key);
    rows.push({
      ...row,
      name: skill?.name || row.name || row.key,
      topic: topicNames.get(skill?.topicKey) || skill?.topicKey || "",
      topicKey: skill?.topicKey || "",
      curve: trace?.curves?.skills?.[row.key] || [],
    });
  }
  courseSkills.forEach((skill, index) => {
    if (seen.has(skill.key)) return;
    rows.push({
      key: skill.key,
      name: skill.name || skill.key,
      position: index,
      attempts: 0,
      learners: 0,
      initial: null,
      final: null,
      initialLevel: null,
      finalLevel: null,
      gainLevel: null,
      bkt: null,
      topic: topicNames.get(skill.topicKey) || skill.topicKey || "",
      topicKey: skill.topicKey || "",
      curve: [],
    });
  });
  return rows;
}

/**
 * The two learner-facing highlights: the skills that gained the most and the
 * practised skills with the lowest final level. Unpractised skills are left out
 * of both; “not started” is a different message.
 */
export function knowledgeHighlights(rows, limit = 3) {
  const practised = (rows || []).filter((row) => row.attempts > 0);
  const improved = [...practised]
    .filter((row) => Number(row.gainLevel || 0) > 0)
    .sort(
      (a, b) =>
        Number(b.gainLevel || 0) - Number(a.gainLevel || 0) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
  const improvedKeys = new Set(improved.map((row) => row.key));
  const attention = [...practised]
    .filter((row) => !improvedKeys.has(row.key))
    .sort(
      (a, b) =>
        Number(a.finalLevel || 0) - Number(b.finalLevel || 0) ||
        Number(a.attempts || 0) - Number(b.attempts || 0) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
  return { improved, attention };
}

/** The practised skills with the most attempts, for the trainer curve cards. */
export function knowledgePracticedRows(rows, limit = 6) {
  return [...(rows || [])]
    .filter((row) => row.attempts > 0 && row.curve?.length > 1)
    .sort(
      (a, b) =>
        b.attempts - a.attempts ||
        Number(b.learners || 0) - Number(a.learners || 0) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
}

/**
 * A compact, identity-free report for the course chat and the Course Meta
 * chat. It carries the trajectory, never the question table.
 */
export function knowledgeReport(trace, { limit = 50 } = {}) {
  const rows = (trace?.skills || [])
    .filter((row) => row.attempts > 0)
    .map((row) => ({
      key: row.key,
      name: row.name,
      attempts: row.attempts,
      initialLevel: row.initialLevel,
      finalLevel: row.finalLevel,
      gainLevel: row.gainLevel,
    }))
    .sort(
      (a, b) =>
        Number(b.gainLevel || 0) - Number(a.gainLevel || 0) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
  return {
    attempts: trace?.summary?.attempts || 0,
    finalLevel: trace?.summary?.averageFinalLevel || 0,
    gainLevel: trace?.summary?.averageGainLevel || 0,
    skills: rows,
  };
}

/** `+1.2`, `-0.4`, `0.0`; the 0-10 level gain shown beside a skill. */
export function formatKnowledgeGain(value) {
  const number = Number(value || 0);
  if (!Number.isFinite(number)) return "0.0";
  const fixed = number.toFixed(1);
  return number > 0 ? `+${fixed}` : fixed;
}

/** `5.0`, or an em dash for a value the service did not send. */
export function formatKnowledgeLevel(value) {
  const number = asOptionalNumber(value);
  return number === null ? "—" : number.toFixed(1);
}
