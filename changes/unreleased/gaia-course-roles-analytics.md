# GAIA course roles, learning path and teaching analytics

The course page now knows the two GAIA roles. The active brand decides whether
the page is the learner view (`gaia`) or the teaching view (`gaia-tutor`);
`components/Course/CoursePage` hides Review from learners and keeps the
competence sidebar for them. For the test phase
`config/courseRoles.js#COURSE_ROLE_SWITCH_ENABLED` adds a **Student view /
Trainer view** switch that changes the role and the brand override together.
Set the flag to `false` after testing: the role then follows the account only.

The learner view gained:

- a **Learning path** tab (`utils/courseProgress.js`): one new ready skill, due
  or weak practice, or a skill the learner chooses; a weak prerequisite is a
  warm-up. Cards start the learning page, the filtered quiz, the skill detail
  or the course tutor.
- **topic range bars** in the competence sidebar and the Skills tab: the band
  between the weakest and strongest subskill, with the average marker.
- a shared **skill detail** with every learning page for the skill, its quiz,
  the course-material files matched by topic/tag (explicit `materials` wins),
  and “Work on this skill”.
- one `CourseProgressProvider` profile request for the whole page; a quiz
  answer refreshes it instead of leaving stale levels.

The teaching view gained an **Analytics** tab:
participation, score bands, per-skill levels and per-question quality from the
new `saia-gaia` tool `get_course_statistics`. Questions can be filtered by
quality/competency, opened with answers and explanation, and sent to practice.
The tool returns aggregates only, never learner ids. Quality is `good`,
`too_easy` (`>= 90 %`), `too_hard` (`<= 20 %`) or `insufficient` below five
answers.

Question **draft** state is no longer shown to users (practice card, review
coverage and the quiz tool prompt); it remains authoring metadata in the data.

The `saia-gaia` service lives in its own checkout: restart/redeploy it for the
statistics tool to appear.
