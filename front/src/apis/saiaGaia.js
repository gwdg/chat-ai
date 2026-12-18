// saia-gaia, the per-user learning-progress service, reached through the
// engine's `<backend>/mcp/saia-gaia` hop.
//
// The service owns the course quiz bank and the caller's 0-10 skill levels.
// The browser only knows the deployment's backend path; identity and storage
// stay server-side. Every call fails open: a course must keep working when the
// service is absent.
import { agentEndpoint } from "./agentEndpoints";
import { authHeaders } from "./authHeaders";
import { readToolResult } from "./saiaRag";

const trimSlashes = (url) => url.replace(/\/+$/, "");

export const saiaGaiaBaseUrl = () =>
  `${trimSlashes(agentEndpoint())}/mcp/saia-gaia`;
export const saiaGaiaMcpUrl = () => `${saiaGaiaBaseUrl()}/mcp`;
export const saiaGaiaHealthUrl = () => `${saiaGaiaBaseUrl()}/health`;

export const SAIA_GAIA_HEALTH_TIMEOUT_MS = 20000;

/** Liveness probe; every failure means "unavailable", never an exception. */
export async function isSaiaGaiaAvailable({
  signal,
  timeoutMs = SAIA_GAIA_HEALTH_TIMEOUT_MS,
} = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);
  if (signal) {
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort, { once: true });
  }
  try {
    const response = await fetch(saiaGaiaHealthUrl(), {
      method: "GET",
      headers: authHeaders(),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) return false;
    const body = await response.json().catch(() => null);
    return body?.status === "alive";
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener?.("abort", abort);
  }
}

export async function openSaiaGaiaClient(url = saiaGaiaMcpUrl()) {
  const [{ Client }, transportModule] = await Promise.all([
    import("@modelcontextprotocol/sdk/client/index.js"),
    import("@modelcontextprotocol/sdk/client/streamableHttp.js"),
  ]);
  const client = new Client({ name: "chat-ai-gaia", version: "1.0.0" });
  const transport = new transportModule.StreamableHTTPClientTransport(
    new URL(url),
    { requestInit: { headers: authHeaders() } },
  );
  await client.connect(transport);
  return client;
}

let clientPromise = null;

async function connect() {
  if (!clientPromise) {
    clientPromise = openSaiaGaiaClient().catch((error) => {
      clientPromise = null;
      throw error;
    });
  }
  return clientPromise;
}

