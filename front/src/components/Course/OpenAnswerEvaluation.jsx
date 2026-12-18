import { useTranslation } from "react-i18next";
import { Bot, CheckCircle2, CircleAlert, CircleHelp } from "lucide-react";

const VERDICT_KEY = {
  correct: "course.open_answer.verdict_correct",
  partially_correct: "course.open_answer.verdict_partially_correct",
  incorrect: "course.open_answer.verdict_incorrect",
};

const VERDICT_TONE = {
  correct: "border-success/40 bg-success/10 text-success",
  partially_correct: "border-warning/40 bg-warning/10 text-warning",
  incorrect: "border-error/40 bg-error/10 text-error",
};

const VERDICT_ICON = {
  correct: CheckCircle2,
  partially_correct: CircleHelp,
  incorrect: CircleAlert,
};

function ConceptList({ title, items }) {
  if (!items?.length) return null;
  return (
    <div>
      <p className="text-xs font-semibold text-base-content/80">{title}</p>
      <ul className="mt-1 list-disc pl-5 text-xs leading-relaxed text-base-content/80">
        {items.map((item, index) => (
          <li key={`${item}-${index}`}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Shared presentation of the LLM judge's verdict on an open answer. Used by the
 * course quiz, the practice session, the chat quiz card and worked examples.
 */
export default function OpenAnswerEvaluation({
  evaluation,
  judging = false,
  error = "",
  onRetry,
}) {
  const { t } = useTranslation();

  if (judging) {
    return (
      <p
        role="status"
        data-guide="open-answer-judging"
        className="flex items-center gap-2 rounded-lg bg-base-200 px-3 py-2 text-xs text-base-content/80"
      >
        <span className="loading loading-spinner loading-xs" aria-hidden="true" />
        {t("course.open_answer.judging")}
      </p>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        data-guide="open-answer-judge-error"
        className="flex flex-wrap items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-base-content/80"
      >
        <span>{t("course.open_answer.judge_error")}</span>
        {onRetry && (
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={onRetry}
          >
            {t("course.open_answer.retry")}
          </button>
        )}
      </div>
    );
  }

  if (!evaluation) return null;
  const verdict = VERDICT_TONE[evaluation.verdict]
    ? evaluation.verdict
    : "partially_correct";
  const Icon = VERDICT_ICON[verdict];
  const tone = VERDICT_TONE[verdict];
  return (
    <div
      data-guide="open-answer-evaluation"
      className="flex flex-col gap-3 rounded-lg border border-base-300 bg-base-100 p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`badge badge-outline gap-1 ${tone}`}
          data-guide="open-answer-verdict"
        >
          <Icon size={13} aria-hidden="true" />
          {t(VERDICT_KEY[verdict])}
        </span>
        <span className="flex items-center gap-1 text-[10px] text-base-content/70">
          <Bot size={12} aria-hidden="true" />
          {t("course.open_answer.ai_notice")}
        </span>
      </div>
      {evaluation.feedback && (
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-base-content/85">
          {evaluation.feedback}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <ConceptList
          title={t("course.open_answer.key_concepts_found")}
          items={evaluation.keyConceptsFound}
        />
        <ConceptList
          title={t("course.open_answer.missing_concepts")}
          items={evaluation.missingConcepts}
        />
        <ConceptList
          title={t("course.open_answer.misconceptions")}
          items={evaluation.misconceptions}
        />
      </div>
    </div>
  );
}
