/**
 * Worked examples (GAIA's "Musterbeispiele") as course content.
 *
 * The course block names a JSON document in the same `gaia-worked-examples`
 * shape GAIA exports, so lecturers can export there and copy the file into the
 * course repository. An example is a guarded sequence of `step` and
 * `question` events; the app reveals one at a time. `answer` and `instruction`
 * are tutor-only and never part of a learner view.
 *
 * Courses are static files, so the file's status is optional: an export
 * leaves it out, and a missing status means the example is active.
 */

export const WORKED_EXAMPLES_FORMAT = "gaia-worked-examples";
export const WORKED_EXAMPLE_STATUSES = ["draft", "active", "archived"];

const text = (value) => String(value ?? "").trim();

const stringList = (value) => {
  if (!Array.isArray(value)) return [];
  return value.map(text).filter(Boolean);
};

function parseJson(raw) {
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw);
    } catch {
      throw new Error("Course worked examples are not valid JSON.");
    }
  }
  return raw;
}

function normalizeEvent(raw, entryId, index) {
  const type = text(raw?.type);
  if (type !== "step" && type !== "question") return null;
  const id = text(raw?.id) || `${entryId}-${type}-${index + 1}`;
  if (type === "step") {
    return {
      id,
      type,
      heading: text(raw?.heading),
      thoughts: text(raw?.thoughts),
      example: text(raw?.example),
      instruction: text(raw?.instruction),
    };
  }
  return {
    id,
    type,
    question: text(raw?.question),
    answer: text(raw?.answer),
    instruction: text(raw?.instruction),
  };
}

function normalizeEntry(raw, index) {
  if (!raw || typeof raw !== "object") return null;
  const title = text(raw.title);
  const id = text(raw.id) || `worked-example-${index + 1}`;
  const content = (Array.isArray(raw.content) ? raw.content : [])
    .map((event, eventIndex) => normalizeEvent(event, id, eventIndex))
    .filter(Boolean);
  if (!title || !content.some((event) => event.type === "step")) {
    return null;
  }
  const status = text(raw.status);
  return {
    id,
    title,
    status: WORKED_EXAMPLE_STATUSES.includes(status) ? status : "active",
    infotext: text(raw.infotext),
    tutorPrompt: text(raw.tutor_prompt ?? raw.tutorPrompt),
    skills: stringList(raw.skills),
    attachments: stringList(raw.attachments),
    content,
  };
}

/** Normalizes a `gaia-worked-examples` document. Invalid entries are skipped. */
export function parseWorkedExamplesDocument(raw) {
  const data = parseJson(raw);
  if (!data || typeof data !== "object") {
    throw new Error("Course worked examples are not an object.");
  }
  const format = text(data.format);
  if (format && format !== WORKED_EXAMPLES_FORMAT) {
    throw new Error(`Unexpected worked-example format: ${format}`);
  }
  const examples = (Array.isArray(data.worked_examples) ? data.worked_examples : [])
    .map(normalizeEntry)
    .filter(Boolean);
  return {
    format: format || WORKED_EXAMPLES_FORMAT,
    version: Number(data.version) || 1,
    course: text(data.course),
    examples,
  };
}

/** The examples a learner may see: active only. */
export function activeWorkedExamples(examples) {
  return (examples || []).filter((example) => example.status === "active");
}

/** Examples linked to a skill key. */
export function workedExamplesForSkill(examples, skillKey) {
  const key = text(skillKey);
  if (!key) return [];
  return (examples || []).filter(
    (example) =>
      example.status === "active" && (example.skills || []).includes(key),
  );
}

/** Resolve a skill key or name and search words to one example. */
export function pickWorkedExample(examples, { search = "", skill = "", skillMap = null } = {}) {
  const pool = activeWorkedExamples(examples);
  if (pool.length === 0) return null;
  const wanted = text(skill).toLowerCase();
  if (wanted) {
    const byKey = pool.find((example) =>
      (example.skills || []).some((key) => key.toLowerCase() === wanted),
    );
    if (byKey) return byKey;
    if (skillMap) {
      const byName = pool.find((example) =>
        (example.skills || []).some((key) =>
          String(skillMap.get(key)?.name || "").toLowerCase().includes(wanted),
        ),
      );
      if (byName) return byName;
    }
  }
  const tokens = text(search)
    .toLowerCase()
    .split(/[^0-9a-zäöüß]+/)
    .filter((word) => word.length > 2);
  if (tokens.length === 0) return pool[0];
  let best = null;
  let bestScore = 0;
  for (const example of pool) {
    const haystack = [
      example.id,
      example.title,
      example.infotext,
      ...(example.skills || []),
      ...(example.skills || []).map((key) => skillMap?.get(key)?.name || ""),
    ]
      .join(" ")
      .toLowerCase();
    const score = tokens.filter((token) => haystack.includes(token)).length;
    if (score > bestScore) {
      best = example;
      bestScore = score;
    }
  }
  return best || pool[0];
}

