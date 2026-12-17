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
  buildChairPayload,
  buildFollowUpPayload,
  buildReplySuggestionPayload,
  clampTeamMaxTurns,
  parseChairDecision,
  parseFollowUpSuggestions,
  parseTeamMention,
} from "../team/prompt";
import { runParticipantTurn } from "../team/runTeamTurn";
import type { TeamToolset } from "../team/toolset";
import {
  listWorkspaceIndex,
  openTeamWorkspace,
} from "../team/workspaceAccess";
import { updateTeamRound } from "../team/roundStore";
import { resolveTeamLanguage } from "../team/language";
import { refreshCatalogueProfiles } from "../team/profileRefresh";
import {
  normalizeTeamDiscussionParadigm,
  type TeamDiscussionParadigm,
} from "../team/paradigm";
import {
  CONSULTATION_LEAD_PROMPT,
  DEVILS_ADVOCATE_PROMPT,
  secondOpinionProfile,
  type TeamConsultationMode,
} from "../team/consultation";
import { useToast } from "./useToast";

/** The panel's Run now button: answer the conversation as it stands, without a new prompt. */
export const TEAM_STIMULUS_EVENT = "chatai:team-stimulus";
export const TEAM_STOP_EVENT = "chatai:team-stop";
/** The prompt named a member: answer through the team, not the chat model. */
export const TEAM_DIRECT_EVENT = "chatai:team-direct";
/** The panel's play button next to a member: that member answers on its own. */
export const TEAM_MEMBER_RUN_EVENT = "chatai:team-member-run";
/** The panel's suggest-reply button: that character proposes replies for the user. */
export const TEAM_MEMBER_SUGGEST_EVENT = "chatai:team-member-suggest";
/** On-demand consultation: one focused dissent, second opinion or decision brief. */
export const TEAM_CONSULTATION_EVENT = "chatai:team-consultation";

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
  const { t, i18n } = useTranslation();
  const { notifySuccess } = useToast();
  const chatLinks = useChatWorkspaces(conversationId);
  const workspaceIds = [
    ...new Set((chatLinks || []).map((link: any) => link.workspaceId)),
  ];
  const workspaceKey = workspaceIds.join(",");

  const localStateRef = useRef(localState);
  localStateRef.current = localState;
  const runningRef = useRef(false);
  // `startRound` awaits workspaces before it can set `runningRef`, and two triggers
  // in the same tick (the direct @mention event and the turn-complete event) would
  // both pass the check and start two rounds. Claim the start synchronously.
  const startingRef = useRef(false);
  const cancelledRef = useRef(false);
  const turnAbortRef = useRef<AbortController | null>(null);
  const workspaceKeyRef = useRef(workspaceKey);
  workspaceKeyRef.current = workspaceKey;
  const conversationRef = useRef(conversationId);
  conversationRef.current = conversationId;

  useEffect(() => {
    for (const id of workspaceKey ? workspaceKey.split(",") : []) {
      void refreshCatalogueProfiles(id).catch(() => {});
    }
  }, [workspaceKey]);

  // The store is module state shared by every chat; opening another chat must not
  // leave the previous one's "speaking" line (or its undo offer) in the panel.
  useEffect(() => {
    updateTeamRound({
      running: false,
      turn: 0,
      speaker: null,
      reason: null,
    });
  }, [conversationId]);

  const stop = useCallback(() => {
    cancelledRef.current = true;
    turnAbortRef.current?.abort();
    abortRequest();
  }, []);

  const patchTurn = useCallback(
    (
      turnId: string,
      text: string,
      done = false,
      agentMessages: any[] | null = null,
    ) => {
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
            ...(agentMessages
              ? {
                  meta: {
                    ...(message.meta || {}),
                    agent: agentMessages,
                  },
                }
              : {}),
          };
        });
        return changed ? { ...prev, messages, flush: done } : prev;
      });
    },
    [setLocalState],
  );

  const addTurnMessage = useCallback(
    (
      member: TeamParticipantRow,
      turnId: string,
      roundId: string,
      extraMeta: Record<string, unknown> = {},
    ) => {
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
            // The marker the API builders filter on: a team answer is transcript,
            // not something the chat model said or should see.
            team: true,
            teamParticipant: {
              id: member.id,
              workspaceId: member.workspaceId,
              slug: member.slug,
              name: member.name,
              saying: member.saying ?? undefined,
            },
            teamTurnId: turnId,
            teamRoundId: roundId,
            ...extraMeta,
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
    {
      force = false,
      stimulus = false,
      member: onlyMember = null,
    }: { force?: boolean; stimulus?: boolean; member?: string | null } = {},
  ) => {
    if (runningRef.current || startingRef.current) return;
    startingRef.current = true;
    // Clear a previous stop only once, before the first await: a Stop pressed
    // while the workspaces are still being prepared must survive into the loop,
    // not be overwritten when the round finally marks itself running.
    cancelledRef.current = false;
    try {
    const conversation = conversationRef.current;
    const snapshot = localStateRef.current;
    if (!conversation || !snapshot) return;

    const ids = workspaceKeyRef.current ? workspaceKeyRef.current.split(",") : [];
    if (!ids.length) return;

    // Each workspace pins its own answer language and may pause its team. A paused
    // workspace contributes no members, but their own `enabled` flags stay as they
    // are, so switching the team back on restores the selection.
    const languages = new Map<string, "en" | "de">();
    const discussionParadigms = new Map<string, TeamDiscussionParadigm>();
    const suggestRepliesByWorkspace = new Map<string, boolean>();
    const activeIds: string[] = [];
    const caps: number[] = [];
    for (const workspaceId of ids) {
      const row = await getWorkspace(workspaceId).catch(() => undefined);
      languages.set(
        workspaceId,
        resolveTeamLanguage(row?.teamLanguage, i18n.language),
      );
      discussionParadigms.set(
        workspaceId,
        normalizeTeamDiscussionParadigm(row?.teamDiscussionParadigm),
      );
      suggestRepliesByWorkspace.set(
        workspaceId,
        row?.teamSuggestReplies !== false,
      );
      if (row?.teamEnabled !== false) {
        activeIds.push(workspaceId);
        caps.push(clampTeamMaxTurns(row?.teamMaxTurns));
      }
    }
    if (!activeIds.length) return;
    if (cancelledRef.current) return;
    const allowsReplySuggestions = activeIds.some(
      (id) => suggestRepliesByWorkspace.get(id) !== false,
    );
    // One loop answers for every attached workspace, so the strictest cap wins
    // and the first active workspace's paradigm shapes the shared round.
    const maxTurns = Math.min(...caps);
    const paradigm =
      discussionParadigms.get(activeIds[0]) ?? "memory";

    const members = await listEnabledTeamParticipants(activeIds);
    if (!members.length) return;
    if (cancelledRef.current) return;

    // Only answer to a finished user turn. An aborted or failed turn leaves an
    // empty/erroring answer, and a round on top of it would answer nothing. The
    // stimulus button ("React") deliberately skips this: the user asked the team to
    // answer the conversation as it stands, even when a teammate spoke last.
    const conversational = (snapshot.messages || []).filter(
      (message: any) => message?.role === "user" || message?.role === "assistant",
    );
    const lastAnswer = [...conversational]
      .reverse()
      .find((message: any) => message?.role === "assistant");
    if (force) {
      const hasUser = conversational.some(
        (message: any) =>
          message?.role === "user" && extractMessageText(message).trim(),
      );
      if (!hasUser) return;
    } else {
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

    // "@Designer" in the last user message decides the first speaker; the mention
    // stays in the transcript and the member is told to ignore the token.
    const lastUser = [...conversational]
      .reverse()
      .find(
        (message: any) =>
          message?.role === "user" && extractMessageText(message).trim(),
      );
    const mentioned =
      !stimulus && lastUser
        ? parseTeamMention(extractMessageText(lastUser), members)
        : null;
    // The chat model can ask a teammate to act by mentioning @Name in its reply.
    const assistantMention =
      !force && !stimulus && !mentioned && !onlyMember
        ? parseTeamMention(extractMessageText(lastAnswer), members)
        : null;
    // The panel's play button names the only speaker of this round.
    const forcedFirst =
      onlyMember || mentioned?.slug || assistantMention?.slug || null;
    const forcedReason = onlyMember
      ? i18n.t("team.reason_direct")
      : mentioned
        ? i18n.t("team.reason_mentioned")
        : assistantMention
          ? i18n.t("team.reason_assistant")
          : null;
    // Report rounds ask every enabled member independently, up to the round
    // cap, without chair calls or visibility into one another's answers. A
    // mention or the play button only decides who goes first.
    const reportQueue: TeamParticipantRow[] = [];
    if (paradigm === "report") {
      const ordered = forcedFirst
        ? [
            ...members.filter((member) => member.slug === forcedFirst),
            ...members.filter((member) => member.slug !== forcedFirst),
          ]
        : members;
      reportQueue.push(...ordered.slice(0, maxTurns));
    }

    if (cancelledRef.current) return;
    runningRef.current = true;
    const turnAbort = new AbortController();
    turnAbortRef.current = turnAbort;
    updateTeamRound({
      running: true,
      turn: 0,
      speaker: null,
      reason: null,
    });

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
    const toolsets = new Map<string, TeamToolset>();
    const vision =
      Array.isArray(snapshot.settings?.model?.input) &&
      snapshot.settings.model.input.includes("image");
    // Load the chat tool builder (and pi's tool modules) only when a round
    // actually needs it, not in the application's initial bundle.
    let createToolset:
      | typeof import("../team/toolset").createTeamToolset
      | null = null;
    try {
      ({ createTeamToolset: createToolset } = await import("../team/toolset"));
    } catch {
      // The team read helpers remain available without the chat toolset.
    }

    try {
      for (const workspaceId of activeIds) {
        if (cancelledRef.current) break;
        try {
          const workspace = await openTeamWorkspace(workspaceId, conversation);
          open.set(workspaceId, workspace);
          indexes.set(
            workspaceId,
            await listWorkspaceIndex(workspace.vfs).catch(() => []),
          );
          if (createToolset) {
            try {
              toolsets.set(
                workspaceId,
                await createToolset({
                  conversationId: conversation,
                  workspaceId,
                  vfs: workspace.vfs,
                  settings: snapshot.settings || {},
                  vision,
                }),
              );
            } catch {
              // The team read helpers remain available even if the chat tool list fails.
            }
          }
        } catch {
          // A workspace that cannot be opened still lets its members answer from
          // the transcript alone; no file access, no index.
        }
      }

      const answered: { name: string; excerpt: string }[] = [];
      const declined = new Set<string>();
      // The round keeps its own transcript: a committed answer reaches
      // `localStateRef` only on the next render, and a fast model would otherwise
      // make the chair decide against a transcript that misses the answer it just
      // produced. Passive updates are pushed here after every completed turn.
      const roundMessages = [...(snapshot.messages || [])];
      const roundId = `team-round-${Date.now()}`;
      let suggestions: string[] = [];
      let lastSpeaker: (typeof members)[number] | null = null;
      let lastTeamAnswer: any = null;
      let pendingMentionSlug: string | null = null;
      let pendingMentionReason: string | null = null;
      for (let turn = 0; turn < maxTurns; turn += 1) {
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

        let next = null;
        let reason = null;
        if (paradigm === "report") {
          const queued = reportQueue.shift();
          if (!queued) break;
          next = queued.slug;
          reason =
            turn === 0 && forcedFirst === queued.slug
              ? forcedReason
              : i18n.t("team.reason_report");
        } else if (turn === 0 && forcedFirst) {
          next = forcedFirst;
          reason = forcedReason;
        } else if (pendingMentionSlug) {
          next = pendingMentionSlug;
          reason = pendingMentionReason;
          pendingMentionSlug = null;
          pendingMentionReason = null;
        } else {
          const chairPayload = buildChairPayload({
            team: speaking,
            messages: roundMessages,
            answered,
            model,
            stimulus,
            maxTurns,
            paradigm,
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
          if (decision.next === "stop" || decision.next === "user") {
            break;
          }
          next = decision.next;
          reason = decision.reason ?? null;
          if (paradigm === "debate" && lastSpeaker?.slug === next) {
            const others = speaking.filter(
              (item) => item.slug !== lastSpeaker.slug,
            );
            const alternative =
              others.find(
                (item) =>
                  !answered.some((entry) => entry.name === item.name),
              ) ?? others[0];
            if (!alternative) break;
            next = alternative.slug;
            reason = i18n.t("team.reason_debate_alternate");
          }
        }

        const member = members.find((item) => item.slug === next);
        if (!member) break;

        const workspace = open.get(member.workspaceId);
        const turnId = `team-${Date.now()}-${turn}`;
        addTurnMessage(member, turnId, roundId);
        updateTeamRound({
          running: true,
          turn: turn + 1,
          speaker: member.name,
          reason,
        });

        // Report members never see other answers from this round. A relay
        // member sees the conversation before the round plus only the answer
        // immediately before theirs, not earlier answers in the chain.
        const baseMessages = snapshot.messages || [];
        const turnMessages =
          paradigm === "report"
            ? baseMessages
            : paradigm === "relay" && lastTeamAnswer
              ? [...baseMessages, lastTeamAnswer]
              : roundMessages;

        const result = await runParticipantTurn({
          participant: member,
          team: members,
          messages: turnMessages,
          answered,
          fileIndex: indexes.get(member.workspaceId) || [],
          // A member may name its own model; the chat's model is the fallback.
          model: member.model || model,
          settings,
          timeout,
          language: languages.get(member.workspaceId) ?? "en",
          stimulus,
          paradigm,
          vfs: workspace?.vfs,
          toolset: toolsets.get(member.workspaceId) ?? null,
          signal: turnAbort.signal,
          isCancelled: () =>
            cancelledRef.current || turnAbort.signal.aborted,
          onUpdate: ({ text, agentMessages }) =>
            patchTurn(turnId, text, false, agentMessages),
        });

        if (result.cancelled || cancelledRef.current) {
          patchTurn(turnId, result.text, true, result.agentMessages ?? []);
          break;
        }
        if (result.passed) {
          // A PASS leaves no bubble behind: the member declined this round.
          // Tell the user briefly why the bubble disappeared.
          const answer = String(result.text ?? "").trim();
          notifySuccess(
            t(
              answer ? "team.skipped_pass" : "team.skipped_empty",
              { name: member.name },
            ),
            5000,
          );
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
        patchTurn(turnId, result.text, true, result.agentMessages ?? []);
        const excerpt = String(result.text ?? "")
          .replace(/\s+/g, " ")
          .trim();
        answered.push({
          name: member.name,
          excerpt:
            excerpt.length > 160 ? `${excerpt.slice(0, 157)}…` : excerpt,
        });
        lastSpeaker = member;
        const answerMessage = {
          role: "assistant",
          content: [{ type: "text", text: result.text }],
          meta: {
            team: true,
            teamParticipant: {
              name: member.name,
              slug: member.slug,
              workspaceId: member.workspaceId,
              saying: member.saying ?? undefined,
            },
            teamTurnId: turnId,
            teamRoundId: roundId,
          },
        };
        roundMessages.push(answerMessage);
        lastTeamAnswer = answerMessage;
        // The play button asks that one character to answer; the round ends here.
        if (onlyMember) break;
        if (paradigm !== "report") {
          const mentionedNext = parseTeamMention(
            result.text,
            members.filter(
              (item) =>
                item.slug !== member.slug &&
                !declined.has(item.slug) &&
                !answered.some((entry) => entry.name === item.name),
            ),
          );
          if (mentionedNext) {
            pendingMentionSlug = mentionedNext.slug;
            pendingMentionReason = i18n.t("team.reason_teammate");
          }
        }
      }

      if (
        allowsReplySuggestions &&
        !cancelledRef.current &&
        answered.length > 0 &&
        localStateRef.current?.id === conversation
      ) {
        const language = languages.get(activeIds[0]) ?? "en";
        const followUpPayload = buildFollowUpPayload({
          messages: roundMessages,
          model,
          language,
          stimulus,
          participant: lastSpeaker,
          team: members,
        });
        let followUpText = "";
        try {
          for await (const chunk of chatCompletions(
            followUpPayload,
            timeout,
            true,
          )) {
            if (cancelledRef.current) break;
            const delta = chunk?.choices?.[0]?.delta;
            if (typeof delta?.content === "string") {
              followUpText += delta.content;
            }
          }
        } catch {
          // A failed suggestion call must not discard the answers that were produced.
        }
        if (!cancelledRef.current) {
          suggestions = parseFollowUpSuggestions(followUpText);
        }
      }

      if (
        suggestions.length &&
        !cancelledRef.current &&
        localStateRef.current?.id === conversation
      ) {
        setLocalState((prev: any) => {
          const messages = [...(prev?.messages || [])];
          for (let index = messages.length - 1; index >= 0; index -= 1) {
            if (messages[index]?.meta?.teamRoundId !== roundId) continue;
            messages[index] = {
              ...messages[index],
              meta: {
                ...(messages[index].meta || {}),
                teamSuggestions: suggestions,
              },
            };
            break;
          }
          return { ...prev, messages, flush: true };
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
      if (turnAbortRef.current === turnAbort) turnAbortRef.current = null;
      updateTeamRound({ running: false, turn: 0, speaker: null });
    }
    } finally {
      startingRef.current = false;
    }
  }, [
    addTurnMessage,
    i18n.language,
    notifySuccess,
    patchTurn,
    setLocalState,
    t,
    timeout,
  ]);

  /** Asks one character to propose clickable replies the user could send next. */
  const suggestReplyForMember = useCallback(
    async (slug: string) => {
      if (!slug || runningRef.current || startingRef.current) return;
      startingRef.current = true;
      cancelledRef.current = false;
      try {
        const conversation = conversationRef.current;
        const snapshot = localStateRef.current;
        if (!conversation || !snapshot) return;
        const ids = workspaceKeyRef.current
          ? workspaceKeyRef.current.split(",")
          : [];
        if (!ids.length) return;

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
        // The lightbulb is an explicit manual action: it still asks one
        // character even while automatic reply suggestions are switched off.
        const member = members.find((item) => item.slug === slug);
        if (!member) return;

        if (cancelledRef.current) return;
        runningRef.current = true;
        updateTeamRound({
          running: true,
          turn: 0,
          speaker: member.name,
          reason: i18n.t("team.reason_suggest_reply"),
        });
        const model =
          (typeof snapshot.settings?.model === "string"
            ? snapshot.settings.model
            : snapshot.settings?.model?.id) || undefined;
        let workspace: Awaited<ReturnType<typeof openTeamWorkspace>> | null =
          null;
        try {
          workspace = await openTeamWorkspace(
            member.workspaceId,
            conversation,
          ).catch(() => null);
          const fileIndex = workspace
            ? await listWorkspaceIndex(workspace.vfs).catch(() => [])
            : [];
          const payload = buildReplySuggestionPayload({
            participant: member,
            team: members,
            messages: snapshot.messages || [],
            fileIndex,
            model: member.model || model,
            settings: snapshot.settings || {},
            language: languages.get(member.workspaceId) ?? "en",
          });
          let text = "";
          for await (const chunk of chatCompletions(payload, timeout, true)) {
            if (cancelledRef.current) break;
            const delta = chunk?.choices?.[0]?.delta;
            if (typeof delta?.content === "string") text += delta.content;
          }
          if (cancelledRef.current) return;
          const suggestions = parseFollowUpSuggestions(text);
          if (!suggestions.length) return;
          setLocalState((prev: any) => {
            const messages = [...(prev?.messages || [])];
            const last = messages[messages.length - 1];
            const emptyUser =
              last?.role === "user" &&
              !extractMessageText(last).trim() &&
              !last.loading;
            const message = {
              role: "assistant",
              content: [{ type: "text", text: "" }],
              createdAt: Date.now(),
              meta: {
                team: true,
                teamParticipant: {
                  id: member.id,
                  workspaceId: member.workspaceId,
                  slug: member.slug,
                  name: member.name,
                  saying: member.saying ?? undefined,
                },
                teamSuggestions: suggestions,
                teamSuggestion: true,
                teamTurnId: `team-suggest-${Date.now()}`,
              },
            };
            const index = emptyUser ? messages.length - 1 : messages.length;
            messages.splice(index, 0, message);
            return { ...prev, messages, flush: true };
          });
        } finally {
          try {
            workspace?.close();
          } catch {}
        }
      } finally {
        runningRef.current = false;
        cancelledRef.current = false;
        startingRef.current = false;
        updateTeamRound({ running: false, turn: 0, speaker: null, reason: null });
      }
    },
    [i18n.language, setLocalState, timeout],
  );

  /** One focused consultation turn, requested from the Team panel. */
  const runConsultation = useCallback(
    async (mode: TeamConsultationMode) => {
      if (runningRef.current || startingRef.current) return;
      startingRef.current = true;
      try {
        const conversation = conversationRef.current;
        const snapshot = localStateRef.current;
        if (!conversation || !snapshot) return;
        const ids = workspaceKeyRef.current
          ? workspaceKeyRef.current.split(",")
          : [];
        if (!ids.length) return;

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

        const lastTeam = [...(snapshot.messages || [])]
          .reverse()
          .find((message: any) => message?.meta?.teamParticipant?.slug);
        const lastSlug = lastTeam?.meta?.teamParticipant?.slug;
        const chatModel =
          (typeof snapshot.settings?.model === "string"
            ? snapshot.settings.model
            : snapshot.settings?.model?.id) || undefined;

        let participant;
        let model = chatModel;
        if (mode === "second-opinion") {
          const selected =
            members.find((member) => member.slug !== lastSlug) ?? members[0];
          participant = {
            ...selected,
            prompt: secondOpinionProfile(selected),
          };
          model = selected.model || chatModel;
        } else {
          const workspaceId = activeIds[0];
          const host = members.find((member) => member.workspaceId === workspaceId) ?? members[0];
          participant = {
            id: `team-${mode}`,
            workspaceId,
            slug: mode,
            name:
              mode === "dissent"
                ? t("team.devil_advocate_name")
                : t("team.consultation_lead_name"),
            prompt:
              mode === "dissent"
                ? DEVILS_ADVOCATE_PROMPT
                : CONSULTATION_LEAD_PROMPT,
            saying: null,
            enabled: true,
            model: null,
            createdAt: Date.now(),
            lastModified: Date.now(),
          };
          model = host?.model || chatModel;
        }

        runningRef.current = true;
        cancelledRef.current = false;
        updateTeamRound({
          running: true,
          turn: 1,
          speaker: participant.name,
          reason: t(`team.reason_${mode}`),
        });
        const turnAbort = new AbortController();
        turnAbortRef.current = turnAbort;
        const turnId = `team-${mode}-${Date.now()}`;
        const roundId = `team-consult-${Date.now()}`;
        addTurnMessage(participant, turnId, roundId, {
          teamConsultation: mode,
        });
        let workspace: Awaited<ReturnType<typeof openTeamWorkspace>> | null =
          null;
        try {
          workspace = await openTeamWorkspace(
            participant.workspaceId,
            conversation,
          ).catch(() => null);
          const fileIndex = workspace
            ? await listWorkspaceIndex(workspace.vfs).catch(() => [])
            : [];
          let toolset = null;
          if (workspace) {
            try {
              const { createTeamToolset } = await import("../team/toolset");
              toolset = await createTeamToolset({
                conversationId: conversation,
                workspaceId: participant.workspaceId,
                vfs: workspace.vfs,
                settings: snapshot.settings || {},
                vision:
                  Array.isArray(snapshot.settings?.model?.input) &&
                  snapshot.settings.model.input.includes("image"),
              });
            } catch {
              // The consultation can still use the transcript without tools.
            }
          }
          const result = await runParticipantTurn({
            participant,
            team: members,
            messages: snapshot.messages || [],
            answered: [],
            fileIndex,
            model: model || participant.model || undefined,
            settings: snapshot.settings || {},
            timeout,
            vfs: workspace?.vfs,
            toolset,
            signal: turnAbort.signal,
            isCancelled: () =>
              cancelledRef.current || turnAbort.signal.aborted,
            onUpdate: ({ text, agentMessages }) =>
              patchTurn(turnId, text, false, agentMessages),
            language: languages.get(participant.workspaceId) ?? "en",
            stimulus: false,
          });
          if (result.cancelled || cancelledRef.current) {
            patchTurn(turnId, result.text, true, result.agentMessages ?? []);
            return;
          }
          if (result.passed) {
            const answer = String(result.text ?? "").trim();
            notifySuccess(
              t(answer ? "team.skipped_pass" : "team.skipped_empty", {
                name: participant.name,
              }),
              5000,
            );
            setLocalState((prev: any) => ({
              ...prev,
              messages: (prev?.messages || []).filter(
                (message: any) => message?.meta?.teamTurnId !== turnId,
              ),
              flush: true,
            }));
            return;
          }
          patchTurn(turnId, result.text, true, result.agentMessages ?? []);
        } finally {
          try {
            workspace?.close();
          } catch {}
          if (turnAbortRef.current === turnAbort) turnAbortRef.current = null;
        }
      } finally {
        runningRef.current = false;
        cancelledRef.current = false;
        startingRef.current = false;
        updateTeamRound({
          running: false,
          turn: 0,
          speaker: null,
          reason: null,
        });
      }
    },
    [
      addTurnMessage,
      i18n.language,
      notifySuccess,
      patchTurn,
      setLocalState,
      t,
      timeout,
    ],
  );

  // Auto-start after a finished user turn. `useSendMessage` announces the end of
  // every plain turn; the guard above rejects anything but a real answer.
  useEffect(() => {
    if (!conversationId) return undefined;
    const onComplete = () => {
      if (runningRef.current) return;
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

  // The panel's two buttons: run a round now, or stop the running one. Running now
  // uses the conversation as it stands, so it also works after a Stop or a teammate.
  useEffect(() => {
    const onRun = () => {
      if (!runningRef.current) {
        void startRound({ force: true, stimulus: true });
      }
    };
    const onMember = (event: Event) => {
      const slug = (event as CustomEvent)?.detail?.slug;
      if (!runningRef.current && slug) {
        void startRound({ force: true, member: slug });
      }
    };
    const onMemberSuggest = (event: Event) => {
      const slug = (event as CustomEvent)?.detail?.slug;
      if (!runningRef.current && slug) {
        void suggestReplyForMember(slug);
      }
    };
    const onConsultation = (event: Event) => {
      const mode = (event as CustomEvent)?.detail?.mode;
      if (!runningRef.current && mode) {
        void runConsultation(mode);
      }
    };
    const onDirect = () => {
      if (!runningRef.current) {
        // No stimulus: the user's own message is the prompt, and its @mention
        // already picks the first speaker.
        void startRound({ force: true });
      }
    };
    const onStop = () => stop();
    window.addEventListener(TEAM_STIMULUS_EVENT, onRun);
    window.addEventListener(TEAM_DIRECT_EVENT, onDirect);
    window.addEventListener(TEAM_MEMBER_RUN_EVENT, onMember);
    window.addEventListener(TEAM_MEMBER_SUGGEST_EVENT, onMemberSuggest);
    window.addEventListener(TEAM_CONSULTATION_EVENT, onConsultation);
    window.addEventListener(TEAM_STOP_EVENT, onStop);
    return () => {
      window.removeEventListener(TEAM_STIMULUS_EVENT, onRun);
      window.removeEventListener(TEAM_DIRECT_EVENT, onDirect);
      window.removeEventListener(TEAM_MEMBER_RUN_EVENT, onMember);
      window.removeEventListener(TEAM_MEMBER_SUGGEST_EVENT, onMemberSuggest);
      window.removeEventListener(TEAM_CONSULTATION_EVENT, onConsultation);
      window.removeEventListener(TEAM_STOP_EVENT, onStop);
    };
  }, [runConsultation, startRound, stop, suggestReplyForMember]);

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
        if (runningRef.current || startingRef.current) {
          cancelledRef.current = true;
          turnAbortRef.current?.abort();
        }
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
    runNow: () => startRound({ force: true, stimulus: true }),
    stop,
  };
}
