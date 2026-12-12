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

  useEffect(() => {
    setEntries(courseId ? read(key) : {});
  }, [courseId, key]);

  useEffect(() => {
    if (!courseId) return undefined;
    const onStorage = (event) => {
      if (event.key === key) setEntries(read(key));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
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
      persist({
        ...entries,
        [questionId]: {
          wrong: Number(current.wrong || 0) + 1,
          lastWrong: Date.now(),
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

  return {
    ids: Object.keys(entries),
    count: Object.keys(entries).length,
    record,
    resolve,
    clear,
  };
}
