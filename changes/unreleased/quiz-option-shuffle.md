Randomize quiz answer option positions.

The course page quiz and the in-chat quiz card now shuffle a question's answer
options when the question is shown. Correctness is remapped with the options, so
grading, explanations and the stored answer keep working. The chat card stores
the order on the answer, so a reload shows the same order; feedback sends the
selected indexes in the question's original order, keeping wrong-answer data
comparable across shuffles.
