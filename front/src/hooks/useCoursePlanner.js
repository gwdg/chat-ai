import { useCallback, useEffect, useState } from "react";

import {
  addExam as addExamToPlanner,
  addNextAction as addNextActionToPlanner,
  readPlanner,
  removeExam as removeExamFromPlanner,
  removeNextAction as removeNextActionFromPlanner,
  setPlannerNotes,
  subscribePlanner,
  toggleNextAction as toggleNextActionInPlanner,
  writePlanner,
} from "../utils/coursePlanner";

/**
 * The account-wide course planner (exams, next actions and a note), shared by
 * the course Meta chat and its side panel. It lives in this browser.
 */
export function useCoursePlanner() {
  const [planner, setPlanner] = useState(() => readPlanner());

  useEffect(() => subscribePlanner(setPlanner), []);

  const update = useCallback((change) => {
    // Read the current store instead of a render closure: the planner panel and
    // the chat can write between two renders.
    const next = change(readPlanner());
    setPlanner(writePlanner(next));
  }, []);

  return {
    planner,
    addExam: useCallback(
      (exam) => update((current) => addExamToPlanner(current, exam)),
      [update],
    ),
    removeExam: useCallback(
      (id) => update((current) => removeExamFromPlanner(current, id)),
      [update],
    ),
    addNextAction: useCallback(
      (item) => update((current) => addNextActionToPlanner(current, item)),
      [update],
    ),
    toggleNextAction: useCallback(
      (id, done) =>
        update((current) => toggleNextActionInPlanner(current, id, done)),
      [update],
    ),
    removeNextAction: useCallback(
      (id) => update((current) => removeNextActionFromPlanner(current, id)),
      [update],
    ),
    setNotes: useCallback(
      (notes) => update((current) => setPlannerNotes(current, notes)),
      [update],
    ),
    replace: useCallback((next) => update(() => next), [update]),
  };
}
