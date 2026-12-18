Add BKT knowledge tracing to the GAIA course views.

- The learner view has a new **Progress** tab with the mastery curve, the
  biggest gains and the skills that need another look; the skill detail shows
  the initial/final level and its own curve. It uses `get_my_knowledge_trace`
  behind the existing course-progress consent.
- The teaching view has a new **Knowledge** tab with the cohort curve, the most
  practised skills, initial/final/gain levels, question effectiveness and the
  fitted BKT model. Curves and per-question data stay hidden below five
  participants.
- `apis/saiaGaia.js` discovers the advertised MCP tools, hides the surface when
  the deployment does not offer them, and caches the trace for a minute; quiz
  and worked-example writes invalidate it.
- The course chat adds `get_my_learning_gain`, and Course Meta exposes the same
  trajectory through `get_course_progress` when `include_gain` is set.
- The course help pages (`/gaia/studierende.html` and `/gaia/lehrende.html`)
  explain the Progress/Lernverlauf tabs, the small-cohort rule and the
  difference between the replayed trace and the live level.
