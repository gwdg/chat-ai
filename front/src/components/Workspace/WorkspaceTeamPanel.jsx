import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  Bot,
  FileText,
  Lightbulb,
  Pencil,
  Play,
  ShieldAlert,
  Square,
  Trash2,
  TriangleAlert,
  Users,
} from "lucide-react";

import {
  setTeamParticipantEnabled,
  updateWorkspace,
  useTeamParticipantsFor,
  useWorkspaceList,
} from "../../db/workspaceDb";
import { useModal } from "../../modals/ModalContext";
import { useToast } from "../../hooks/useToast";
import { participantRole } from "../../team/starterTeam";
import { teamColor } from "../../team/colors";
import { normalizeTeamLanguage } from "../../team/language";
import {
  normalizeTeamDiscussionParadigm,
  TEAM_DISCUSSION_PARADIGMS,
} from "../../team/paradigm";
import { removeTeamMember } from "../../team/actions";
import { isExternalModel } from "../../utils/modelExternality";
import { refreshCatalogueProfiles } from "../../team/profileRefresh";
import {
  getTeamRound,
  subscribeTeamRound,
} from "../../team/roundStore";
import {
  TEAM_CONSULTATION_EVENT,
  TEAM_MEMBER_RUN_EVENT,
  TEAM_MEMBER_SUGGEST_EVENT,
  TEAM_STIMULUS_EVENT,
  TEAM_STOP_EVENT,
} from "../../hooks/useTeamRound";

const heading =
  "mb-1 px-1 text-[10px] font-semibold uppercase tracking-wider text-base-content/45";

