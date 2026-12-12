const KEY = "chatai.course.planner.v1";
const EVENT = "chatai:course-planner-changed";

const empty = () => ({ exams: [], next: [], notes: "" });

let cache = null;
const listeners = new Set();

const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeItem = (item, kind) => {
  if (!item || typeof item !== "object") return null;
  const id = String(item.id || "").trim() || newId();
  const courseId = String(item.courseId || "").trim();
  if (kind === "exam") {
    const title = String(item.title || "").trim();
    if (!title) return null;
    return {
      id,
      courseId,
      title,
      date: String(item.date || "").trim(),
      note: String(item.note || "").trim(),
    };
  }
  const text = String(item.text || "").trim();
  if (!text) return null;
  return {
    id,
    courseId,
    text,
    due: String(item.due || "").trim(),
    done: item.done === true,
    doneAt: item.done === true ? Number(item.doneAt) || Date.now() : null,
  };
};

/** Parse a stored planner, dropping malformed rows instead of failing the page. */
export function normalizePlanner(raw) {
  if (!raw || typeof raw !== "object") return empty();
  const exams = Array.isArray(raw.exams)
    ? raw.exams.map((item) => normalizeItem(item, "exam")).filter(Boolean)
    : [];
  const next = Array.isArray(raw.next)
    ? raw.next.map((item) => normalizeItem(item, "next")).filter(Boolean)
    : [];
  return {
    exams,
    next,
    notes: String(raw.notes || ""),
  };
}

export function readPlanner() {
  if (cache) return cache;
  try {
    cache = normalizePlanner(JSON.parse(localStorage.getItem(KEY) || "{}"));
  } catch {
    cache = empty();
  }
  return cache;
}

export function writePlanner(next) {
  cache = normalizePlanner(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    // Private mode: the planner lasts for this page only.
  }
  window.dispatchEvent(new CustomEvent(EVENT));
  return cache;
}

export function subscribePlanner(listener) {
  listeners.add(listener);
  const onEvent = () => {
    cache = null;
    listener(readPlanner());
  };
  const onStorage = (event) => {
    if (event.key === KEY) {
      cache = null;
      listener(readPlanner());
    }
  };
  window.addEventListener(EVENT, onEvent);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener(EVENT, onEvent);
    window.removeEventListener("storage", onStorage);
  };
}

export function addExam(planner, { courseId = "", title, date = "", note = "" } = {}) {
  const exam = normalizeItem(
    { id: newId(), courseId, title, date, note },
    "exam",
  );
  if (!exam) return planner;
  return { ...planner, exams: [...planner.exams, exam] };
}

export function removeExam(planner, id) {
  return {
    ...planner,
    exams: planner.exams.filter((exam) => exam.id !== id),
  };
}

export function addNextAction(
  planner,
  { courseId = "", text, due = "" } = {},
) {
  const item = normalizeItem({ id: newId(), courseId, text, due }, "next");
  if (!item) return planner;
  return { ...planner, next: [...planner.next, item] };
}

export function toggleNextAction(planner, id, done) {
  return {
    ...planner,
    next: planner.next.map((item) =>
      item.id === id
        ? {
            ...item,
            done: done === undefined ? !item.done : done === true,
            doneAt: done === false ? null : item.doneAt || Date.now(),
          }
        : item,
    ),
  };
}

export function removeNextAction(planner, id) {
  return {
    ...planner,
    next: planner.next.filter((item) => item.id !== id),
  };
}

export function setPlannerNotes(planner, notes) {
  return { ...planner, notes: String(notes || "") };
}

const startOfDay = (value) => {
  if (!value) return null;
  const text = String(value);
  const date = /T\d/.test(text)
    ? new Date(text)
    : new Date(`${text}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

const localDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;

/**
 * The next entries across every course: open actions and exams, sorted by
 * date, with the days left. An entry without a date sorts last.
 */
export function upcomingItems(planner, courses = [], now = Date.now()) {
  const titles = new Map(
    (courses || []).map((course) => [
      String(course.id || ""),
      String(course.title || course.id || ""),
    ]),
  );
  const courseTitle = (courseId) => titles.get(courseId) || courseId || "";
  const today = startOfDay(localDate(new Date(now)));

  const items = [
    ...(planner?.exams || []).map((exam) => ({
      kind: "exam",
      ...exam,
      courseTitle: courseTitle(exam.courseId),
    })),
    ...(planner?.next || [])
      .filter((item) => !item.done)
      .map((item) => ({
        kind: "next",
        ...item,
        courseTitle: courseTitle(item.courseId),
      })),
  ].map((item) => {
    const start = startOfDay(item.date || item.due);
    const daysLeft = start
      ? Math.ceil((start.getTime() - today.getTime()) / 86400000)
      : null;
    return {
      ...item,
      date: item.date || item.due || "",
      daysLeft,
      overdue: daysLeft !== null && daysLeft < 0,
    };
  });

  return items.sort((a, b) => {
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;
    return a.date.localeCompare(b.date);
  });
}

export const COURSE_PLANNER_KEY = KEY;