/** Events a session has revealed so far. */
export function visibleWorkedExampleEvents(example, session) {
  const content = example?.content || [];
  const end = Number(session?.nextEventIndex) || 0;
  return content.slice(0, Math.max(0, Math.min(end, content.length)));
}

/** The step events of an example, for the outline. */
export function workedExampleOutline(example) {
  return (example?.content || [])
    .map((event, eventIndex) => ({ event, eventIndex }))
    .filter(({ event }) => event.type === "step")
    .map(({ event, eventIndex }) => ({
      eventIndex,
      heading: event.heading || `Step ${eventIndex + 1}`,
    }));
}

/** The question currently waiting for the learner's answer, if any. */
export function awaitingWorkedExampleQuestion(example, session) {
  if (!session || session.state !== "active") return null;
  const index = Number(session.nextEventIndex || 0) - 1;
  if (index < 0) return null;
  const event = (example?.content || [])[index];
  if (!event || event.type !== "question") return null;
  if (session.answers && session.answers[index]) return null;
  return { event, eventIndex: index };
}

export function workedExampleAtEnd(example, session) {
  const total = (example?.content || []).length;
  return Number(session?.nextEventIndex || 0) >= total;
}

/** Stable id for one local session. */
export function newSessionId(now = Date.now()) {
  return `we-${now}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createWorkedExampleSession(exampleId, now = Date.now()) {
  return {
    id: newSessionId(now),
    exampleId: text(exampleId),
    state: "active",
    nextEventIndex: 0,
    answers: {},
    startedAt: now,
    updatedAt: now,
  };
}

/**
 * Reveal the next event. A final step completes the session; a final question
 * stays active until it is answered or skipped.
 */
export function revealNextWorkedExampleEvent(example, session, now = Date.now()) {
  if (!session || session.state !== "active") {
    return { session, event: null, changed: false };
  }
  if (awaitingWorkedExampleQuestion(example, session)) {
    return { session, event: null, changed: false };
  }
  const content = example?.content || [];
  const index = Number(session.nextEventIndex || 0);
  if (index >= content.length) {
    return { session, event: null, changed: false };
  }
  const event = content[index];
  const next = {
    ...session,
    nextEventIndex: index + 1,
    updatedAt: now,
  };
  const isLast = next.nextEventIndex >= content.length;
  if (isLast && event.type === "step") {
    next.state = "completed";
    next.completedAt = now;
  }
  return { session: next, event, changed: true };
}

export function answerWorkedExampleQuestion(
  example,
  session,
  eventIndex,
  value,
  now = Date.now(),
) {
  const textValue = text(value);
  if (!session || session.state !== "active" || !textValue) return session;
  const index = Number(eventIndex);
  const event = (example?.content || [])[index];
  if (!event || event.type !== "question") return session;
  if (session.answers && session.answers[index]) return session;
  const answers = {
    ...(session.answers || {}),
    [index]: { text: textValue, at: now },
  };
  const next = { ...session, answers, updatedAt: now };
  if (index === (example.content || []).length - 1) {
    next.state = "completed";
    next.completedAt = now;
  }
  return next;
}

export function skipWorkedExampleQuestion(
  example,
  session,
  eventIndex,
  now = Date.now(),
) {
  if (!session || session.state !== "active") return session;
  const index = Number(eventIndex);
  const event = (example?.content || [])[index];
  if (!event || event.type !== "question") return session;
  if (session.answers && session.answers[index]) return session;
  const answers = {
    ...(session.answers || {}),
    [index]: { skipped: true, at: now },
  };
  const base = { ...session, answers, updatedAt: now };
  if (index === (example.content || []).length - 1) {
    return { ...base, state: "completed", completedAt: now };
  }
  return revealNextWorkedExampleEvent(example, base, now).session;
}

/** Latest non-archived session of one example. */
export function latestWorkedExampleSession(sessions, exampleId) {
  const id = text(exampleId);
  return (
    (sessions || [])
      .filter((session) => session?.exampleId === id && session.state !== "archived")
      .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))[0] ||
    null
  );
}

export function workedExampleSessionsFor(sessions, exampleId) {
  const id = text(exampleId);
  return (sessions || [])
    .filter((session) => session?.exampleId === id)
    .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
}

/** Resolve an image name inside a worked example's rich text. */
export function workedExampleImageResolver(example) {
  const urls = example?.attachmentUrls || {};
  return (src) => {
    if (!src || typeof src !== "string") return null;
    if (urls[src]) return urls[src];
    let decoded = src;
    try {
      decoded = decodeURIComponent(src);
    } catch {
      // Keep the raw name.
    }
    return urls[decoded] || null;
  };
}
