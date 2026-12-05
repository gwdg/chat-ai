Follow a traced question path in GAIA course chats.

`saia-gaia` now records every question it serves in `question_history`. A manual
knowledge-tracing run (`make seed-c` + `make trace`) derives a course-level
order from the skill prerequisites and stores it in `skill_path` /
`question_path`. `select_quiz_question` follows that order (unseen first, then
not-yet-correct) and only falls back to the mastery weighting once the path is
exhausted or absent. `make fit` estimates per-skill BKT parameters with EM, and
review scheduling uses FSRS-style stability and difficulty. The frontend syncs
each course's skill prerequisites with the question bank so the tracing tool has
the graph it needs.

The C-Programmierung example is seeded locally, and
`saia-gaia/docs/knowledge-tracing.html` explains the model and commands.
