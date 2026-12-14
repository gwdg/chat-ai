import { useCallback, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import {
  abortRequest,
  chatCompletions,
  onAbortRequest,
} from "../apis/chatCompletions";
import {
  getWorkspace,
  listEnabledTeamParticipants,
  useChatWorkspaces,
} from "../db/workspaceDb";
import { extractMessageText } from "../utils/conversationSummary";
import { selectTimeout } from "../Redux/reducers/userSettingsReducer";
import type { TeamParticipantRow } from "../db/dbTypes";
import {
  MAX_TEAM_TURNS,
  buildChairPayload,
  parseChairDecision,
} from "../team/prompt";
import { runParticipantTurn } from "../team/runTeamTurn";
import {
  listWorkspaceIndex,
  openTeamWorkspace,
} from "../team/workspaceAccess";
import { updateTeamRound } from "../team/roundStore";
import { resolveTeamLanguage } from "../team/language";

export const TEAM_RUN_EVENT = "chatai:team-run";
/** The React button: answer the conversation as it stands, without a new prompt. */
export const TEAM_STIMULUS_EVENT = "chatai:team-stimulus";
export const TEAM_STOP_EVENT = "chatai:team-stop";

const autoKey = (conversationId: string) => `chatai.team.auto:${conversationId}`;

export function teamAutoEnabled(conversationId: string): boolean {
  if (typeof localStorage === "undefined" || !conversationId) return true;
  return localStorage.getItem(autoKey(conversationId)) !== "false";
}

export function setTeamAutoEnabled(conversationId: string, enabled: boolean) {
  if (typeof localStorage === "undefined" || !conversationId) return;
  localStorage.setItem(autoKey(conversationId), enabled ? "true" : "false");
  window.dispatchEvent(new CustomEvent("chatai:team-auto-changed"));
}

/**
 * Runs a team round on one chat: an invisible chair picks a member, the member
 * answers into the transcript, repeat while the chair says so — at most
 * `MAX_TEAM_TURNS` members per round, and nothing after a stop.
 *
 * Mounted by `ChatPage`, so a round survives the right panel being folded.
 */
export function useTeamRound({
  conversationId,
  localState,
  setLocalState,
}: {
  conversationId?: string;
  localState: any;
  setLocalState: (updater: any) => void;
}) {
  const timeout = useSelector(selectTimeout);
  const { i18n } = useTranslation();
  const chatLinks = useChatWorkspaces(conversationId);
  const workspaceIds = [
    ...new Set((chatLinks || []).map((link: any) => link.workspaceId)),
  ];
  const workspaceKey = workspaceIds.join(",");

  const localStateRef = useRef(localState);
  localStateRef.current = localState;
  const runningRef = useRef(false);
  const cancelledRef = useRef(false);
  const workspaceKeyRef = useRef(workspaceKey);
  workspaceKeyRef.current = workspaceKey;
  const conversationRef = useRef(conversationId);
  conversationRef.current = conversationId;

  const stop = useCallback(() => {
    cancelledRef.current = true;
    abortRequest();
  }, []);

  const patchTurn = useCallback(
    (turnId: string, text: string, done = false) => {
      setLocalState((prev: any) => {
        if (!prev?.messages) return prev;
        let changed = false;
        const messages = prev.messages.map((message: any) => {
          if (message?.meta?.teamTurnId !== turnId) return message;
          changed = true;
          return {
            ...message,
            content: [{ type: "text", text }],
            loading: !done,
          };
        });
        return changed ? { ...prev, messages, flush: done } : prev;
      });
    },
    [setLocalState],
  );

  const addTurnMessage = useCallback(
    (member: TeamParticipantRow, turnId: string) => {
      setLocalState((prev: any) => {
        const messages = [...prev.messages];
        const last = messages[messages.length - 1];
        const emptyUser =
          last?.role === "user" &&
          !extractMessageText(last).trim() &&
          !last.loading;
        const message = {
          role: "assistant",
          content: [{ type: "text", text: "" }],
          loading: true,
          createdAt: Date.now(),
          meta: {
            teamParticipant: {
              id: member.id,
              slug: member.slug,
              name: member.name,
            },
            teamTurnId: turnId,
          },
        };
        // Keep the trailing empty user placeholder last: it is where the next
        // prompt lands, and an answer after it would look like a reply to nothing.
        const index = emptyUser ? messages.length - 1 : messages.length;
        messages.splice(index, 0, message);
        return { ...prev, messages, flush: true };
      });
    },
    [setLocalState],
  );

  const startRound = useCallback(async (
    { force = false, stimulus = false }: { force?: boolean; stimulus?: boolean } = {},
  ) => {
    if (runningRef.current) return;
    const conversation = conversationRef.current;
    const snapshot = localStateRef.current;
    if (!conversation || !snapshot) return;

    const ids = workspaceKeyRef.current ? workspaceKeyRef.current.split(",") : [];
    if (!ids.length) return;

    // Each workspace pins its own answer language and may pause its team. A paused
    // workspace contributes no members, but their own `enabled` flags stay as they
    // are, so switching the team back on restores the selection.
    const languages = new Map<string, "en" | "de">();
    const activeIds: string[] = [];
    for (const workspaceId of ids) {
      const row = await getWorkspace(workspaceId).catch(() => undefined);
      languages.set(
        workspaceId,
        resolveTeamLanguage(row?.teamLanguage, i18n.language),
      );
      if (row?.teamEnabled !== false) activeIds.push(workspaceId);
    }
    if (!activeIds.length) return;

    const members = await listEnabledTeamParticipants(activeIds);
    if (!members.length) return;

    // Only answer to a finished user turn. An aborted or failed turn leaves an
    // empty/erroring answer, and a round on top of it would answer nothing. The
    // stimulus button ("React") deliberately skips this: the user asked the team to
    // answer the conversation as it stands, even when a teammate spoke last.
    const conversational = (snapshot.messages || []).filter(
      (message: any) => message?.role === "user" || message?.role === "assistant",
    );
    if (force) {
      const hasUser = conversational.some(
        (message: any) =>
          message?.role === "user" && extractMessageText(message).trim(),
      );
      if (!hasUser) return;
    } else {
      const lastAnswer = [...conversational]
        .reverse()
        .find((message: any) => message?.role === "assistant");
      if (
        !lastAnswer ||
        lastAnswer.loading ||
        lastAnswer.meta?.error ||
        !extractMessageText(lastAnswer).trim()
      ) {
        return;
      }
      // The message that ended the turn is a teammate's: the chair already spoke.
      if (lastAnswer.meta?.teamParticipant) return;
    }

    runningRef.current = true;
    cancelledRef.current = false;
    updateTeamRound({ running: true, turn: 0, speaker: null });

    const model =
      (typeof snapshot.settings?.model === "string"
        ? snapshot.settings.model
        : snapshot.settings?.model?.id) || undefined;
    const settings = {
      temperature: snapshot.settings?.temperature,
      top_p: snapshot.settings?.top_p,
      reasoning_effort: snapshot.settings?.reasoning_effort,
    };

    const open = new Map<string, Awaited<ReturnType<typeof openTeamWorkspace>>>();
    const indexes = new Map<string, string[]>();

    try {
      for (const workspaceId of activeIds) {
        try {
          const workspace = await openTeamWorkspace(workspaceId, conversation);
          open.set(workspaceId, workspace);
          indexes.set(
            workspaceId,
            await listWorkspaceIndex(workspace.vfs).catch(() => []),
          );
        } catch {
          // A workspace that cannot be opened still lets its members answer from
          // the transcript alone; no file access, no index.
        }
      }

      const answered: string[] = [];
      const declined = new Set<string>();
      // The round keeps its own transcript: a committed answer reaches
      // `localStateRef` only on the next render, and a fast model would otherwise
      // make the chair decide against a transcript that misses the answer it just
      // produced. Passive updates are pushed here after every completed turn.
      const roundMessages = [...(snapshot.messages || [])];
      for (let turn = 0; turn < MAX_TEAM_TURNS; turn += 1) {
        if (cancelledRef.current) break;
        const latest = localStateRef.current;
        // The user moved to another chat: the round belongs to the one that
        // started it, and its messages must not land in the new chat.
        if (latest?.id !== conversation) break;

        // The chair sees who already spoke, so it can stop on repetition.
        // A member that answered PASS sits this round out, so the chair cannot
        // pick it again just because it is still enabled.
        const speaking = members.filter((member) => !declined.has(member.slug));
        if (!speaking.length) break;
        const chairPayload = buildChairPayload({
          team: speaking,
          messages: roundMessages,
          answered,
          model,
          stimulus,
        });
        let chairText = "";
        for await (const chunk of chatCompletions(chairPayload, timeout, true)) {
          if (cancelledRef.current) break;
          const delta = chunk?.choices?.[0]?.delta;
          if (typeof delta?.content === "string") chairText += delta.content;
        }
        if (cancelledRef.current) break;
        const decision = parseChairDecision(
          chairText,
          speaking.map((m) => m.slug),
        );
        if (decision.next === "stop" || decision.next === "user") break;

        const member = members.find((item) => item.slug === decision.next);
        if (!member) break;

        const workspace = open.get(member.workspaceId);
        const turnId = `team-${Date.now()}-${turn}`;
        addTurnMessage(member, turnId);
        updateTeamRound({ running: true, turn: turn + 1, speaker: member.name });

        const result = await runParticipantTurn({
          participant: member,
          team: members,
          messages: roundMessages,
          answered,
          fileIndex: indexes.get(member.workspaceId) || [],
          model,
          settings,
          timeout,
          language: languages.get(member.workspaceId) ?? "en",
          stimulus,
          vfs: workspace?.vfs,
          isCancelled: () => cancelledRef.current,
          onText: (text) => patchTurn(turnId, text),
        });

        if (result.cancelled || cancelledRef.current) {
          patchTurn(turnId, result.text, true);
          break;
        }
        if (result.passed) {
          // A PASS leaves no bubble behind: the member declined this round.
          declined.add(member.slug);
          setLocalState((prev: any) => {
            const messages = (prev?.messages || []).filter(
              (message: any) => message?.meta?.teamTurnId !== turnId,
            );
            return { ...prev, messages, flush: true };
          });
          continue;
        }
        // A file path in the answer is a citation; keep it as written.
        patchTurn(turnId, result.text, true);
        answered.push(member.name);
        roundMessages.push({
          role: "assistant",
          content: [{ type: "text", text: result.text }],
          meta: { teamParticipant: { name: member.name, slug: member.slug } },
        });
      }
    } catch (error) {
      console.error("Team round failed", error);
    } finally {
      for (const workspace of open.values()) {
        try {
          workspace.close();
        } catch {}
      }
      runningRef.current = false;
      cancelledRef.current = false;
      updateTeamRound({ running: false, turn: 0, speaker: null });
    }
  }, [
    addTurnMessage,
    i18n.language,
    patchTurn,
    setLocalState,
    timeout,
  ]);

  // Auto-start after a finished user turn. `useSendMessage` announces the end of
  // every plain turn; the guard above rejects anything but a real answer.
  useEffect(() => {
    if (!conversationId) return undefined;
    const onComplete = () => {
      if (runningRef.current) return;
      if (!teamAutoEnabled(conversationId)) return;
      // The answer is committed a moment after the event; wait for it instead of
      // rejecting the round because the last message still says `loading`.
      let tries = 0;
      const tick = () => {
        const messages = localStateRef.current?.messages || [];
        const lastAnswer = [...messages]
          .reverse()
          .find((message: any) => message?.role === "assistant");
        if (lastAnswer?.loading && tries < 20) {
          tries += 1;
          window.setTimeout(tick, 100);
          return;
        }
        void startRound();
      };
      tick();
    };
    window.addEventListener("chatai:message-complete", onComplete);
    return () => window.removeEventListener("chatai:message-complete", onComplete);
  }, [conversationId, startRound]);

  // The panel's buttons: run an extra round on demand, or stop the running one.
  useEffect(() => {
    const onRun = () => {
      if (!runningRef.current) void startRound();
    };
    const onStimulus = () => {
      if (!runningRef.current) {
        void startRound({ force: true, stimulus: true });
      }
    };
    const onStop = () => stop();
    window.addEventListener(TEAM_RUN_EVENT, onRun);
    window.addEventListener(TEAM_STIMULUS_EVENT, onStimulus);
    window.addEventListener(TEAM_STOP_EVENT, onStop);
    return () => {
      window.removeEventListener(TEAM_RUN_EVENT, onRun);
      window.removeEventListener(TEAM_STIMULUS_EVENT, onStimulus);
      window.removeEventListener(TEAM_STOP_EVENT, onStop);
    };
  }, [startRound, stop]);

  // Leaving the chat stops its round, but only a round that is actually running:
  // the first message of a new chat navigates from `/chat` to `/chat/<id>` and
  // this cleanup then fires. Aborting there would kill the user's own turn.
  useEffect(
    () => () => {
      if (runningRef.current) stop();
    },
    [conversationId, stop],
  );

  // The chat's own Stop button must end the round too, not only the current
  // stream: otherwise the chair would start the next member.
  useEffect(
    () =>
      onAbortRequest(() => {
        if (runningRef.current) cancelledRef.current = true;
      }),
    [],
  );

  // A new user message pre-empts the round: the answers under discussion have
  // changed, so the chair's plan is stale.
  useEffect(() => {
    const onSending = () => {
      if (runningRef.current) stop();
    };
    window.addEventListener("chatai:message-sending", onSending);
    return () => window.removeEventListener("chatai:message-sending", onSending);
  }, [stop]);

  return {
    runNow: startRound,
    stimulate: () => startRound({ force: true, stimulus: true }),
    stop,
  };
}
