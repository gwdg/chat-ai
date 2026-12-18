import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Download,
  History,
  Play,
  RotateCcw,
} from "lucide-react";

import MarkdownRenderer from "../Conversation/MessageAssistant/MarkdownRenderer";
import { useWorkedExamples } from "../../hooks/useWorkedExamples";
import { useWorkedExamplePlay } from "../../hooks/useWorkedExamplePlay";
import {
  activeWorkedExamples,
  latestWorkedExampleSession,
  workedExampleImageResolver,
  workedExampleSessionsFor,
} from "../../utils/workedExamples";
import CourseWorkedExamplePlayer from "./CourseWorkedExamplePlayer";

const formatDate = (value, language) => {
  if (!value) return "";
  try {
    return new Date(value).toLocaleString(language || undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return new Date(value).toLocaleString();
  }
};

function ExampleCard({
  example,
  course,
  sessions,
  trainer,
  onStart,
  onOpen,
  onRestart,
  onHistory,
  onDownload,
}) {
  const { t, i18n } = useTranslation();
  const skillNames = useMemo(() => {
    const map = new Map(
      (course?.skillsDoc?.skills || []).map((skill) => [skill.key, skill.name]),
    );
    return (example.skills || []).map((key) => map.get(key) || key);
  }, [course, example]);
  const latest = latestWorkedExampleSession(sessions, example.id);
  const canResume = Boolean(latest && (latest.nextEventIndex > 0 || latest.state === "completed"));
  const latestLabel =
    latest?.state === "completed"
      ? t("course.worked_examples.view")
      : t("course.worked_examples.continue");

  return (
    <article
      className="flex flex-col rounded-xl border border-base-300 bg-base-100 p-4"
      data-guide="course-worked-example-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="text-sm font-semibold text-base-content">
          {example.title}
        </h4>
        {trainer && (
          <span
            className={`badge badge-sm ${
              example.status === "active"
                ? "badge-success"
                : example.status === "archived"
                  ? "badge-ghost"
                  : "badge-warning"
            }`}
          >
            {t(`course.worked_examples.status_${example.status}`)}
          </span>
        )}
      </div>

      {example.infotext && (
        <div className="mt-2 line-clamp-4 text-xs text-base-content/70">
          <MarkdownRenderer
            isLoading={false}
            resolveImage={workedExampleImageResolver(example)}
          >
            {example.infotext}
          </MarkdownRenderer>
        </div>
      )}

      {skillNames.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {skillNames.map((name) => (
            <li key={name} className="badge badge-ghost badge-xs">
              {name}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className="btn btn-ghost btn-xs gap-1"
          onClick={() => onDownload(example)}
          aria-label={t("course.worked_examples.download_aria", {
            name: example.title,
          })}
          title={t("course.worked_examples.download")}
        >
          <Download size={13} aria-hidden="true" />
          {t("course.worked_examples.download")}
        </button>
      </div>

      {!trainer && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {canResume ? (
            <button
              type="button"
              className="btn btn-primary btn-sm gap-1"
              onClick={() => onOpen(latest)}
              data-guide="course-worked-example-start"
            >
              <Play size={13} aria-hidden="true" />
              {latestLabel}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm gap-1"
              onClick={() => onStart(example)}
              data-guide="course-worked-example-start"
            >
              <Play size={13} aria-hidden="true" />
              {t("course.worked_examples.start")}
            </button>
          )}
          {latest && (
            <button
              type="button"
              className="btn btn-ghost btn-sm gap-1"
              onClick={() => onRestart(example)}
            >
              <RotateCcw size={13} aria-hidden="true" />
              {t("course.worked_examples.restart")}
            </button>
          )}
          {sessions.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm gap-1"
              onClick={() => onHistory(example)}
            >
              <History size={13} aria-hidden="true" />
              {t("course.worked_examples.history")}
            </button>
          )}
          {latest && (
            <span className="text-[11px] text-base-content/70">
              {latest.state === "completed"
                ? t("course.worked_examples.state_completed")
                : t("course.worked_examples.progress", {
                    done: latest.nextEventIndex,
                    total: example.content.length,
                  })}
              {latest.updatedAt
                ? ` · ${formatDate(latest.updatedAt, i18n.language)}`
                : ""}
            </span>
          )}
        </div>
      )}
    </article>
  );
}

/**
 * The course page's worked-examples tab: the overview, a session player and
 * the local history. Progress lives only in this browser (localStorage), like
 * the planner and the mistake notebook.
 */
export default function CourseWorkedExamples({
  course,
  initialExampleId = "",
  trainer = false,
}) {
  const { t, i18n } = useTranslation();
  const examples = useMemo(
    () =>
      trainer
        ? course.workedExamples || []
        : activeWorkedExamples(course.workedExamples),
    [course.workedExamples, trainer],
  );
  const { sessions, start, save, update, listFor } = useWorkedExamples(course.id);
  const [activeSessionId, setActiveSessionId] = useState("");
  const [historyExample, setHistoryExample] = useState(null);
  const [restartExample, setRestartExample] = useState(null);
  const [handledInitial, setHandledInitial] = useState("");

  const activeSession = useMemo(
    () => sessions.find((session) => session.id === activeSessionId) || null,
    [sessions, activeSessionId],
  );
  const activeExample = useMemo(
    () =>
      activeSession
        ? examples.find((example) => example.id === activeSession.exampleId) ||
          null
        : null,
    [examples, activeSession],
  );
  const {
    reveal,
    answer,
    skip,
    sendTutorMessage,
    tutorBusy,
    tutorError,
    tutorDraft,
    judgingEventIndex,
    judgeError,
  } = useWorkedExamplePlay({
    example: activeExample,
    session: activeSession,
    save,
    update,
    course,
  });

  const openExample = (example, { restart = false } = {}) => {
    if (!example || trainer) return;
    const session = start(example.id, { restart });
    if (session) setActiveSessionId(session.id);
  };

  useEffect(() => {
    const wanted = String(initialExampleId || "").trim();
    if (!wanted || trainer) return;
    if (handledInitial === wanted) return;
    const example = examples.find((item) => item.id === wanted);
    if (!example) return;
    setHandledInitial(wanted);
    const session = start(example.id);
    if (session) setActiveSessionId(session.id);
    // Only start once when the route asks for one example.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialExampleId, examples, trainer, handledInitial]);

  const requestRestart = (example) => {
    const existing = latestWorkedExampleSession(sessions, example.id);
    if (existing && (existing.nextEventIndex > 0 || existing.state === "completed")) {
      setRestartExample(example);
      return;
    }
    openExample(example, { restart: true });
  };

  const confirmRestart = () => {
    if (restartExample) {
      openExample(restartExample, { restart: true });
    }
    setRestartExample(null);
  };

  const handleDownload = async (example) => {
    const labels = {
      intro: t("course.worked_examples.print_intro"),
      step: t("course.worked_examples.step"),
      info: t("course.worked_examples.thoughts"),
      example: t("course.worked_examples.example"),
      question: t("course.worked_examples.question"),
    };
    try {
      const { printWorkedExample } = await import(
        "../../utils/printWorkedExample.jsx"
      );
      await printWorkedExample(example, labels);
    } catch (error) {
      console.warn("Could not print worked example", error);
    }
  };

  const openHistorySession = (session) => {
    setActiveSessionId(session.id);
    setHistoryExample(null);
  };

  if (trainer) {
    return (
      <div data-guide="course-worked-examples" className="flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-semibold text-base-content">
            {t("course.worked_examples.title")}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-base-content/70">
            {t("course.worked_examples.description_review")}
          </p>
        </div>
        {examples.length === 0 ? (
          <p className="rounded-xl border border-dashed border-base-300 px-4 py-6 text-sm text-base-content/70">
            {t("course.worked_examples.empty")}
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {examples.map((example) => (
              <ExampleCard
                key={example.id}
                example={example}
                course={course}
                sessions={[]}
                trainer
                onDownload={handleDownload}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (activeSession && activeExample) {
    const readOnly = activeSession.state === "archived";
    return (
      <CourseWorkedExamplePlayer
        example={activeExample}
        course={course}
        session={activeSession}
        readOnly={readOnly}
        onBack={() => setActiveSessionId("")}
        onReveal={reveal}
        onAnswer={answer}
        onSkip={skip}
        onTutorSend={sendTutorMessage}
        tutorBusy={tutorBusy}
        tutorError={tutorError}
        tutorDraft={tutorDraft}
        onRestart={requestRestart}
        onDownload={handleDownload}
        judgingEventIndex={judgingEventIndex}
        judgeError={judgeError}
      />
    );
  }

  const historySessions = historyExample
    ? listFor(historyExample.id)
    : [];

  return (
    <div data-guide="course-worked-examples" className="flex flex-col gap-4">
      <div>
        <h3 className="text-sm font-semibold text-base-content">
          {t("course.worked_examples.title")}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-base-content/70">
          {t("course.worked_examples.description")}
        </p>
      </div>

      {examples.length === 0 ? (
        <p className="rounded-xl border border-dashed border-base-300 px-4 py-6 text-sm text-base-content/70">
          {t("course.worked_examples.empty")}
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {examples.map((example) => (
            <ExampleCard
              key={example.id}
              example={example}
              course={course}
              sessions={workedExampleSessionsFor(sessions, example.id)}
              trainer={false}
              onStart={(item) => openExample(item)}
              onOpen={(session) => setActiveSessionId(session.id)}
              onRestart={requestRestart}
              onHistory={(item) => setHistoryExample(item)}
              onDownload={handleDownload}
            />
          ))}
        </div>
      )}

      {restartExample && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-md rounded-box bg-base-100 p-4 shadow-xl">
            <h3 className="text-sm font-semibold text-base-content">
              {t("course.worked_examples.restart_confirm_title")}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-base-content/70">
              {t("course.worked_examples.restart_confirm")}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRestartExample(null)}
              >
                {t("course.worked_examples.cancel")}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={confirmRestart}
              >
                {t("course.worked_examples.restart")}
              </button>
            </div>
          </div>
        </div>
      )}

      {historyExample && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="flex max-h-[80vh] w-full max-w-lg flex-col gap-3 overflow-auto rounded-box bg-base-100 p-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-base-content">
                  {t("course.worked_examples.history_title")}
                </h3>
                <p className="text-xs text-base-content/60">
                  {historyExample.title}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => setHistoryExample(null)}
              >
                {t("course.worked_examples.close")}
              </button>
            </div>
            {historySessions.length === 0 ? (
              <p className="text-xs text-base-content/60">
                {t("course.worked_examples.history_empty")}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {historySessions.map((session) => (
                  <li
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-base-300 p-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-base-content">
                        {formatDate(session.updatedAt, i18n.language)}
                      </p>
                      <p className="text-[11px] text-base-content/60">
                        {t(`course.worked_examples.state_${session.state}`)} ·{" "}
                        {t("course.worked_examples.progress", {
                          done: session.nextEventIndex,
                          total: historyExample.content.length,
                        })}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => openHistorySession(session)}
                    >
                      {t("course.worked_examples.open_session")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
