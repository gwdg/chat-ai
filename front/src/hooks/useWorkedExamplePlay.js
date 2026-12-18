import { useEffect, useRef, useState } from "react";

import { createBackendClient } from "../apis/openaiClient";
import { getModelIds } from "../apis/modelIds";
import {
  recordWorkedExampleFeedback,
  syncCourseQuiz,
} from "../apis/saiaGaia";
import { brandModelPolicy } from "../config/brandPolicy";
import { getDefaultSettings } from "../utils/conversationUtils";
import {
  buildWorkedExampleTutorMessages,
  isContinueCommand,
} from "../utils/workedExampleTutor";
import { useCourseProgress } from "../components/Course/CourseProgressContext";
import { useCourseProgressConsent } from "./useCourseProgressConsent";
import { newQuizAttemptId } from "./useQuizFeedback";
import { judgeOpenAnswer } from "../utils/openAnswerJudge";
import {
  answerWorkedExampleQuestion,
  revealNextWorkedExampleEvent,
  skipWorkedExampleQuestion,
} from "../utils/workedExamples";

/**
 * Drives one worked-example session: reveal the next event, judge an answer
 * with the LLM judge, skip a question and persist every change through `save`.
 * Shared by the course page player and the chat's embedded player.
 */
async function tutorSettings(course) {
  const defaults = getDefaultSettings();
  const personaModel =
    typeof course?.persona?.model === "string"
      ? course.persona.model
      : course?.persona?.model?.id;
  // A brand may pin several equivalent ids (`deepseek-…` and `bridge/deepseek-…`)
  // because a gateway exposes the same model under either name. Sending the first
  // one blindly fails with the gateway's `404 Unknown model/service` when this
  // deployment lists only the other spelling, so prefer the candidate it offers.
  const { candidates } = brandModelPolicy();
  let model = candidates[0] || personaModel || defaults.model?.id;
  if (candidates.length > 1) {
    const offered = await getModelIds();
    const available = candidates.find((id) => offered?.has(id));
    if (available) model = available;
  }
  const temperature = Number(course?.persona?.temperature);
  const topP = Number(course?.persona?.top_p);
  return {
    model,
    temperature: Number.isFinite(temperature) ? temperature : 0.4,
    top_p: Number.isFinite(topP) && topP > 0 ? topP : 1,
  };
}

