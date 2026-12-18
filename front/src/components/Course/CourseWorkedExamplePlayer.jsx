import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Download,
  MessageSquare,
  Play,
  RotateCcw,
  Send,
} from "lucide-react";

import MarkdownRenderer from "../Conversation/MessageAssistant/MarkdownRenderer";
import OpenAnswerEvaluation from "./OpenAnswerEvaluation";
import {
  awaitingWorkedExampleQuestion,
  workedExampleAtEnd,
  workedExampleImageResolver,
  workedExampleOutline,
  visibleWorkedExampleEvents,
} from "../../utils/workedExamples";

const Markdown = ({ content, example }) =>
  content ? (
    <MarkdownRenderer
      isLoading={false}
      resolveImage={workedExampleImageResolver(example)}
    >
      {content}
    </MarkdownRenderer>
  ) : null;

function TutorChat({
  example,
  session,
  readOnly,
  busy,
  error,
  draft,
  onSend,
}) {
  const { t } = useTranslation();
  const [value, setValue] = useState("");
  const messages = Array.isArray(session?.tutorMessages)
    ? session.tutorMessages
    : [];
  const submit = async () => {
    const text = value.trim();
    if (!text || busy || readOnly) return;
    setValue("");
    await onSend?.(text);
  };

  return (
    <section
      className="flex flex-col gap-3 rounded-xl border border-base-300 bg-base-100 p-4"
      data-guide="course-worked-example-tutor"
    >
      <div>
        <h4 className="flex items-center gap-1.5 text-sm font-semibold text-base-content">
          <MessageSquare size={14} className="text-accent" aria-hidden="true" />
          {t("course.worked_examples.tutor_title")}
        </h4>
        <p className="mt-1 text-xs leading-relaxed text-base-content/70">
          {t("course.worked_examples.tutor_hint")}
        </p>
      </div>
      {messages.length === 0 && !busy && !draft && (
        <p className="text-xs text-base-content/60">
          {t("course.worked_examples.tutor_empty")}
        </p>
      )}
      {messages.length > 0 && (
        <div className="flex flex-col gap-3">
          {messages.map((message) => (
            <div
              key={message.id || `${message.role}-${message.at}`}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-3 py-2 text-sm ${
                  message.role === "user"
                    ? "bg-primary text-primary-content"
                    : "bg-base-200 text-base-content"
                }`}
              >
                {message.role === "user" ? (
                  <p className="whitespace-pre-wrap">{message.content}</p>
                ) : (
                  <Markdown content={message.content} example={example} />
                )}
              </div>
            </div>
          ))}
          {(busy || draft) && (
            <div className="flex justify-start">
              <div className="max-w-[90%] rounded-xl bg-base-200 px-3 py-2 text-sm text-base-content">
                {draft ? (
                  <Markdown content={draft} example={example} />
                ) : (
                  <span className="flex items-center gap-2 text-xs text-base-content/70">
                    <span className="loading loading-dots loading-xs" />
                    {t("course.worked_examples.tutor_busy")}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-error">
          {t("course.worked_examples.tutor_error", { reason: error })}
        </p>
      )}
      {!readOnly && (
        <div className="flex flex-col gap-2">
          <textarea
            className="textarea textarea-bordered min-h-20 w-full text-sm"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            aria-label={t("course.worked_examples.tutor_placeholder")}
            placeholder={t("course.worked_examples.tutor_placeholder")}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-base-content/50">
              {t("course.worked_examples.tutor_continue_hint")}
            </span>
            <button
              type="button"
              className="btn btn-accent btn-sm gap-1"
              disabled={!value.trim() || busy}
              onClick={() => void submit()}
            >
              <Send size={13} aria-hidden="true" />
              {t("course.worked_examples.tutor_send")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function QuestionCard({
  event,
  eventIndex,
  answer,
  active,
  readOnly,
  judging = false,
  judgeError = "",
  example,
  onAnswer,
  onSkip,
}) {
  const { t } = useTranslation();
  const [value, setValue] = useState("");

  useEffect(() => {
    setValue("");
  }, [event.id]);

  const answered = Boolean(answer && !answer.skipped);
  const skipped = Boolean(answer?.skipped);

  return (
    <section
      className="rounded-xl border border-base-300 bg-base-100 p-4"
      data-guide="course-worked-example-question"
    >
      <p className="text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
        {t("course.worked_examples.question")}
      </p>
      <div className="mt-2">
        <Markdown content={event.question} example={example} />
      </div>

      {answered && (
        <div className="mt-3 flex flex-col gap-2">
          <p className="text-xs font-semibold text-base-content">
            {t("course.worked_examples.your_answer")}
          </p>
          <p className="whitespace-pre-wrap rounded-lg bg-base-200 px-3 py-2 text-sm leading-relaxed text-base-content">
            {answer.text}
          </p>
          {answer.evaluation && (
            <OpenAnswerEvaluation evaluation={answer.evaluation} />
          )}
        </div>
      )}

      {skipped && (
        <p className="mt-3 text-xs italic text-base-content/60">
          {t("course.worked_examples.skipped")}
        </p>
      )}

      {!answer && active && !readOnly && (
        <div className="mt-3 flex flex-col gap-2">
          <textarea
            className="textarea textarea-bordered min-h-24 w-full text-sm"
            value={value}
            disabled={judging}
            onChange={(changeEvent) => setValue(changeEvent.target.value)}
            aria-label={t("course.worked_examples.answer_label")}
            placeholder={t("course.worked_examples.answer_placeholder")}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-accent btn-sm gap-1"
              disabled={!value.trim() || judging}
              onClick={() => onAnswer?.(eventIndex, value)}
            >
              {t("course.worked_examples.submit_answer")}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={judging}
              onClick={() => onSkip?.(eventIndex)}
            >
              {t("course.worked_examples.skip_question")}
            </button>
          </div>
          {(judging || judgeError) && (
            <OpenAnswerEvaluation
              judging={judging}
              error={judgeError}
              onRetry={() => onAnswer?.(eventIndex, value)}
            />
          )}
        </div>
      )}
    </section>
  );
}

function StepCard({ event, number, example }) {
  const { t } = useTranslation();
  const hasExample = Boolean(event.example);
  return (
    <section
      className="rounded-xl border border-base-300 bg-base-100 p-4"
      data-guide="course-worked-example-step"
    >
      <h3 className="flex items-baseline gap-2 text-sm font-semibold text-base-content">
        <span className="text-base-content/50">
          {t("course.worked_examples.step_number", { n: number })}
        </span>
        <span>{event.heading}</span>
      </h3>
      <div
        className={`mt-3 grid gap-4 ${hasExample ? "md:grid-cols-2" : "grid-cols-1"}`}
      >
        {event.thoughts && (
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
              {t("course.worked_examples.thoughts")}
            </p>
            <Markdown content={event.thoughts} example={example} />
          </div>
        )}
        {hasExample && (
          <div className="min-w-0 rounded-lg border border-base-300 bg-base-200 p-3">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-base-content/50">
              {t("course.worked_examples.example")}
            </p>
            <Markdown content={event.example} example={example} />
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * One worked-example session. The app advances one event at a time; a
 * question blocks until it is answered or skipped. Tutor-only `answer` and
 * `instruction` fields are never rendered here.
 */
export default function CourseWorkedExamplePlayer({
  example,
  course,
  session,
  readOnly = false,
  onBack,
  onReveal,
  onAnswer,
  onSkip,
  onRestart,
  onDownload,
  onTutorSend,
  tutorBusy = false,
  tutorError = "",
  tutorDraft = "",
  judgingEventIndex = null,
  judgeError = "",
}) {
  const { t } = useTranslation();
  const events = useMemo(
    () => visibleWorkedExampleEvents(example, session),
    [example, session],
  );
  const outline = useMemo(() => workedExampleOutline(example), [example]);
  const awaiting = awaitingWorkedExampleQuestion(example, session);
  const atEnd = workedExampleAtEnd(example, session);
  const completed = session?.state === "completed";
  const active = session?.state === "active";

  const skillNames = useMemo(() => {
    const map = new Map(
      (course?.skillsDoc?.skills || []).map((skill) => [skill.key, skill.name]),
    );
    return (example.skills || []).map((key) => map.get(key) || key);
  }, [course, example]);

  const lastRevealedStep = useMemo(() => {
    let last = -1;
    for (const item of outline) {
      if (item.eventIndex < (session?.nextEventIndex || 0)) last = item.eventIndex;
    }
    return last;
  }, [outline, session?.nextEventIndex]);

  const stepOrdinals = useMemo(() => {
    const map = new Map();
    let step = 0;
    (example.content || []).forEach((event, index) => {
      if (event.type === "step") {
        step += 1;
        map.set(index, step);
      }
    });
    return map;
  }, [example]);

  return (
    <div data-guide="course-worked-example-player" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm gap-1"
          onClick={onBack}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          {t("course.worked_examples.back")}
        </button>
        <div className="flex flex-wrap items-center gap-1.5">
          {onDownload && (
            <button
              type="button"
              className="btn btn-ghost btn-sm gap-1"
              onClick={() => onDownload(example)}
            >
              <Download size={14} aria-hidden="true" />
              {t("course.worked_examples.download")}
            </button>
          )}
          {onRestart && !readOnly && (
            <button
              type="button"
              className="btn btn-ghost btn-sm gap-1"
              onClick={() => onRestart(example)}
            >
              <RotateCcw size={14} aria-hidden="true" />
              {t("course.worked_examples.restart")}
            </button>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-base-content">
          {example.title}
        </h3>
        {skillNames.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1.5">
            {skillNames.map((name) => (
              <span key={name} className="badge badge-ghost badge-sm">
                {name}
              </span>
            ))}
          </div>
        )}
      </div>

      {readOnly && (
        <div role="status" className="alert alert-info text-sm">
          {t("course.worked_examples.readonly")}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        {outline.length > 0 && (
          <aside
            className="hidden lg:block"
            aria-label={t("course.worked_examples.outline")}
          >
            <ol className="flex flex-col gap-3 rounded-xl border border-base-300 bg-base-100 p-3">
              {outline.map((item) => {
                const done = item.eventIndex < lastRevealedStep;
                const current = item.eventIndex === lastRevealedStep;
                return (
                  <li
                    key={item.eventIndex}
                    className={`flex items-start gap-2 text-xs leading-snug ${
                      current
                        ? "font-semibold text-base-content"
                        : done
                          ? "text-base-content"
                          : "text-base-content/50"
                    }`}
                    aria-current={current ? "step" : undefined}
                  >
                    {done ? (
                      <CheckCircle2
                        size={14}
                        className="mt-0.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        size={14}
                        className="mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.heading}</span>
                  </li>
                );
              })}
            </ol>
          </aside>
        )}

        <div className="flex min-w-0 flex-col gap-4">
          {example.infotext && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <Markdown content={example.infotext} example={example} />
            </div>
          )}

          {events.map((event, index) =>
            event.type === "step" ? (
              <StepCard
                key={event.id || index}
                event={event}
                number={stepOrdinals.get(index) || 1}
                example={example}
              />
            ) : (
              <QuestionCard
                key={event.id || index}
                event={event}
                eventIndex={index}
                answer={session?.answers?.[index] || null}
                active={Boolean(awaiting && awaiting.eventIndex === index)}
                readOnly={readOnly}
                judging={judgingEventIndex === index}
                judgeError={judgingEventIndex === index ? judgeError : ""}
                example={example}
                onAnswer={onAnswer}
                onSkip={onSkip}
              />
            ),
          )}

          <TutorChat
            example={example}
            session={session}
            readOnly={readOnly}
            busy={tutorBusy}
            error={tutorError}
            draft={tutorDraft}
            onSend={onTutorSend}
          />

          {!readOnly && active && !awaiting && !atEnd && (
            <div className="flex justify-center">
              <button
                type="button"
                className="btn btn-primary btn-sm gap-1"
                onClick={() => onReveal?.()}
              >
                <Play size={14} aria-hidden="true" />
                {t("course.worked_examples.continue")}
              </button>
            </div>
          )}

          {completed && !readOnly && (
            <div
              role="status"
              className="flex flex-col items-center gap-2 rounded-xl border border-success/30 bg-success/10 p-4 text-center"
            >
              <p className="text-sm font-medium text-base-content">
                {t("course.worked_examples.completed")}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  className="btn btn-primary btn-sm gap-1"
                  onClick={() => onRestart?.(example)}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  {t("course.worked_examples.restart")}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={onBack}
                >
                  {t("course.worked_examples.back")}
                </button>
              </div>
            </div>
          )}

          {readOnly && active && atEnd && !awaiting && (
            <p className="text-center text-xs text-base-content/60">
              {t("course.worked_examples.readonly_end")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
