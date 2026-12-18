import { useCallback, useEffect, useState } from "react";

import {
  createWorkedExampleSession,
  latestWorkedExampleSession,
  workedExampleSessionsFor,
} from "../utils/workedExamples";

const KEY_PREFIX = "chatai.course.worked-examples.v1:";

const baseStore = () => ({ sessions: [] });

const read = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "{}");
    const sessions = Array.isArray(parsed?.sessions)
      ? parsed.sessions.filter(
          (session) =>
            session &&
            typeof session === "object" &&
            typeof session.id === "string" &&
            typeof session.exampleId === "string",
        )
      : [];
    return { sessions };
  } catch {
    return baseStore();
  }
};

/**
 * The learner's local worked-example sessions for one course. Everything stays
 * in this browser: no service call, no consent needed. Restarting archives
 * the previous attempt so the history keeps it.
 */
export function useWorkedExamples(courseId) {
  const id = String(courseId || "").trim();
  const key = `${KEY_PREFIX}${id}`;
  const [sessions, setSessions] = useState(() =>
    id ? read(key).sessions : [],
  );

  useEffect(() => {
    setSessions(id ? read(key).sessions : []);
  }, [id, key]);

  useEffect(() => {
    if (!id) return undefined;
    const onStorage = (event) => {
      if (event.key === key) setSessions(read(key).sessions);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [id, key]);

  const persist = useCallback(
    (next) => {
      if (!id) return;
      setSessions(next);
      try {
        if (next.length) {
          localStorage.setItem(key, JSON.stringify({ sessions: next }));
        } else {
          localStorage.removeItem(key);
        }
      } catch {
        // Private mode: the sessions last for this page only.
      }
    },
    [id, key],
  );

  const save = useCallback(
    (session) => {
      if (!id || !session?.id) return;
      setSessions((current) => {
        const next = [
          ...current.filter((item) => item.id !== session.id),
          session,
        ];
        try {
          if (next.length) {
            localStorage.setItem(key, JSON.stringify({ sessions: next }));
          } else {
            localStorage.removeItem(key);
          }
        } catch {
          // Private mode: the sessions last for this page only.
        }
        return next;
      });
    },
    [id, key],
  );

  const start = useCallback(
    (exampleId, { restart = false } = {}) => {
      const exampleKey = String(exampleId || "").trim();
      if (!id || !exampleKey) return null;
      const existing = latestWorkedExampleSession(sessions, exampleKey);
      if (existing && !restart) return existing;

      const now = Date.now();
      const created = createWorkedExampleSession(exampleKey, now);
      const archived = existing
        ? {
            ...existing,
            state: "archived",
            updatedAt: now,
          }
        : null;
      let next = sessions;
      if (archived) {
        next = next.map((item) => (item.id === archived.id ? archived : item));
      }
      next = [...next, created];
      persist(next);
      return created;
    },
    [id, persist, sessions],
  );

  const update = useCallback(
    (sessionId, updater) => {
      if (!id || !sessionId) return;
      setSessions((current) => {
        const existing = current.find((item) => item.id === sessionId);
        if (!existing) return current;
        const next = updater(existing);
        if (!next || next === existing) return current;
        const list = current.map((item) =>
          item.id === sessionId ? next : item,
        );
        try {
          if (list.length) {
            localStorage.setItem(key, JSON.stringify({ sessions: list }));
          }
        } catch {
          // Private mode: the sessions last for this page only.
        }
        return list;
      });
    },
    [id, key],
  );

  const listFor = useCallback(
    (exampleId) => workedExampleSessionsFor(sessions, exampleId),
    [sessions],
  );

  return { sessions, start, save, update, listFor };
}