const parseJson = (value) => {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

async function callTool(name, args) {
  const client = await connect();
  const result = await client.callTool({ name, arguments: args });
  const { text, isError } = readToolResult(result);
  if (isError) throw new Error(text || `saia-gaia ${name} failed`);
  const payload = parseJson(text);
  if (!payload) throw new Error(`saia-gaia ${name} answered unreadable content`);
  if (payload.error) throw new Error(String(payload.error));
  return payload;
}

/**
 * The service may be older than the app. A tool that is not advertised makes a
 * whole optional surface unavailable, which is a different outcome from a
 * failing call: the caller hides the surface instead of showing an error.
 */
export class SaiaGaiaToolUnavailableError extends Error {
  constructor(tool) {
    super(`saia-gaia does not offer ${tool}`);
    this.name = "SaiaGaiaToolUnavailableError";
    this.code = "TOOL_UNAVAILABLE";
    this.tool = tool;
  }
}

let toolsPromise = null;

/** The advertised tool names, listed once per page session. */
export async function listSaiaGaiaTools() {
  if (!toolsPromise) {
    toolsPromise = (async () => {
      const client = await connect();
      const result = await client.listTools();
      return new Set(
        (result?.tools || [])
          .map((tool) => String(tool?.name || ""))
          .filter(Boolean),
      );
    })().catch((error) => {
      // A transport failure is not "the tool is missing"; let the next call
      // try again instead of caching an empty answer.
      toolsPromise = null;
      throw error;
    });
  }
  return toolsPromise;
}

export async function saiaGaiaOffersTool(name) {
  const tools = await listSaiaGaiaTools();
  return tools.has(String(name || ""));
}

async function callAdvertisedTool(name, args) {
  const offered = await saiaGaiaOffersTool(name);
  if (!offered) throw new SaiaGaiaToolUnavailableError(name);
  return callTool(name, args);
}

const syncedCourses = new Set();

/** Upsert the course's question bank once per page session. */
export async function syncCourseQuiz(course) {
  const id = String(course?.id || "").trim();
  if (!id) return null;
  if (syncedCourses.has(id)) return { course: id, cached: true };
  const questions = (course.questions || []).map((question) => ({
    id: question.id,
    skills: question.skills || [],
    type: question.type,
    tags: question.tags || [],
    status: question.status || "",
  }));
  const skills = (course.skillsDoc?.skills || []).map((skill) => ({
    key: skill.key,
    name: skill.name,
    prerequisites: skill.prerequisites || [],
  }));
  const result = await callTool("sync_course_quiz", {
    course: id,
    title: course.title || id,
    questions,
    ...(skills.length ? { skills } : {}),
  });
  syncedCourses.add(id);
  invalidateCourseKnowledge(id);
  return result;
}

export async function getCourseProfile(courseId, skills = []) {
  return callTool("get_course_profile", {
    course: String(courseId || "").trim(),
    ...(skills.length ? { skills } : {}),
  });
}

/**
 * Record that a learner opened a learning page or a course-material file. The
 * caller only sends this after the course-progress consent; the service keeps
 * counts and the caller's identity, never the content.
 */
export async function recordMaterialView(
  courseId,
  { kind, item, skill = "", completed = false } = {},
) {
  return callTool("record_material_view", {
    course: String(courseId || "").trim(),
    kind: String(kind || "").trim(),
    item: String(item || "").trim(),
    ...(skill ? { skill: String(skill).trim() } : {}),
    ...(completed ? { completed: true } : {}),
  });
}

export async function setQuestionReview(
  courseId,
  { question, status, note = "" } = {},
) {
  return callTool("set_question_review", {
    course: String(courseId || "").trim(),
    question: String(question || "").trim(),
    status: String(status || "").trim(),
    note: String(note || ""),
  });
}

/** Weakest and most overdue skills from the learner's own profile. */
export async function getLearningRecommendations(courseId, limit = 5) {
  return callTool("get_learning_recommendations", {
    course: String(courseId || "").trim(),
    limit: Math.max(1, Math.min(50, Number(limit) || 5)),
  });
}

/**
 * Aggregate course analytics for teaching staff: participation, scoring and
 * per-question quality. The service returns no learner ids; the trainer view
 * only ever shows aggregates.
 */
export async function getCourseStatistics(
  courseId,
  { minAttempts = 5 } = {},
) {
  return callTool("get_course_statistics", {
    course: String(courseId || "").trim(),
    min_attempts: Math.max(1, Math.min(1000, Number(minAttempts) || 5)),
  });
}

/**
 * The knowledge trace is a replay over every stored attempt, so it is heavier
 * than a profile read. A short cache keeps the Progress tab, its skill detail
 * and the course chat from replaying the same course three times in a row.
 */
const KNOWLEDGE_CACHE_TTL_MS = 60_000;
const knowledgeCache = new Map();

const knowledgeKey = (scope, courseId, includeCurves) =>
  `${scope}:${courseId}:${includeCurves ? 1 : 0}`;

const trimCourseId = (courseId) => String(courseId || "").trim();

function readKnowledgeCache(key) {
  const hit = knowledgeCache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > KNOWLEDGE_CACHE_TTL_MS) {
    knowledgeCache.delete(key);
    return null;
  }
  return hit.payload;
}

function writeKnowledgeCache(key, payload) {
  knowledgeCache.set(key, { at: Date.now(), payload });
  if (knowledgeCache.size > 20) {
    knowledgeCache.delete(knowledgeCache.keys().next().value);
  }
}

