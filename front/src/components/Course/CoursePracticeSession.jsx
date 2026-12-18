import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ListChecks, RefreshCw } from "lucide-react";

import { selectQuizQuestion } from "../../apis/saiaGaia";
import { useCourseMistakes } from "../../hooks/useCourseMistakes";
import { useQuizFeedback } from "../../hooks/useQuizFeedback";
import {
  evaluateQuestion,
  questionsForSkill,
  sampleAnswer,
} from "../../utils/gaiaContent";
import { judgeOpenAnswer } from "../../utils/openAnswerJudge";
import CourseQuizQuestion from "./CourseQuizQuestion";
import { emptyAnswer, toggleQuizOption, updateQuizAnswer } from "./quizAnswer";
import { useCourseProgress } from "./CourseProgressContext";

const SESSION_SIZES = [3, 5, 10];

/**
 * A short adaptive practice session: 3, 5 or 10 questions chosen by saia-gaia
 * from the learner's profile (weak/due skills first), with a local fallback.
 * Wrong answers go into the mistake notebook; a correct retry schedules the
 * next repetition instead of deleting the entry immediately.
 */
export default function CoursePracticeSession({
  course,
  focusSkill = "",
  candidates = [],
  onClose,
}) {
  const { t } = useTranslation();
  const { refresh: refreshProgress } = useCourseProgress();
  const { submit: submitFeedback } = useQuizFeedback(course);
  const mistakes = useCourseMistakes(course);
  const questionById = useMemo(
    () =>
      new Map((course.questions || []).map((question) => [question.id, question])),
    [course.questions],
  );
  const [size, setSize] = useState(5);
  const [started, setStarted] = useState(false);
  const [confidence, setConfidence] = useState(null);
  const [question, setQuestion] = useState(null);
  const [answer, setAnswer] = useState(emptyAnswer());
  const [graded, setGraded] = useState(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const seenRef = useRef(new Set());

  const skillName =
    (course.skillsDoc?.skills || []).find((skill) => skill.key === focusSkill)
      ?.name || focusSkill;

  const nextQuestion = async (exclude = []) => {
    setLoading(true);
    setError("");
    setAnswer(emptyAnswer());
    setGraded(null);
    setConfidence(null);
    let picked = null;
    try {
      const payload = await selectQuizQuestion(course.id, {
        ...(focusSkill ? { skill: focusSkill } : {}),
        ...(candidates.length ? { candidates } : {}),
        exclude,
      });
      const id = payload?.question_id || payload?.question || payload?.id;
      picked = questionById.get(String(id || ""));
    } catch {
      // The course stays usable without the progress service.
    }
    if (!picked) {
      const pool = (
        candidates.length
          ? course.questions.filter((row) => candidates.includes(row.id))
          : questionsForSkill(course.questions, focusSkill)
      ).filter((row) => !exclude.includes(row.id));
      picked = pool[0] || null;
    }
    setLoading(false);
    if (!picked) {
      setQuestion(null);
      return false;
    }
    setQuestion(picked);
    seenRef.current = new Set([...exclude, picked.id]);
    return true;
  };

  const start = async () => {
    setStarted(true);
    setResults([]);
    setIndex(0);
    seenRef.current = new Set();
    const found = await nextQuestion([]);
    if (!found) setError(t("course.session.empty"));
  };

  const judgeOpen = (targetQuestion, studentText) => {
    if (!targetQuestion || !studentText) return;
    setGraded(null);
    setAnswer((previous) =>
      updateQuizAnswer(previous, {
        checked: true,
        judging: true,
        judgeError: "",
        evaluation: null,
      }),
    );
    void judgeOpenAnswer({
      question: targetQuestion.question,
      referenceAnswer: sampleAnswer(targetQuestion),
      studentAnswer: studentText,
    })
      .then((evaluation) => {
        setAnswer((previous) =>
          updateQuizAnswer(previous, {
            judging: false,
            evaluation,
            judgeError: "",
            checked: true,
          }),
        );
        setGraded({
          graded: true,
          correct: evaluation.correct,
          evaluation,
          missing: [],
          wrong: [],
        });
        setResults((previous) => [
          ...previous,
          { question: targetQuestion, correct: evaluation.correct, confidence },
        ]);
        void Promise.resolve(
          submitFeedback({
            question: targetQuestion,
            answer: { checked: true, evaluation },
            graded: evaluation,
            attemptId: `session-${Date.now()}-${targetQuestion.id}`,
          }),
        ).then((recorded) => {
          if (recorded) refreshProgress();
        });
      })
      .catch(() => {
        setAnswer((previous) =>
          updateQuizAnswer(previous, {
            judging: false,
            evaluation: null,
            judgeError: "failed",
            checked: true,
          }),
        );
        setGraded({
          graded: false,
          correct: null,
          missing: [],
          wrong: [],
          error: true,
        });
      });
  };

  const handleChange = (patch) => {
    if (!question) return;
    if (patch?.checked === true) {
      if (question.type === "open_end") {
        if (patch.showSolution) {
          const result = evaluateQuestion(question, answer.selection);
          setGraded(result);
          setResults((previous) => [
            ...previous,
            { question, correct: false, confidence },
          ]);
          setAnswer((previous) =>
            updateQuizAnswer(previous, { ...patch, checked: true }),
          );
          return;
        }
        const studentText = String(answer.text || "").trim();
        if (!studentText) return;
        judgeOpen(question, studentText);
        return;
      }
      const result = evaluateQuestion(question, answer.selection);
      setGraded(result);
      if (result.correct) mistakes.markCorrect(question.id);
      else mistakes.record(question.id);
      setResults((previous) => [
        ...previous,
        { question, correct: result.correct === true, confidence },
      ]);
      setAnswer((previous) => updateQuizAnswer(previous, patch));
      void Promise.resolve(
        submitFeedback({
          question,
          answer: { ...answer, checked: true },
          graded: result,
          attemptId: `session-${Date.now()}-${question.id}`,
        }),
      ).then((recorded) => {
        if (recorded) refreshProgress();
      });
      return;
    }
    setAnswer((previous) => updateQuizAnswer(previous, patch));
  };

  const advance = async () => {
    if (index + 1 >= size) {
      setQuestion(null);
      return;
    }
    setIndex((value) => value + 1);
    const found = await nextQuestion([...seenRef.current]);
    if (!found) setQuestion(null);
  };

  const updateAnswer = (patch) => {
    setAnswer((previous) => updateQuizAnswer(previous, patch));
  };

  const correct = results.filter((row) => row.correct).length;
  const finished = started && !loading && !question;

  return (
    <div data-guide="course-session" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-base-content">
            <ListChecks size={14} className="text-accent" aria-hidden="true" />
            {t("course.session.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-base-content/70">
            {focusSkill
              ? t("course.session.description_skill", { skill: skillName })
              : t("course.session.description")}
          </p>
        </div>
        {onClose && (
          <button type="button" className="btn btn-ghost btn-xs" onClick={onClose}>
            {t("course.session.close")}
          </button>
        )}
      </div>

      {!started && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="form-control">
            <span className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-base-content/70">
              {t("course.session.size")}
            </span>
            <select
              className="select select-xs"
              value={size}
              onChange={(event) => setSize(Number(event.target.value))}
            >
              {SESSION_SIZES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-accent btn-sm gap-1"
            onClick={() => void start()}
          >
            <ListChecks size={14} aria-hidden="true" />
            {t("course.session.start", { n: size })}
          </button>
        </div>
      )}

      {started && loading && (
        <div className="flex items-center gap-2 py-4 text-xs text-base-content/60">
          <span className="loading loading-spinner loading-xs" />
          {t("course.session.loading")}
        </div>
      )}

      {started && !loading && question && (
        <>
          <p className="text-[11px] text-base-content/60">
            {t("course.session.progress", {
              current: index + 1,
              total: size,
            })}
          </p>
          {!graded && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-base-content/60">
              <span>{t("course.session.confidence")}</span>
              <button
                type="button"
                className={`btn btn-xs ${confidence === "sure" ? "btn-active" : "btn-ghost"}`}
                onClick={() => setConfidence("sure")}
              >
                {t("course.session.confidence_sure")}
              </button>
              <button
                type="button"
                className={`btn btn-xs ${confidence === "unsure" ? "btn-active" : "btn-ghost"}`}
                onClick={() => setConfidence("unsure")}
              >
                {t("course.session.confidence_unsure")}
              </button>
            </div>
          )}
          <CourseQuizQuestion
            question={question}
            answer={answer}
            graded={graded}
            judging={Boolean(answer?.judging)}
            judgeError={answer?.judgeError || ""}
            onRetryJudge={() =>
              judgeOpen(question, String(answer?.text || "").trim())
            }
            onToggleOption={(optionIndex) =>
              updateAnswer({
                selection: toggleQuizOption(question, answer, optionIndex)
                  .selection,
              })
            }
            onChange={handleChange}
            allowReset={false}
            footer={
              graded ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm ml-auto"
                  onClick={() => void advance()}
                >
                  {index + 1 >= size
                    ? t("course.session.finish")
                    : t("course.session.next")}
                </button>
              ) : null
            }
          />
        </>
      )}

      {finished && (
        <div className="rounded-xl border border-base-300 bg-base-100 p-4">
          <p className="text-sm font-semibold text-base-content">
            {t("course.session.summary", {
              correct,
              total: results.length,
            })}
          </p>
          {results.some((row) => !row.correct) && (
            <p className="mt-1 text-xs text-base-content/70">
              {t("course.session.wrong_hint")}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              className="btn btn-ghost btn-xs gap-1"
              onClick={() => void start()}
            >
              <RefreshCw size={12} aria-hidden="true" />
              {t("course.session.again")}
            </button>
          </div>
        </div>
      )}

      {started && error && (
        <p className="text-sm text-base-content/70">{error}</p>
      )}
    </div>
  );
}
