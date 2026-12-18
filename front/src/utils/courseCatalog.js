import {
  fetchPersona,
  loadPersonaCatalog,
  parsePersonaText,
  personaEntryFromData,
} from "./personaCatalog";
import {
  buildCourseStats,
  parseQuizDocument,
  parseSkillsDocument,
} from "./gaiaContent";
import { parseWorkedExamplesDocument } from "./workedExamples";

/**
 * Courses are personas with an extra `course` block, kept either in a course
 * repository (`courseDirectory`) or in the persona library. The definition
 * stays a normal persona (title, model, system prompt); the block adds the
 * learning material next to it:
 *
 * ```json
 * "course": {
 *   "id": "c-programmierung",
 *   "baseUrl": "c-programmierung/",
 *   "skills": "skills-c-programmierung.json",
 *   "quiz": "quiz-c-programmierung.json",
 *   "overviews": { "skills": "skills.html", "quiz": "quiz.html" },
 *   "lernseiten": [{ "skill": "call_by_value_erklaeren", "file": "lernseiten/call_by_value_erklaeren.html" }],
 *   "workedExamples": "worked-examples-<slug>.json"
 * }
 * ```
 *
 * `baseUrl` is resolved against the persona's own URL, so the material can move
 * to another host by changing only that value. JSON datasets are loaded with
 * the course; the (much larger) review HTML is fetched when its tab opens.
 */

const COURSE_PERSONA_DIR = "courses";
const COURSE_ID_PATTERN = /^[a-z0-9][a-z0-9._-]*$/i;

/**
 * A deployment can serve its courses from a directory of their own (for
 * example the `gaia-teaching-courses` repository) instead of keeping them in
 * the persona library. `vite.config.js` copies it into the bundle (and serves
 * it in development) and supplies the file list, so nothing leaves the
 * deployment. A course repository keeps one definition per course at its root:
 * `<course-id>.json` plus a `<course-id>/` folder with the datasets.
 */
const localCourseBase = () =>
  String(import.meta.env.VITE_COURSE_BASE_PATH || "").trim();

const localCoursePaths = () => {
  const raw = import.meta.env.VITE_COURSE_PATHS;
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(parsed)
      ? parsed.filter((entry) => typeof entry === "string" && entry)
      : [];
  } catch {
    return [];
  }
};

/** True when the deployment config names a local course directory. */
export const isLocalCourseSource = () => Boolean(localCourseBase());

const courseCache = new Map();
const courseRequests = new Map();
const documentCache = new Map();
let localCatalogCache = null;

/** The path a course id points at (`<id>.json` for a course repository). */
export function coursePersonaPath(courseId) {
  const raw = String(courseId || "").trim();
  if (!raw) throw new Error("Missing course id.");
  if (raw.endsWith(".json")) {
    if (raw.split("/").some((part) => !part || part === "." || part === "..")) {
      throw new Error("Invalid course path.");
    }
    return raw;
  }
  if (!COURSE_ID_PATTERN.test(raw)) {
    throw new Error("Invalid course id.");
  }
  return isLocalCourseSource()
    ? `${raw}.json`
    : `${COURSE_PERSONA_DIR}/${raw}.json`;
}

function getCourseDownloadUrl(path) {
  const segments = String(path || "").split("/");
  if (
    segments.length === 0 ||
    segments.some((segment) => !segment || segment === "." || segment === "..")
  ) {
    throw new Error("Invalid course path");
  }
  const base = localCourseBase();
  if (!base) return null;
  return `${base.replace(/\/+$/, "")}/${segments
    .map((segment) => encodeURIComponent(segment))
    .join("/")}`;
}

/**
 * Reads a course's persona definition. Courses in a configured course
 * directory come from there; everything else (a persona upload, an older chat
 * that still names `courses/<id>.json`) falls back to the persona library.
 */
