import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { FileText, Play, RotateCcw } from "lucide-react";

import MarkdownRenderer from "../../../../../components/Conversation/MessageAssistant/MarkdownRenderer";
import CourseWorkedExamplePlayer from "../../../../../components/Course/CourseWorkedExamplePlayer";
import { useWorkedExamplePlay } from "../../../../../hooks/useWorkedExamplePlay";
import { useWorkedExamples } from "../../../../../hooks/useWorkedExamples";
import { ensureCourse } from "../../../../../utils/courseCatalog";
import {
  latestWorkedExampleSession,
  workedExampleImageResolver,
} from "../../../../../utils/workedExamples";
import { skillMapOf, skillNamesOf } from "./courseMaterialText";
import {
  findWorkedExample,
  parseWorkedExampleFence,
} from "./courseWorkedExamplePrompt";

/**
 * A worked example embedded in a chat reply. The fenced block carries only the
 * course id and the example id; the example comes from the course document.
 * The card shows the public description only and starts the step player right
 * inside the chat, sharing its local session history with the course page.
 */
export default function CourseWorkedExampleBlock({ source }) {
  const { t } = useTranslation();
  const payload = useMemo(() => parseWorkedExampleFence(source), [source]);
  const [state, setState] = useState({ status: "loading" });
  const [activeSessionId, setActiveSessionId] = useState("");
  const [confirmRestart, setConfirmRestart] = useState(false);
  const courseId = payload?.course || "";
  const { sessions, start, save, update } = useWorkedExamples(courseId);

  useEffect(() => {
    let cancelled = false;
    setActiveSessionId("");
    setConfirmRestart(false);
    if (!payload) {
      setState({ status: "invalid" });
      return () => {};
    }
    setState({ status: "loading" });
    ensureCourse(payload.course)
      .then((course) => {
        if (cancelled) return;
        const example = findWorkedExample(course, payload.id);
        setState(
          example
            ? { status: "ready", course, example }
            : { status: "missing", course },
        );
      })
      .catch((error) => {
        if (!cancelled) setState({ status: "error", error });
      });
    return () => {
      cancelled = true;
    };
  }, [payload?.course, payload?.id]);

  const example = state.status === "ready" ? state.example : null;
  const course = state.status === "ready" ? state.course : null;
  const session =
    sessions.find((item) => item.id === activeSessionId) || null;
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
  } = useWorkedExamplePlay({ example, session, save, update, course });

  if (state.status === "invalid" || state.status === "error") {
    return (
      <p
        className="my-2 text-xs text-base-content/60"
        data-guide="course-worked-example-block"
      >
        {t("course.worked_examples.block_error")}
      </p>
    );
  }

  if (state.status === "missing") {
    return (
      <p
        className="my-2 text-xs text-base-content/60"
        data-guide="course-worked-example-block"
      >
        {t("course.worked_examples.block_missing")}{" "}
        <Link
          to={`/course/${state.course.id}`}
          className="text-info hover:underline"
        >
          {t("course.open_course")}
        </Link>
      </p>
    );
  }

  if (state.status === "loading") {
    return (
      <p
        className="my-2 flex items-center gap-2 text-xs text-base-content/60"
        data-guide="course-worked-example-block"
      >
        <span className="loading loading-spinner loading-xs" />
        {t("course.worked_examples.block_loading")}
      </p>
    );
  }

  if (session && example) {
    return (
      <div
        className="my-3 rounded-xl border border-base-300 bg-base-100 p-4"
        data-guide="course-worked-example-block"
      >
        <CourseWorkedExamplePlayer
          example={example}
          course={course}
          session={session}
          readOnly={session.state === "archived"}
          onBack={() => setActiveSessionId("")}
          onReveal={reveal}
          onAnswer={answer}
          onSkip={skip}
          onTutorSend={sendTutorMessage}
          tutorBusy={tutorBusy}
          tutorError={tutorError}
          tutorDraft={tutorDraft}
          onRestart={() => {
            const current = latestWorkedExampleSession(sessions, example.id);
            if (
              current &&
              (current.nextEventIndex > 0 || current.state === "completed")
            ) {
              setConfirmRestart(true);
              return;
            }
            const next = start(example.id, { restart: true });
            if (next) setActiveSessionId(next.id);
          }}
          judgingEventIndex={judgingEventIndex}
          judgeError={judgeError}
        />
      </div>
    );
  }

  const latest = latestWorkedExampleSession(sessions, example.id);
  const canResume = Boolean(
    latest && (latest.nextEventIndex > 0 || latest.state === "completed"),
  );
  const skillNames = skillNamesOf(example, skillMapOf(course));
  const steps = (example.content || []).filter(
    (event) => event.type === "step",
  ).length;
  const questions = (example.content || []).filter(
    (event) => event.type === "question",
  ).length;
  const openSession = () => {
    const next = start(example.id);
    if (next) setActiveSessionId(next.id);
  };
  const requestRestart = () => {
    if (canResume) {
      setConfirmRestart(true);
      return;
    }
    const next = start(example.id, { restart: true });
    if (next) setActiveSessionId(next.id);
  };
  const confirmRestartNow = () => {
    const next = start(example.id, { restart: true });
    setConfirmRestart(false);
    if (next) setActiveSessionId(next.id);
  };

  return (
    <div
      className="my-3 flex flex-col gap-3 rounded-xl border border-base-300 bg-base-100 p-4"
      data-guide="course-worked-example-block"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-base-content">
          <FileText size={15} className="text-accent" aria-hidden="true" />
          {example.title}
        </h4>
        <span className="badge badge-ghost badge-xs">
          {t("course.worked_examples.block_counts", {
            steps,
            questions,
          })}
        </span>
      </div>
      {example.infotext && (
        <div className="text-xs text-base-content/70">
          <MarkdownRenderer
            isLoading={false}
            resolveImage={workedExampleImageResolver(example)}
          >
            {example.infotext}
          </MarkdownRenderer>
        </div>
      )}
      {skillNames.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {skillNames.map((name) => (
            <li key={name} className="badge badge-ghost badge-xs">
              {name}
            </li>
          ))}
        </ul>
      )}
      {canResume && latest && (
        <p className="text-[11px] text-base-content/60">
          {latest.state === "completed"
            ? t("course.worked_examples.state_completed")
            : t("course.worked_examples.progress", {
                done: latest.nextEventIndex,
                total: example.content.length,
              })}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className="btn btn-accent btn-sm gap-1"
          onClick={openSession}
          data-guide="course-worked-example-start"
        >
          <Play size={13} aria-hidden="true" />
          {canResume
            ? latest.state === "completed"
              ? t("course.worked_examples.view")
              : t("course.worked_examples.continue")
            : t("course.worked_examples.start")}
        </button>
        {latest && (
          <button
            type="button"
            className="btn btn-ghost btn-sm gap-1"
            onClick={requestRestart}
          >
            <RotateCcw size={13} aria-hidden="true" />
            {t("course.worked_examples.restart")}
          </button>
        )}
        <Link
          to={`/course/${course.id}?tab=worked-examples&example=${encodeURIComponent(example.id)}`}
          className="btn btn-ghost btn-sm"
        >
          {t("course.worked_examples.open_course_page")}
        </Link>
      </div>

      {confirmRestart && (
        <div
          role="dialog"
          aria-modal="true"
          className="rounded-xl border border-base-300 bg-base-200 p-3"
        >
          <p className="text-xs font-semibold text-base-content">
            {t("course.worked_examples.restart_confirm_title")}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-base-content/70">
            {t("course.worked_examples.restart_confirm")}
          </p>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => setConfirmRestart(false)}
            >
              {t("course.worked_examples.cancel")}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={confirmRestartNow}
            >
              {t("course.worked_examples.restart")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
