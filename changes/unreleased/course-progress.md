Add per-skill learning progress to GAIA course chats.

A new `saia-gaia` MCP service stores a 0-10 mastery level per user, course and
skill, plus the course quiz bank. `select_quiz_question` favours weak and due
skills, and `record_quiz_feedback` updates the levels from the question's
correctness and stores the selected answer indexes.

In GAIA:

- the course chat's quiz tool asks the service for a question and falls back to
  the local picker when the service is absent;
- the course page quiz and the in-chat quiz card send a judged choice question
  to the service, but only while the user granted the chat-content consent;
- a `get_course_skill_levels` tool lets the tutor answer questions about the
  learner's level without inventing one;
- the course page has a competence sidebar with the overall level and every
  skill as `x/10`, grouped by topic.

The service lives in `saia-gaia` and uses SQLite (`sync_course_quiz`,
`get_course_profile`, `select_quiz_question`, `record_quiz_feedback`,
`get_learning_recommendations`). An ELO value is stored as a secondary field;
mastery is the authoritative display value.
