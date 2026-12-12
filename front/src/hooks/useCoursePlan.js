import { useCallback, useEffect, useState } from "react";

const KEY_PREFIX = "chatai.course.plan.v1:";

const basePlan = () => ({
  goalDate: "",
  weeklySessions: 3,
  focusSkill: "",
  notes: "",
  lastSessionAt: null,
});

const read = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "{}");
    return parsed && typeof parsed === "object"
      ? { ...basePlan(), ...parsed }
      : basePlan();
  } catch {
    return basePlan();
  }
};

/**
 * The learner's personal plan for one course: an exam/goal date, how many
 * sessions per week they want, the focused skill and a marker for the last
 * session. It stays in this browser; no service call.
 */
export function useCoursePlan(course) {
  const courseId =
    typeof course === "string" ? course : String(course?.id || "").trim();
  const key = `${KEY_PREFIX}${courseId}`;
  const [plan, setPlan] = useState(() => (courseId ? read(key) : basePlan()));

  useEffect(() => {
    setPlan(courseId ? read(key) : basePlan());
  }, [courseId, key]);

  const update = useCallback(
    (patch) => {
      if (!courseId) return;
      setPlan((current) => {
        const next = { ...current, ...patch };
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // Private mode: the plan lasts for this page only.
        }
        return next;
      });
    },
    [courseId, key],
  );

  const markSession = useCallback(
    () => update({ lastSessionAt: Date.now() }),
    [update],
  );

  return { plan, update, markSession };
}

/** Read one course plan outside React (the course Meta chat and planner use it). */
export function readCoursePlan(courseId) {
  const id = String(courseId || "").trim();
  return id ? read(`${KEY_PREFIX}${id}`) : basePlan();
}

/** Write a patch for one course plan outside React. */
export function writeCoursePlan(courseId, patch) {
  const id = String(courseId || "").trim();
  if (!id) return basePlan();
  const next = { ...read(`${KEY_PREFIX}${id}`), ...(patch || {}) };
  try {
    localStorage.setItem(`${KEY_PREFIX}${id}`, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent("chatai:course-plan-changed", {
        detail: { courseId: id },
      }),
    );
  } catch {
    // Private mode: the plan lasts for this page only.
  }
  return next;
}

/** All plans, for the course planner (no hooks in a loop). */
export function readAllCoursePlans(courseIds) {
  return (courseIds || []).map((id) => ({
    courseId: id,
    ...read(`${KEY_PREFIX}${id}`),
  }));
}