export async function fetchCoursePersona(path) {
  const url = getCourseDownloadUrl(path);
  if (!url) return fetchPersona(path);
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) {
    // Older courses live in the persona library (`courses/<id>.json`). A chat
    // that stored such a path keeps working through the persona source; a
    // missing course id in the course directory itself is a real error.
    if (String(path).startsWith(`${COURSE_PERSONA_DIR}/`)) {
      try {
        return await fetchPersona(path);
      } catch {
        // Report the course directory's answer, not the persona fallback's.
      }
    }
    throw new Error(`Failed to load course: ${response.status}`);
  }
  const data = parsePersonaText(await response.text());
  return { entry: personaEntryFromData(path, data, url), data };
}

export function courseIdFromPath(path) {
  const name = String(path || "").split("/").pop() || "";
  return name.replace(/\.json$/i, "");
}

/**
 * Every course of the configured course directory, or of the persona library
 * when no directory is set, deduplicated by the course id its `course` block
 * names. This is what the sidebar's subscribe dialog lists; a course is opened
 * through `/course/<id>` like a persona-link course.
 *
 * @param {{force?: boolean}} [options]
 */
export async function listCourses({ force = false } = {}) {
  const personas = isLocalCourseSource()
    ? await localCourseEntries({ force })
    : await loadPersonaCatalog({ force });
  const byId = new Map();
  for (const persona of personas) {
    const id = text(persona?.course?.id);
    if (!id || byId.has(id)) continue;
    byId.set(id, {
      id,
      path: String(persona.path || ""),
      title: text(persona.course.title) || text(persona.title) || id,
      description: text(persona.description),
    });
  }
  return [...byId.values()].sort((a, b) => a.title.localeCompare(b.title));
}

/** The definitions of a local course repository, read like a persona catalog. */
async function localCourseEntries({ force = false } = {}) {
  if (!force && localCatalogCache) return localCatalogCache;
  const paths = localCoursePaths();
  const entries = await Promise.all(
    paths.map(async (path) => {
      try {
        const { entry } = await fetchCoursePersona(path);
        return entry;
      } catch {
        return null;
      }
    }),
  );
  localCatalogCache = entries.filter(Boolean);
  return localCatalogCache;
}

function text(value) {
  return String(value ?? "").trim();
}

function withTrailingSlash(url) {
  return url.endsWith("/") ? url : `${url}/`;
}

function resolveBaseUrl(personaUrl, baseUrl) {
  // A deployment that serves its persona library or course repository from a
  // directory addresses those files through a root-relative path such as
  // `/persona-source/courses/x.json` or `/course-source/x.json`. That path is
  // not a valid URL base on its own, so the page resolves it first.
  const personaBase = new URL(text(personaUrl), document.baseURI);
  const raw = text(baseUrl);
  const resolved = raw
    ? new URL(raw, personaBase).href
    : new URL("./", personaBase).href;
  return withTrailingSlash(resolved);
}

function resolveAsset(baseUrl, file) {
  const value = text(file);
  if (!value) return "";
  return new URL(value, baseUrl).href;
}

function normalizeOverviews(overviews, baseUrl) {
  if (!overviews || typeof overviews !== "object") {
    return { skills: "", quiz: "" };
  }
  return {
    skills: resolveAsset(baseUrl, overviews.skills),
    quiz: resolveAsset(baseUrl, overviews.quiz),
  };
}

/**
 * Resolves the attachment files of a worked example against the course's
 * `baseUrl` and keeps a name -> URL map for markdown images.
 */
function normalizeWorkedExamples(examples, baseUrl) {
  const seen = new Set();
  const out = [];
  for (const example of examples || []) {
    if (!example?.id || seen.has(example.id)) continue;
    seen.add(example.id);
    const attachmentUrls = {};
    for (const name of example.attachments || []) {
      attachmentUrls[name] = resolveAsset(baseUrl, name);
    }
    out.push({ ...example, attachmentUrls });
  }
  return out;
}

function normalizeLernseiten(list, baseUrl) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of list) {
    const file = text(typeof entry === "string" ? entry : entry?.file);
    if (!file) continue;
    const url = resolveAsset(baseUrl, file);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const fallbackTitle =
      file.split("/").pop()?.replace(/\.html?$/i, "").replace(/[_-]+/g, " ") || file;
    out.push({
      skill: text(typeof entry === "string" ? "" : entry?.skill),
      file,
      url,
      title: text(typeof entry === "string" ? "" : entry?.title) || fallbackTitle,
    });
  }
  return out;
}

