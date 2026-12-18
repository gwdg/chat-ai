Say that open free-text questions are quiz cards too.

- The `show_course_quiz` description only promised a card for "the question and its answers", so the
  tutor told a learner that an open question could only be done in the course page's practice quiz
  and declined to show it. Open free-text questions were already supported (`open_end` is rendered
  as a text area, judged by the LLM judge, with the sample answer shown after submission).
- The tool description now names single-answer, multiple-answer and open free-text questions and
  tells the model not to claim a question belongs only on the course page. The open-question tool
  result keeps its note that the learner writes the answer in the card.