/** Drop the cached trace of one course after a write that changes attempts. */
export function invalidateCourseKnowledge(courseId) {
  const id = trimCourseId(courseId);
  if (!id) {
    knowledgeCache.clear();
    return;
  }
  for (const key of [...knowledgeCache.keys()]) {
    if (key.split(":")[1] === id) knowledgeCache.delete(key);
  }
}

/** Sync a course before a tool that requires its stored question bank. */
export async function ensureCourseSynced(course) {
  try {
    return await syncCourseQuiz(course);
  } catch {
    // The knowledge call reports the missing bank with a readable error.
    return null;
  }
}

/**
 * Aggregate BKT knowledge tracing for teaching staff. The service returns no
 * learner identities; the trainer view only ever shows aggregates.
 */
export async function getCourseKnowledgeTrace(
  courseId,
  { includeCurves = true, refresh = false, fresh = false } = {},
) {
  const id = trimCourseId(courseId);
  const key = knowledgeKey("course", id, includeCurves);
  if (!fresh && !refresh) {
    const cached = readKnowledgeCache(key);
    if (cached) return cached;
  }
  const payload = await callAdvertisedTool("get_course_knowledge_trace", {
    course: id,
    include_curves: Boolean(includeCurves),
    ...(refresh ? { refresh: true } : {}),
  });
  writeKnowledgeCache(key, payload);
  return payload;
}

/** The calling learner's own BKT knowledge tracing. */
export async function getMyKnowledgeTrace(
  courseId,
  { includeCurves = true, fresh = false } = {},
) {
  const id = trimCourseId(courseId);
  const key = knowledgeKey("learner", id, includeCurves);
  if (!fresh) {
    const cached = readKnowledgeCache(key);
    if (cached) return cached;
  }
  const payload = await callAdvertisedTool("get_my_knowledge_trace", {
    course: id,
    include_curves: Boolean(includeCurves),
  });
  writeKnowledgeCache(key, payload);
  return payload;
}

export async function selectQuizQuestion(
  courseId,
  { candidates = [], skill = "", exclude = [] } = {},
) {
  return callTool("select_quiz_question", {
    course: String(courseId || "").trim(),
    ...(skill ? { skill } : {}),
    ...(candidates.length ? { candidates } : {}),
    ...(exclude.length ? { exclude } : {}),
  });
}

export async function recordQuizFeedback({
  courseId,
  questionId,
  correct,
  selected = [],
  verdict,
  score,
  clientAttemptId,
}) {
  const args = {
    course: String(courseId || "").trim(),
    question_id: String(questionId || "").trim(),
    correct: Boolean(correct),
    selected: Array.isArray(selected) ? selected : [],
    client_attempt_id: String(clientAttemptId || "").trim(),
  };
  if (verdict) args.verdict = String(verdict).trim();
  if (Number.isFinite(Number(score))) args.score = Number(score);
  const result = await callTool("record_quiz_feedback", args);
  invalidateCourseKnowledge(args.course);
  return result;
}

/**
 * Record one judged worked-example question. Worked-example questions are not
 * quiz-bank entries, so the service takes the example id, event index and the
 * linked skills directly.
 */
export async function recordWorkedExampleFeedback({
  courseId,
  exampleId,
  eventIndex,
  verdict,
  correct,
  score,
  skills = [],
  clientAttemptId,
}) {
  const args = {
    course: String(courseId || "").trim(),
    example_id: String(exampleId || "").trim(),
    event_index: Number(eventIndex),
    correct: Boolean(correct),
    skills: Array.isArray(skills) ? skills : [],
    client_attempt_id: String(clientAttemptId || "").trim(),
  };
  if (verdict) args.verdict = String(verdict).trim();
  if (Number.isFinite(Number(score))) args.score = Number(score);
  const result = await callTool("record_worked_example_feedback", args);
  invalidateCourseKnowledge(args.course);
  return result;
}
