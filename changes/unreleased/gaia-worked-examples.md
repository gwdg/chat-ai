Add GAIA-style worked examples to course pages and course chats.

- A course can name an optional `workedExamples` file in its `course` block, in GAIA's
  `gaia-worked-examples` shape (steps and questions; tutor-only `answer`, `instruction` and
  `tutor_prompt` stay out of learner views).
- The new **Worked examples** tab (learner and trainer views) shows active examples, plays one event
  at a time, stops on questions until they are answered or skipped, and keeps attempts/history in this
  browser's localStorage. Skills and the learning path link to matching examples.
- The GAIA course-material feature adds the `show_course_worked_example` tool and a
  `gaia-worked-example` chat card that links to the player; the tool result never carries steps,
  answers or instructions.
- Includes download/print, English/German strings, a feature guide, tests and updated GAIA course
  documentation.
