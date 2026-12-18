import { useCallback, useEffect, useRef, useState } from "react";

import {
  ensureCourseSynced,
  getCourseKnowledgeTrace,
  getMyKnowledgeTrace,
} from "../apis/saiaGaia";
import { normalizeKnowledgeTrace } from "../utils/courseKnowledge";
import { useCourseProgressConsent } from "./useCourseProgressConsent";

const INITIAL = {
  status: "idle",
  payload: null,
  error: null,
  unavailable: false,
};

/**
 * One knowledge-trace request per mounted surface.
 *
 * The learner scope is personal learning data and waits for the same consent
 * as `get_course_profile`; the course scope is the aggregate teaching view.
 * A service without the new tool answers `unavailable`, which the caller shows
 * as a muted note instead of an error, because a course must keep working
 * without the progress service.
 *
 * The API layer caches the answer for a minute and `record_quiz_feedback` /
 * `record_worked_example_feedback` invalidate it, so opening the Progress tab,
 * a skill detail and the course chat in a row does not replay the trace three
 * times.
 */
export function useCourseKnowledge(
  course,
  { scope = "learner", includeCurves = true, enabled = true } = {},
) {
  const consent = useCourseProgressConsent();
  const [state, setState] = useState(INITIAL);
  const [reloadKey, setReloadKey] = useState(0);
  const courseRef = useRef(course);
  courseRef.current = course;
  const courseId = String(course?.id || "");
  const needsConsent = scope === "learner";
  const allowed = enabled && Boolean(courseId) && (!needsConsent || consent);

  useEffect(() => {
    let cancelled = false;
    if (!enabled || !courseId) {
      setState(INITIAL);
      return undefined;
    }
    if (needsConsent && !consent) {
      setState({ ...INITIAL, status: "consent" });
      return undefined;
    }
    setState({ ...INITIAL, status: "loading" });
    const load = async () => {
      try {
        await ensureCourseSynced(courseRef.current);
        const payload =
          scope === "learner"
            ? await getMyKnowledgeTrace(courseId, {
                includeCurves,
                fresh: reloadKey > 0,
              })
            : await getCourseKnowledgeTrace(courseId, {
                includeCurves,
                fresh: reloadKey > 0,
              });
        if (cancelled) return;
        setState({
          status: "ready",
          payload: normalizeKnowledgeTrace(payload, scope),
          error: null,
          unavailable: false,
        });
      } catch (error) {
        if (cancelled) return;
        if (error?.code === "TOOL_UNAVAILABLE") {
          setState({
            status: "unavailable",
            payload: null,
            error: null,
            unavailable: true,
          });
          return;
        }
        setState({
          status: "error",
          payload: null,
          error: error instanceof Error ? error.message : String(error),
          unavailable: false,
        });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [courseId, scope, includeCurves, enabled, consent, needsConsent, reloadKey]);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);

  return { ...state, consent, reload, allowed };
}
