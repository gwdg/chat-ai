import { useCallback, useRef } from "react";

import { recordQuizFeedback, syncCourseQuiz } from "../apis/saiaGaia";
import { isChoiceQuestion } from "../utils/gaiaContent";
import { originalSelection } from "../utils/quizOptions";
import { useCourseProgressConsent } from "./useCourseProgressConsent";

/** A stable id for one check; the service deduplicates retries by it. */
export function newQuizAttemptId() {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch {
    // Fall through to the timestamp form.
  }
  return `attempt-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Send one judged quiz attempt to saia-gaia when the learner agreed. Choice
 * questions use their local grading; open questions are sent after the LLM
 * judge produced a verdict (with an empty `selected` list and the binary
 * correct flag derived from the verdict), so both reach knowledge tracing.
 */
export function useQuizFeedback(course) {
  const consent = useCourseProgressConsent();
  const inFlight = useRef(new Set());
  const courseId =
    typeof course === "string" ? course : String(course?.id || "").trim();

  const submit = useCallback(
    async ({ question, answer, graded, attemptId }) => {
      if (!consent || !question || !answer?.checked) return false;
      const choice = isChoiceQuestion(question);
      const open = question.type === "open_end";
      if (!choice && !open) return false;
      const selected = Array.isArray(answer.selection) ? answer.selection : [];
      if (choice && !selected.length) return false;
      const evaluation =
        answer?.evaluation ||
        graded?.evaluation ||
        (typeof graded?.verdict === "string" ? graded : null);
      if (open && !evaluation) return false;
      if (!courseId) return false;
      const correct = open
        ? evaluation.correct === true
        : graded?.correct === true;
      const id = String(attemptId || newQuizAttemptId());
      if (inFlight.current.has(id)) return false;
      inFlight.current.add(id);
      try {
        // A quiz tab can be opened without the chat tool, so the bank may not
        // be synced yet. The service needs it to resolve the question's skills.
        if (course && typeof course === "object") {
          await syncCourseQuiz(course);
        }
        await recordQuizFeedback({
          courseId,
          questionId: question.id,
          correct,
          // Store the original option indexes, not the randomized display
          // positions, so wrong-answer data stays comparable across shuffles.
          // Open answers carry no choice indexes.
          selected: choice ? originalSelection(question, selected) : [],
          ...(open
            ? {
                verdict: evaluation.verdict,
                score: evaluation.correctness,
              }
            : {}),
          clientAttemptId: id,
        });
        return true;
      } catch {
        // The course grade stays local when the service is unreachable.
        inFlight.current.delete(id);
        return false;
      }
    },
    [consent, course, courseId],
  );

  return { consent, submit };
}