function messageId() {
  return `tutor-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useWorkedExamplePlay({
  example,
  session,
  save,
  update,
  course,
}) {
  const consent = useCourseProgressConsent();
  const { refresh: refreshProgress } = useCourseProgress();
  const [judging, setJudging] = useState(null);
  const [judgeError, setJudgeError] = useState(null);
  const [tutorBusy, setTutorBusy] = useState(false);
  const [tutorError, setTutorError] = useState("");
  const [tutorDraft, setTutorDraft] = useState("");
  const abortRef = useRef(null);
  const sessionId = session?.id || "";

  useEffect(() => {
    setJudging(null);
    setJudgeError(null);
    setTutorBusy(false);
    setTutorError("");
    setTutorDraft("");
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, [sessionId]);

  useEffect(
    () => () => {
      if (abortRef.current) abortRef.current.abort();
    },
    [],
  );

  const reveal = () => {
    if (!example || !session) return;
    const result = revealNextWorkedExampleEvent(example, session);
    if (result.changed) save(result.session);
  };

  // A fresh session starts with only the course intro visible, so the tutor
  // would answer from the infotext alone until the learner presses "Weiter".
  // Reveal the first event on start, so the first section is visible right away.
  useEffect(() => {
    if (!example || !session || session.state !== "active") return;
    if (Number(session.nextEventIndex || 0) > 0) return;
    reveal();
    // `revealNextWorkedExampleEvent` is pure; `reveal` re-runs on a new session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [example?.id, session?.id, session?.state, Number(session?.nextEventIndex || 0)]);

  const answer = async (eventIndex, value) => {
    if (!example || !session) return;
    const event = (example.content || [])[eventIndex];
    const reference =
      event?.type === "question" ? String(event.answer || "").trim() : "";
    setJudgeError(null);
    let evaluation = null;
    if (reference) {
      setJudging({ sessionId, eventIndex });
      try {
        evaluation = await judgeOpenAnswer({
          question: event.question,
          referenceAnswer: reference,
          studentAnswer: value,
        });
      } catch (error) {
        setJudging(null);
        setJudgeError({
          sessionId,
          eventIndex,
          message:
            error instanceof Error ? error.message : "The answer was not checked.",
        });
        return;
      }
      setJudging(null);
    }
    let next = answerWorkedExampleQuestion(example, session, eventIndex, value);
    if (next === session) return;
    if (evaluation && next.answers?.[eventIndex]) {
      next = {
        ...next,
        answers: {
          ...next.answers,
          [eventIndex]: {
            ...next.answers[eventIndex],
            evaluation,
          },
        },
      };
    }
    save(next);
    if (
      evaluation &&
      consent &&
      course?.id &&
      example?.id &&
      Array.isArray(example.skills) &&
      example.skills.length > 0
    ) {
      void (async () => {
        try {
          await syncCourseQuiz(course);
          const recorded = await recordWorkedExampleFeedback({
            courseId: course.id,
            exampleId: example.id,
            eventIndex,
            verdict: evaluation.verdict,
            correct: evaluation.correct,
            score: evaluation.correctness,
            skills: example.skills,
            clientAttemptId: newQuizAttemptId(),
          });
          if (recorded) refreshProgress?.();
        } catch {
          // The local worked example stays usable when the service is offline.
        }
      })();
    }
  };

  const skip = (eventIndex) => {
    if (!example || !session) return;
    const next = skipWorkedExampleQuestion(example, session, eventIndex);
    if (next !== session) save(next);
  };

  const sendTutorMessage = async (value) => {
    const message = String(value ?? "").trim();
    if (!message || !example || !session || tutorBusy) return;
    if (isContinueCommand(message, example, session)) {
      reveal();
      return;
    }
    const settings = await tutorSettings(course);
    if (!settings.model) {
      setTutorError("No model is configured for the course tutor.");
      return;
    }
    const now = Date.now();
    const userMessage = {
      id: messageId(),
      role: "user",
      content: message,
      at: now,
    };
    const applyUpdate =
      update ||
      ((_id, updater) => {
        const next = updater(session);
        if (next && next !== session) save(next);
      });
    applyUpdate(session.id, (current) => ({
      ...current,
      tutorMessages: [...(current.tutorMessages || []), userMessage],
      updatedAt: now,
    }));
    const messages = buildWorkedExampleTutorMessages({
      course,
      example,
      session,
      userMessage: message,
    });
    setTutorBusy(true);
    setTutorError("");
    setTutorDraft("");
    const controller = new AbortController();
    abortRef.current = controller;
    let answer = "";
    try {
      const client = createBackendClient(90000);
      const stream = await client.chat.completions.create(
        {
          model: settings.model,
          messages,
          temperature: settings.temperature,
          top_p: settings.top_p,
          stream: true,
          stream_options: { include_usage: true },
        },
        { signal: controller.signal },
      );
      for await (const chunk of stream) {
        const delta = chunk?.choices?.[0]?.delta;
        const part = typeof delta?.content === "string" ? delta.content : "";
        if (part) {
          answer += part;
          setTutorDraft(answer);
        }
      }
      if (answer.trim()) {
        const assistantMessage = {
          id: messageId(),
          role: "assistant",
          content: answer.trim(),
          at: Date.now(),
        };
        applyUpdate(session.id, (current) => ({
          ...current,
          tutorMessages: [
            ...(current.tutorMessages || []),
            assistantMessage,
          ],
          updatedAt: Date.now(),
        }));
      }
    } catch (error) {
      if (error?.name === "AbortError") return;
      setTutorError(
        error instanceof Error
          ? error.message
          : "The tutor could not answer.",
      );
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setTutorBusy(false);
      setTutorDraft("");
    }
  };

  return {
    reveal,
    answer,
    skip,
    sendTutorMessage,
    tutorBusy,
    tutorError,
    tutorDraft,
    judgingEventIndex: judging?.sessionId === sessionId ? judging.eventIndex : null,
    judgeError: judgeError?.sessionId === sessionId ? judgeError.message : "",
  };
}
