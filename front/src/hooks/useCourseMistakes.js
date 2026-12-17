import { useCallback, useEffect, useState } from "react";

const KEY_PREFIX = "chatai.course.mistakes.v1:";

const read = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
};

/**
 * The learner's personal mistake notebook for one course. It stays in this
 * browser (no service call), so a wrong answer never needs the progress
 * consent. A question is kept until the learner resolves it.
 */
export function useCourseMistakes(course) {
  const courseId =
    typeof course === "string" ? course : String(course?.id || "").trim();
  const key = `${KEY_PREFIX}${courseId}`;
  const [entries, setEntries] = useState(() => (courseId ? read(key) : {}));
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setEntries(courseId ? read(key) : {});
  }, [courseId, key]);

  useEffect(() => {
    if (!courseId) return undefined;
    const onStorage = (event) => {
      if (event.key === key) setEntries(read(key));
    };
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, [courseId, key]);

  const persist = useCallback(
    (next) => {
      if (!courseId) return;
      setEntries(next);
      try {
        if (Object.keys(next).length) {
          localStorage.setItem(key, JSON.stringify(next));
        } else {
          localStorage.removeItem(key);
        }
      } catch {
        // Private mode: the notebook lasts for this page only.
      }
    },
    [courseId, key],
  );

  const record = useCallback(
    (questionId) => {
      if (!courseId || !questionId) return;
      const current = entries[questionId] || { wrong: 0 };
      const stamp = Date.now();
      persist({
        ...entries,
        [questionId]: {
          ...current,
          wrong: Number(current.wrong || 0) + 1,
          lastWrong: stamp,
          intervalDays: 0,
          due: stamp + 10 * 60 * 1000,
          lapses: Number(current.lapses || 0) + 1,
        },
      });
    },
    [courseId, entries, persist],
  );

  const markCorrect = useCallback(
    (questionId) => {
      const current = entries[questionId];
      if (!courseId || !current) return;
      const previous = Number(current.intervalDays || 0);
      const intervalDays = previous ? Math.min(previous * 2, 60) : 1;
      persist({
        ...entries,
        [questionId]: {
          ...current,
          intervalDays,
          due: Date.now() + intervalDays * 86400000,
        },
      });
    },
    [courseId, entries, persist],
  );

  const resolve = useCallback(
    (questionId) => {
      if (!entries[questionId]) return;
      const next = { ...entries };
      delete next[questionId];
      persist(next);
    },
    [entries, persist],
  );

  const clear = useCallback(() => persist({}), [persist]);

  const ids = Object.keys(entries);
  const dueIds = ids.filter(
    (id) => Number(entries[id]?.due || 0) <= now,
  );
  return {
    ids,
    dueIds,
    dueCount: dueIds.length,
    count: ids.length,
    entries,
    record,
    markCorrect,
    resolve,
    clear,
  };
}