function MemberRow({
  member,
  onEdit,
  onRemove,
  onRun,
  onSuggest,
  modelsData = [],
}) {
  const { t } = useTranslation();
  const role = participantRole(member.prompt);
  const modelInfo = member.model
    ? modelsData.find((model) => model.id === member.model)
    : null;
  const modelName = member.model ? modelInfo?.name || member.model : null;
  const externalModel = isExternalModel(modelInfo);
  const color = teamColor(member.slug);
  return (
    <li
      className="group flex min-w-0 items-start gap-1 rounded-lg px-1.5 py-1 transition-colors"
      style={{ backgroundColor: `${color}1c` }}
      data-guide={`team-member-${member.slug}`}
    >
      {/* The play button is the one action a row always shows: it asks this
          character for a reply. Edit and remove stay on hover. */}
      <button
        type="button"
        onClick={() => onRun(member)}
        aria-label={t("team.member_run", { name: member.name })}
        title={t("team.member_run", { name: member.name })}
        data-guide={`team-member-run-${member.slug}`}
        className="mt-0.5 shrink-0 rounded p-0.5 text-info transition hover:bg-info/10 hover:text-info"
      >
        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onSuggest?.(member)}
        aria-label={t("team.member_suggest", { name: member.name })}
        title={t("team.member_suggest", { name: member.name })}
        data-guide={`team-member-suggest-${member.slug}`}
        className="mt-0.5 shrink-0 rounded p-0.5 text-base-content/55 transition hover:bg-info/10 hover:text-info"
      >
        <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        role="switch"
        aria-checked={member.enabled}
        aria-label={t("team.toggle_member", { name: member.name })}
        title={t("team.toggle_member", { name: member.name })}
        onClick={() => void setTeamParticipantEnabled(member.id, !member.enabled)}
        className={`mt-1 h-3.5 w-6 shrink-0 rounded-full transition ${
          member.enabled ? "bg-accent" : "bg-base-content/20"
        }`}
      >
        <span
          className={`block h-3 w-3 rounded-full bg-base-100 transition ${
            member.enabled ? "translate-x-2.5" : "translate-x-0.5"
          }`}
        />
      </button>
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-1 text-xs font-medium text-base-content">
          <span className="truncate">{member.name}</span>
          {externalModel && (
            <span
              className="inline-flex shrink-0 text-warning"
              title={t("team.external_model_warning")}
              aria-label={t("team.external_model_warning")}
              data-guide={`team-member-external-${member.slug}`}
            >
              <TriangleAlert className="h-3 w-3" aria-hidden="true" />
            </span>
          )}
        </p>
        {role && (
          <p className="line-clamp-2 text-[10px] leading-snug text-base-content/55">
            {role}
          </p>
        )}
        {modelName && (
          <p className="truncate text-[9px] text-base-content/40">
            {t("team.model_badge", { model: modelName })}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          onClick={() => onEdit(member)}
          aria-label={t("team.edit_member", { name: member.name })}
          title={t("team.edit_member", { name: member.name })}
          className="rounded p-0.5 text-base-content/60 hover:text-accent"
        >
          <Pencil className="h-3 w-3" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => void onRemove(member)}
          aria-label={t("team.remove_member", { name: member.name })}
          title={t("team.remove_member", { name: member.name })}
          className="rounded p-0.5 text-base-content/60 hover:text-error"
        >
          <Trash2 className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

/**
 * The workspace's AI team: who answers in an attached chat, in the right panel —
 * the place the workspace's files and agents already live.
 */
export default function WorkspaceTeamPanel({
  workspaceIds = [],
  conversationId,
  names,
  modelsData = [],
  localState = null,
  userData = null,
}) {
  const { t, i18n } = useTranslation();
  const { openModal } = useModal();
  const ids = useMemo(
    () => [...new Set(workspaceIds.filter(Boolean))],
    [workspaceIds],
  );
  useEffect(() => {
    for (const id of ids) {
      void refreshCatalogueProfiles(id).catch(() => {});
    }
  }, [ids]);
  // One live query over every attached workspace; the rows are grouped below.
  const allMembers = useTeamParticipantsFor(ids);
  const workspaces = useWorkspaceList() ?? [];
  const workspaceById = new Map(workspaces.map((row) => [row.id, row]));
  const interfaceLanguage = String(i18n.language ?? "").toLowerCase().startsWith("de")
    ? "de"
    : "en";
  const isActive = (id) => workspaceById.get(id)?.teamEnabled !== false;
  const sharesOutput = (id) =>
    workspaceById.get(id)?.teamShareOutput !== false;
  const suggestsReplies = (id) =>
    workspaceById.get(id)?.teamSuggestReplies !== false;
  const paradigmFor = (id) =>
    normalizeTeamDiscussionParadigm(
      workspaceById.get(id)?.teamDiscussionParadigm,
    );
  const anyActive = ids.some(isActive);
  const perWorkspace = ids.map((id) => ({
    id,
    members: allMembers.filter((member) => member.workspaceId === id),
  }));
  const total = allMembers.length;
  const round = useSyncExternalStore(subscribeTeamRound, getTeamRound, getTeamRound);
  const { notifySuccess, notifyError } = useToast();

  if (!ids.length) return null;

  const runMember = (member) => {
    window.dispatchEvent(
      new CustomEvent(TEAM_MEMBER_RUN_EVENT, {
        detail: { slug: member.slug },
      }),
    );
  };

  const suggestForMember = (member) => {
    window.dispatchEvent(
      new CustomEvent(TEAM_MEMBER_SUGGEST_EVENT, {
        detail: { slug: member.slug },
      }),
    );
  };

  const requestConsultation = (mode) => {
    window.dispatchEvent(
      new CustomEvent(TEAM_CONSULTATION_EVENT, { detail: { mode } }),
    );
  };

  const removeMember = async (member) => {
    try {
      await removeTeamMember(member);
      notifySuccess(t("team.member_removed", { name: member.name }));
    } catch (reason) {
      notifyError(reason?.message || t("team.save_failed"));
    }
  };

  // The catalogue gets every name the workspace already has, so it can mark them
  // as taken without a query of its own.
  const existingKeys = new Set(
    allMembers
      .filter((member) => member.workspaceId === ids[0])
      .flatMap((member) => [
        member.slug,
        String(member.name || "")
          .trim()
          .toLowerCase(),
      ]),
  );

  const openEdit = (participant) =>
    openModal("teamMember", {
      workspaceId: participant?.workspaceId ?? ids[0],
      participant,
      modelsData,
      ...(localState ? { localState } : {}),
      ...(userData ? { userData } : {}),
    });

  // One add dialog with three tabs: catalogue, free text and suggestion. It is
  // the only entry point for adding teammates.
  const openCatalogue = () =>
    openModal("teamCatalogue", {
      workspaceId: ids[0],
      conversationId,
      modelsData,
      ...(localState ? { localState } : {}),
      ...(userData ? { userData } : {}),
      taken: [...existingKeys],
      initialTab: "catalogue",
    });

  // The workspace's master switch. It comes before everything that depends on
  // it: off, no round starts and the chat's own switch does nothing.
  const activeRow = (id) => (
    <label
      key={id}
      className="mb-1 flex items-center justify-between gap-2 px-1 text-[10px] text-base-content/60"
    >
      <span className="min-w-0 truncate">{t("team.active_label")}</span>
      <input
        type="checkbox"
        className="toggle toggle-xs"
        checked={isActive(id)}
        onChange={(event) =>
          void updateWorkspace(id, { teamEnabled: event.target.checked })
        }
        aria-label={t("team.active_label")}
        data-guide={`team-active-${id}`}
      />
    </label>
  );

  const shareRow = (id) => (
    <label
      key={`share-${id}`}
      className="mb-1 flex items-center justify-between gap-2 px-1 text-[10px] text-base-content/60"
      title={t("team.share_output_hint")}
    >
      <span className="min-w-0 truncate">{t("team.share_output_label")}</span>
      <input
        type="checkbox"
        className="toggle toggle-xs"
        checked={sharesOutput(id)}
        onChange={(event) =>
          void updateWorkspace(id, {
            teamShareOutput: event.target.checked,
          })
        }
        aria-label={t("team.share_output_label")}
        data-guide={`team-share-output-${id}`}
      />
    </label>
  );

  const suggestRepliesRow = (id) => (
    <label
      key={`suggest-replies-${id}`}
      className="mb-1 flex items-center justify-between gap-2 px-1 text-[10px] text-base-content/60"
      title={t("team.suggest_replies_hint")}
    >
      <span className="min-w-0 truncate">{t("team.suggest_replies_label")}</span>
      <input
        type="checkbox"
        className="toggle toggle-xs"
        checked={suggestsReplies(id)}
        onChange={(event) =>
          void updateWorkspace(id, {
            teamSuggestReplies: event.target.checked,
          })
        }
        aria-label={t("team.suggest_replies_label")}
        data-guide={`team-suggest-replies-${id}`}
      />
    </label>
  );

  return (
    <div className="flex min-h-0 flex-col gap-2" data-guide="workspace-team">
      <div className="flex items-center justify-between gap-2 px-1">
        <p className={`${heading} mb-0`}>{t("team.title")}</p>
        <div className="flex items-center gap-0.5">
          {round.running ? (
            <button
              type="button"
              data-guide="team-stop"
              onClick={() => window.dispatchEvent(new Event(TEAM_STOP_EVENT))}
              className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-error hover:bg-error/10"
              title={t("team.stop")}
            >
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
              {t("team.stop")}
            </button>
          ) : (
            <button
              type="button"
              data-guide="team-run"
              disabled={!total || !anyActive}
              onClick={() =>
                window.dispatchEvent(new Event(TEAM_STIMULUS_EVENT))
              }
              className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-accent hover:bg-accent/10 disabled:opacity-40"
              title={t("team.run_hint")}
              aria-label={t("team.run")}
            >
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              {t("team.run")}
            </button>
          )}
        </div>
      </div>

      {round.running && (
        <p className="px-1 text-[10px] text-accent" aria-live="polite">
          {round.speaker
            ? t("team.speaking", { name: round.speaker, turn: round.turn })
            : t("team.choosing")}
          {round.reason && (
            <span
              className="mt-0.5 block truncate text-[9px] font-normal text-base-content/50"
              title={round.reason}
            >
              {round.reason}
            </span>
          )}
        </p>
      )}

      {ids.length === 1 && (
        <>
          {activeRow(ids[0])}
          {shareRow(ids[0])}
          {suggestRepliesRow(ids[0])}
        </>
      )}

      <div className="mt-1 border-t border-base-300 pt-2" data-guide="team-consultation">
        <p className="mb-1 px-1 text-[10px] font-semibold uppercase tracking-wider text-base-content/45">
          {t("team.consultation_title")}
        </p>
        <div className="flex flex-wrap gap-1 px-1">
          <button
            type="button"
            data-guide="team-challenge"
            disabled={!total || !anyActive || round.running}
            onClick={() => requestConsultation("dissent")}
            title={t("team.challenge_hint")}
            className="flex items-center gap-1 rounded border border-base-300 px-1.5 py-1 text-[10px] font-medium text-base-content/70 transition hover:border-warning hover:text-warning disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            {t("team.challenge")}
          </button>
          <button
            type="button"
            data-guide="team-second-opinion"
            disabled={!total || !anyActive || round.running}
            onClick={() => requestConsultation("second-opinion")}
            title={t("team.second_opinion_hint")}
            className="flex items-center gap-1 rounded border border-base-300 px-1.5 py-1 text-[10px] font-medium text-base-content/70 transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Lightbulb className="h-3 w-3" aria-hidden="true" />
            {t("team.second_opinion")}
          </button>
          <button
            type="button"
            data-guide="team-consultation-brief"
            disabled={!total || !anyActive || round.running}
            onClick={() => requestConsultation("brief")}
            title={t("team.consultation_brief_hint")}
            className="flex items-center gap-1 rounded border border-base-300 px-1.5 py-1 text-[10px] font-medium text-base-content/70 transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileText className="h-3 w-3" aria-hidden="true" />
            {t("team.consultation_brief")}
          </button>
        </div>
        <p className="mt-1 px-1 text-[9px] leading-relaxed text-base-content/45">
          {t("team.consultation_hint")}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {perWorkspace.map(({ id, members }) => (
          <section key={id} className="mb-2 min-w-0">
            {ids.length > 1 && (
              <h3 className={heading}>{names?.get(id) ?? ""}</h3>
            )}
            {ids.length > 1 && activeRow(id)}
            {ids.length > 1 && shareRow(id)}
            {ids.length > 1 && suggestRepliesRow(id)}
            <label className="mb-1 flex items-center justify-between gap-2 px-1 text-[10px] text-base-content/60">
              <span className="min-w-0 truncate">{t("team.language_label")}</span>
              <select
                className="select select-xs"
                value={normalizeTeamLanguage(workspaceById.get(id)?.teamLanguage)}
                onChange={(event) =>
                  void updateWorkspace(id, {
                    teamLanguage: normalizeTeamLanguage(event.target.value),
                  })
                }
                aria-label={t("team.language_label")}
                data-guide={`team-language-${id}`}
              >
                <option value="auto">
                  {t("team.language_auto", {
                    language: t(
                      `team.language_${interfaceLanguage}`,
                    ),
                  })}
                </option>
                <option value="de">{t("team.language_de")}</option>
                <option value="en">{t("team.language_en")}</option>
              </select>
            </label>
            <label
              className="mb-1 flex items-center justify-between gap-2 px-1 text-[10px] text-base-content/60"
              data-guide="team-paradigm"
            >
              <span className="min-w-0 truncate">{t("team.paradigm_label")}</span>
              <select
                className="select select-xs"
                value={paradigmFor(id)}
                onChange={(event) =>
                  void updateWorkspace(id, {
                    teamDiscussionParadigm:
                      normalizeTeamDiscussionParadigm(event.target.value),
                  })
                }
                aria-label={t("team.paradigm_label")}
                title={t(`team.paradigm_${paradigmFor(id)}_hint`)}
                data-guide={`team-paradigm-${id}`}
              >
                {TEAM_DISCUSSION_PARADIGMS.map((value) => (
                  <option key={value} value={value}>
                    {t(`team.paradigm_${value}`)}
                  </option>
                ))}
              </select>
            </label>
            <p className="mb-1 px-1 text-[9px] leading-relaxed text-base-content/45">
              {t(`team.paradigm_${paradigmFor(id)}_hint`)}
            </p>
            <label
              className="mb-1 flex items-center justify-between gap-2 px-1 text-[10px] text-base-content/60"
              data-guide="team-cap"
            >
              <span className="min-w-0 truncate">{t("team.max_turns_label")}</span>
              <select
                className="select select-xs"
                value={Math.min(
                  6,
                  Math.max(
                    1,
                    Number(workspaceById.get(id)?.teamMaxTurns) || 6,
                  ),
                )}
                onChange={(event) =>
                  void updateWorkspace(id, {
                    teamMaxTurns: Number(event.target.value),
                  })
                }
                aria-label={t("team.max_turns_label")}
                data-guide={`team-max-turns-${id}`}
              >
                {[1, 2, 3, 4, 5, 6].map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
            </label>
            {members.length > 0 ? (
              <ul
                className={`flex flex-col ${isActive(id) ? "" : "opacity-45"}`}
              >
                {members.map((member) => (
                  <MemberRow
                    key={member.id}
                    member={member}
                    modelsData={modelsData}
                    onEdit={(entry) =>
                      openEdit({ ...entry, workspaceId: member.workspaceId })
                    }
                    onRemove={removeMember}
                    onRun={runMember}
                    onSuggest={suggestForMember}
                    suggestReplies={suggestsReplies(member.workspaceId)}
                  />
                ))}
              </ul>
            ) : total === 0 && id === ids[0] ? (
              <p className="px-1 py-2 text-[11px] leading-relaxed text-base-content/60">
                {t("team.empty")}
              </p>
            ) : null}
            {id === ids[0] && (
              <div className="mt-1 px-1">
                <button
                  type="button"
                  data-guide="team-catalogue"
                  onClick={openCatalogue}
                  title={t("team.catalogue_hint")}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-base-300 px-2 py-1.5 text-[11px] font-medium text-base-content/70 hover:border-accent hover:text-accent"
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("team.catalogue")}
                </button>
              </div>
            )}
          </section>
        ))}
      </div>

      <div className="flex flex-col gap-1 px-1">
        {total > 0 && (
          <p className="flex items-center gap-1 text-[9px] text-base-content/40">
            <Bot className="h-3 w-3" aria-hidden="true" />
            {anyActive ? t("team.hint") : t("team.paused_hint")}
          </p>
        )}
        <p className="text-[9px] text-base-content/40">
          {t(
            paradigmFor(ids.find(isActive) ?? ids[0]) === "report"
              ? "team.round_cost_report"
              : "team.round_cost",
            {
              count: Math.min(
                6,
                Math.max(
                  1,
                  Number(workspaceById.get(ids[0])?.teamMaxTurns) || 6,
                ),
              ),
            },
          )}
        </p>
      </div>
    </div>
  );
}
