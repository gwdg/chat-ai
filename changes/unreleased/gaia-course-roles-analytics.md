# GAIA course roles, learning path and teaching analytics

The course page now knows the two GAIA roles. The active brand decides whether
the page is the learner view (`gaia`) or the teaching view (`gaia-tutor`);
`components/Course/CoursePage` hides the teaching tabs from learners and keeps
the competence sidebar for them. For the test phase
`config/courseRoles.js#COURSE_ROLE_SWITCH_ENABLED` adds a **Student view /
Trainer view** switch that changes the role and the brand override together.
Set the flag to `false` after testing: the role then follows the account only.
The teaching menu no longer has a Learn/Review mode switch or “Prüfansicht”
suffix: the role switch changes the whole menu, and the teaching tabs are
Analytics, Skills, Quiz and Learning pages.

The two GAIA roles also fix **advanced mode**: `gaia-tutor` always shows the
Agents, Arcanas and MCP sections, `gaia` never does, and the Profile switch is
hidden for both. The Meta chat reports the effective value and cannot propose a
change for these brands.

The learner view gained:

- a **Learning path** tab (`utils/courseProgress.js`): one new ready skill, due
  or weak practice, or a skill the learner chooses; a weak prerequisite is a
  warm-up. Cards start the learning page, the filtered quiz, the skill detail
  or the course tutor.
- **topic range bars** in the competence sidebar and the Skills tab: the band
  between the weakest and strongest subskill, with the average marker.
- a **progressive skill tree** with a list view for small screens: it starts
  with the root skills, adds a follow-up only when all its prerequisites reach
  4/10 (already practised skills always stay visible), colours nodes by level
  (strong/in progress/needs practice/not started) and shows the level and a mini
  bar. “Show all skills” reveals the rest; without consent or the service the
  full tree stays available.
- an **adaptive Practice tab**: five questions from `select_quiz_question`
  (weak/due first, local fallback), a session summary and a mistakes hand-off.
- a local **mistake notebook**: wrong answers from the quiz and the session,
  with retry and resolve; it never leaves the browser.
- **learning-page completion**: “Mark as read” reports a completion event next
  to the opening; the teaching views show both.
- a shared **skill detail** with every learning page for the skill, its quiz,
  the course-material files matched by topic/tag (explicit `materials` wins),
  and “Work on this skill”.
- one `CourseProgressProvider` profile request for the whole page; a quiz
  answer refreshes it instead of leaving stale levels.

Learners now report **learning-page and material openings** to `saia-gaia`
(`record_material_view`, only with the course-progress consent). The teaching
view uses them in three places:

- **Quiz** shows a compact question index and only the selected question's
  details: usage, quality, answers with how often learners picked each option,
  the correct answer and the explanation. The static all-questions review page
  is gone; Abdeckung stays.
- **Learning pages** lists each page with views, completions, distinct learners
  and the last opening, plus the material files that were opened. Clicking a
  page previews it below the list.
- **Analytics** adds a learning-path/material/outcome table: path position,
  material views and learners, quiz attempts and correct rate, and the correct
  rate of learners **with** versus **without** that material (`viewer_lift`),
  plus the aggregate material↔correct-rate correlation from `saia-gaia`.

The teaching view also shows participation, score bands, per-skill levels and
per-question quality from `get_course_statistics`. Questions carry a teacher
review status and note (`set_question_review`), and the detail marks the most
chosen wrong answer. Analytics adds a content-gap list with CSV export and
withholds rates/correlations below five participants. Questions can be filtered by
quality/competency, opened with answers and explanation, and sent to practice.
The tool returns aggregates only, never learner ids. Quality is `good`,
`too_easy` (`>= 90 %`), `too_hard` (`<= 20 %`) or `insufficient` below five
answers. Usage tracking is optional: without consent no view is recorded and a
failed request never interrupts the course.

Question **draft** state is no longer shown to users (practice card, review
coverage and the quiz tool prompt); it remains authoring metadata in the data.

The `saia-gaia` service lives in its own checkout: restart/redeploy it for the
statistics tool to appear.

## Role and responsibility

- The course role now comes from the signed-in profile (`course_role` /
  `courseRole`, accepting `trainer`, `teacher`, `tutor`, `student`, `learner`)
  before the brand fallback, so a gateway can authenticate teaching staff
  server-side. The brand preview still works for a local stack.
- `courseRoleSwitch` (mapped to `VITE_COURSE_ROLE_SWITCH`) controls the
  test-phase switch between the two views; set it to `false` once the role is
  authoritative. GAIA's sample keeps it on.

## Accessibility, mobile and offline

- Skill-tree nodes and the tree/list switch carry explicit labels and
  `aria-pressed`; the selected skill is announced through a polite live region,
  and the graph respects reduced motion.
- The course page reports an offline state: learning pages, material and the
  local quiz keep working, while adaptive recommendations and teaching
  analytics need the progress service. The skill tree has a list view for small
  screens.

## Course Meta chat and planner

- The Courses section has a **Course Meta** chat (`/course/meta`) that answers
  across every followed course: what is next, how an exam date fits, which
  course needs attention. It is a hidden conversation (`isMetaChat`), so it
  stays out of the chat list, exports, backups and sync.
- A browser-local planner stores **exams**, **next steps** and a free note
  across courses. The Chat's toolbar opens the planner beside the chat; the
  chat's tools (`update_course_plan`, `add_exam`, `add_next_action`, …) write
  the same entries after an explicit request.
- The course learning path gained a plan card (goal date, sessions per week,
  Continue learning) and the adaptive session a length selector and a
  sure/unsure marker.

- The course chat now opens with example questions ("What can I already do?",
  "What's next?", "Explain an open topic") instead of the explanatory hint; the
  quiz and learning-page actions stay. The Course Meta chat has its own example
  questions and a `get_course_progress` tool, so asking what you can already do
  in C programming reads your skill levels (consent-gated) from the course.
