Grade open-ended course answers with an LLM-as-judge comparison.

- New `utils/openAnswerJudge.js` compares a learner's open text answer with the course's
  reference answer using the evaluation model (`evaluationModel` / `VITE_EVALUATION_MODEL`,
  falling back to the default model), returning a validated verdict, scores, concepts and feedback.
- Course practice quiz, adaptive practice sessions, the chat quiz card and worked-example questions
  show the verdict/feedback via the shared `OpenAnswerEvaluation` component. Choice questions keep
  local grading; a failed judge keeps the sample-answer fallback.
- Judged open quiz answers are submitted to `saia-gaia` (`record_quiz_feedback`) under the existing
  progress consent, like choice attempts: `selected: []`, `verdict` and `score`, and an idempotent
  attempt id, so knowledge tracing includes them including partial credit.
- Judged worked-example questions are submitted too through the new
  `record_worked_example_feedback` service tool (example id, event index, linked skills); the service
  stores `partially_correct` as partial credit for BKT mastery and FSRS review instead of treating it
  as fully wrong.
- The worked-example player starts directly inside the chat card, sharing the local session store with
  the course page.
- Adds English/German strings, config mapping and tests.