async function fetchText(url) {
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) {
    throw new Error(`Failed to load course file (${response.status}): ${url}`);
  }
  return response.text();
}

/**
 * Loads one course, including its skills and quiz datasets.
 *
 * @param {string} courseId course id (`c-programmierung`) or a persona path
 * @param {{force?: boolean}} [options]
 */
export async function loadCourse(courseId, { force = false } = {}) {
  const personaPath = coursePersonaPath(courseId);
  if (!force && courseCache.has(personaPath)) {
    return courseCache.get(personaPath);
  }

  const { entry, data } = await fetchCoursePersona(personaPath);
  const block = data?.course;
  if (!block || typeof block !== "object") {
    throw new Error("NOT_A_COURSE");
  }

  const personaUrl = entry.url;
  const baseUrl = resolveBaseUrl(personaUrl, block.baseUrl);
  const skillsFile = text(block.skills);
  const quizFile = text(block.quiz);
  if (!skillsFile || !quizFile) {
    throw new Error("Course block is missing skills or quiz.");
  }

  const rawWorkedExamples = block.workedExamples ?? block.worked_examples;
  const workedExampleFiles = (
    Array.isArray(rawWorkedExamples) ? rawWorkedExamples : [rawWorkedExamples]
  )
    .map(text)
    .filter(Boolean);

  const [skillsText, quizText, ...workedExamplesTexts] = await Promise.all([
    fetchText(resolveAsset(baseUrl, skillsFile)),
    fetchText(resolveAsset(baseUrl, quizFile)),
    ...workedExampleFiles.map((file) =>
      fetchText(resolveAsset(baseUrl, file)),
    ),
  ]);

  const skillsDoc = parseSkillsDocument(skillsText);
  const quizDoc = parseQuizDocument(quizText);
  const lernseiten = normalizeLernseiten(block.lernseiten, baseUrl);
  const workedExamples = normalizeWorkedExamples(
    workedExamplesTexts.flatMap(
      (raw) => parseWorkedExamplesDocument(raw).examples,
    ),
    baseUrl,
  );
  const stats = buildCourseStats({
    skillsDoc,
    quizDoc,
    lernseiten,
    workedExamples,
  });

  const course = {
    id: text(block.id) || courseIdFromPath(personaPath),
    title: text(block.title) || entry.title,
    subtitle: text(block.subtitle) || entry.description,
    language: text(block.language) || "de",
    personaPath,
    personaUrl,
    persona: data,
    entry,
    baseUrl,
    skillsDoc,
    quizDoc,
    questions: quizDoc.questions,
    groups: skillsDoc.groups,
    overviews: normalizeOverviews(block.overviews, baseUrl),
    lernseiten,
    workedExamples,
    stats,
  };

  courseCache.set(personaPath, course);
  return course;
}

/**
 * Loads a course for a caller that only has its id (the chat's quiz block and
 * its tool). Concurrent callers share one request, so opening several quiz
 * cards never downloads the same course twice. A failed request is forgotten,
 * so the next attempt can succeed.
 */
export function ensureCourse(courseId) {
  const personaPath = coursePersonaPath(courseId);
  if (courseCache.has(personaPath)) {
    return Promise.resolve(courseCache.get(personaPath));
  }
  if (!courseRequests.has(personaPath)) {
    const request = loadCourse(courseId).finally(() => {
      courseRequests.delete(personaPath);
    });
    courseRequests.set(personaPath, request);
  }
  return courseRequests.get(personaPath);
}

/** Fetches a review page or a self-learning page as text (cached). */
export async function loadCourseDocument(url, { force = false } = {}) {
  const target = text(url);
  if (!target) throw new Error("Missing course document URL.");
  if (!force && documentCache.has(target)) {
    return documentCache.get(target);
  }
  const html = await fetchText(target);
  documentCache.set(target, html);
  return html;
}

/** Test helper: drops every cached course and document. */
export function clearCourseCache() {
  courseCache.clear();
  courseRequests.clear();
  documentCache.clear();
  localCatalogCache = null;
}
