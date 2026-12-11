import { useSyncExternalStore } from "react";

/**
 * Courses the user subscribed to in the sidebar.
 *
 * A subscription is only a bookmark: it stores the course id (the `/course/<id>`
 * route), its persona path and the title/description the sidebar shows without
 * loading the persona catalogue again. Nothing is copied out of the persona
 * library, so opening a course uses the same `CoursePage` as the persona
 * library does.
 *
 * `localStorage` is enough for this state. Courses are bookmarks, not chat
 * content, and they are independent of a conversation, so they live outside the
 * Dexie database and outside the conversation export.
 */
const STORAGE_KEY = "chatai.course-subscriptions.v1";

const canStore = () => typeof localStorage !== "undefined";

const clean = (value) => String(value ?? "").trim();

const normalize = (course) => {
  if (!course || typeof course !== "object") return null;
  const id = clean(course.id || course.courseId);
  if (!id) return null;
  const normalized = { id, title: clean(course.title) || id };
  const path = clean(course.path);
  if (path) normalized.path = path;
  const description = clean(course.description);
  if (description) normalized.description = description;
  return normalized;
};

const load = () => {
  if (!canStore()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set();
    const courses = [];
    for (const entry of parsed) {
      const course = normalize(entry);
      if (!course || seen.has(course.id)) continue;
      seen.add(course.id);
      courses.push(course);
    }
    return courses;
  } catch {
    return [];
  }
};

let subscriptions = load();
const listeners = new Set();

const persist = () => {
  if (!canStore()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
  } catch {
    // Ignore quota and privacy-mode failures.
  }
};

const emit = () => {
  for (const listener of listeners) listener();
};

// Another tab may subscribe or unsubscribe; re-read so both views agree.
const onStorage = (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  subscriptions = load();
  emit();
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", onStorage);
}

export const getCourseSubscriptions = () => subscriptions;

export const isCourseSubscribed = (id) =>
  subscriptions.some((course) => course.id === clean(id));

export const subscribeToCourseStore = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Adds one course unless it is already subscribed. */
export const subscribeCourse = (course) => {
  const normalized = normalize(course);
  if (!normalized || isCourseSubscribed(normalized.id)) return subscriptions;
  subscriptions = [...subscriptions, normalized];
  persist();
  emit();
  return subscriptions;
};

export const unsubscribeCourse = (id) => {
  const target = clean(id);
  if (!target) return subscriptions;
  const next = subscriptions.filter((course) => course.id !== target);
  if (next.length === subscriptions.length) return subscriptions;
  subscriptions = next;
  persist();
  emit();
  return subscriptions;
};

export const toggleCourseSubscription = (course) => {
  const normalized = normalize(course);
  if (!normalized) return subscriptions;
  return isCourseSubscribed(normalized.id)
    ? unsubscribeCourse(normalized.id)
    : subscribeCourse(normalized);
};

export function useCourseSubscriptions() {
  return useSyncExternalStore(
    subscribeToCourseStore,
    getCourseSubscriptions,
    getCourseSubscriptions,
  );
}
