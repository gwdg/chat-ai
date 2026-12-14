import { useMemo, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import {
  Bot,
  Pencil,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Users,
  Zap,
} from "lucide-react";

import {
  deleteTeamParticipant,
  setTeamParticipantEnabled,
  updateWorkspace,
  useTeamParticipantsFor,
  useWorkspaceList,
} from "../../db/workspaceDb";
import { useModal } from "../../modals/ModalContext";
import { useToast } from "../../hooks/useToast";
import {
  participantRole,
  starterTeamFor,
  STARTER_BUNDLES,
} from "../../team/starterTeam";
import { normalizeTeamLanguage } from "../../team/language";
import {
  addStarterTeam,
  exportTeamToFolder,
  importTeamFromFolder,
} from "../../team/actions";
import {
  getTeamRound,
  subscribeTeamRound,
} from "../../team/roundStore";
import {
  TEAM_AUTO_EVENT,
  TEAM_RUN_EVENT,
  TEAM_STIMULUS_EVENT,
  TEAM_STOP_EVENT,
  TEAM_UNDO_EVENT,
} from "../../hooks/useTeamRound";

const heading =
  "mb-1 px-1 text-[10px] font-semibold uppercase tracking-wider text-base-content/45";

function MemberRow({ member, onEdit, modelsData = [] }) {
  const { t } = useTranslation();
  const role = participantRole(member.prompt);
  const modelName = member.model
    ? modelsData.find((model) => model.id === member.model)?.name || member.model
    : null;
  return (
    <li
      className="group flex min-w-0 items-start gap-1 rounded-lg px-1.5 py-1 hover:bg-base-200/70"
      data-guide={`team-member-${member.slug}`}
    >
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
        <p className="truncate text-xs font-medium text-base-content">
          {member.name}
        </p>
        {role && (
          <p className="line-clamp-2 text-[10px] leading-snug text-base-content/55">
            {role}
          </p>
        )}
        {member.sourcePath && (
          <p className="truncate font-mono text-[9px] text-base-content/40">
            {member.sourcePath}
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
          onClick={() => {
            if (window.confirm(t("team.remove_confirm", { name: member.name }))) {
              void deleteTeamParticipant(member.id);
            }
          }}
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
}) {
  const { t, i18n } = useTranslation();
  const { openModal } = useModal();
  const ids = useMemo(
    () => [...new Set(workspaceIds.filter(Boolean))],
    [workspaceIds],
  );
  // One live query over every attached workspace; the rows are grouped below.
  const allMembers = useTeamParticipantsFor(ids);
  const workspaces = useWorkspaceList() ?? [];
  const workspaceById = new Map(workspaces.map((row) => [row.id, row]));
  const interfaceLanguage = String(i18n.language ?? "").toLowerCase().startsWith("de")
    ? "de"
    : "en";
  const isActive = (id) => workspaceById.get(id)?.teamEnabled !== false;
  const anyActive = ids.some(isActive);
  const perWorkspace = ids.map((id) => ({
    id,
    members: allMembers.filter((member) => member.workspaceId === id),
  }));
  const total = allMembers.length;
  const round = useSyncExternalStore(subscribeTeamRound, getTeamRound, getTeamRound);
  const auto = round.auto;
  const { notifySuccess, notifyError } = useToast();

  if (!ids.length) return null;

  const openAdd = (participant = null) =>
    openModal("teamMember", {
      workspaceId: participant?.workspaceId ?? ids[0],
      participant,
      modelsData,
    });

  const suggest = () =>
    openModal("teamSuggest", {
      workspaceId: ids[0],
      conversationId,
    });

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
              onClick={() => window.dispatchEvent(new Event(TEAM_RUN_EVENT))}
              className="rounded px-1.5 py-0.5 text-[10px] font-medium text-accent hover:bg-accent/10 disabled:opacity-40"
              title={t("team.run")}
            >
              {t("team.run")}
            </button>
          )}
          <button
            type="button"
            data-guide="team-stimulus"
            disabled={!total || !anyActive}
            onClick={() =>
              window.dispatchEvent(new Event(TEAM_STIMULUS_EVENT))
            }
            className="flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-accent hover:bg-accent/10 disabled:opacity-40"
            title={t("team.stimulus_hint")}
            aria-label={t("team.stimulus")}
          >
            <Zap className="h-3 w-3" aria-hidden="true" />
            {t("team.stimulus")}
          </button>
          <button
            type="button"
            data-guide="team-add"
            onClick={() => openAdd()}
            aria-label={t("team.add")}
            title={t("team.add")}
            className="rounded p-1 text-base-content/60 hover:bg-base-200 hover:text-accent"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-guide="team-suggest"
            onClick={suggest}
            aria-label={t("team.suggest")}
            title={t("team.suggest")}
            className="rounded p-1 text-base-content/60 hover:bg-base-200 hover:text-accent"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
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

      {conversationId && (
        <label className="flex items-center justify-between gap-2 px-1 text-[10px] text-base-content/60">
          <span className="min-w-0 truncate">{t("team.auto")}</span>
          <input
            type="checkbox"
            className="toggle toggle-xs"
            checked={auto}
            data-guide="team-auto"
            onChange={(event) =>
              window.dispatchEvent(
                new CustomEvent(TEAM_AUTO_EVENT, {
                  detail: { enabled: event.target.checked },
                }),
              )
            }
          />
        </label>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto">
        {perWorkspace.map(({ id, members }) => (
          <section key={id} className="mb-2 min-w-0">
            {ids.length > 1 && (
              <h3 className={heading}>{names?.get(id) ?? ""}</h3>
            )}
            <label className="mb-1 flex items-center justify-between gap-2 px-1 text-[10px] text-base-content/60">
              <span className="min-w-0 truncate">{t("team.active_label")}</span>
              <input
                type="checkbox"
                className="toggle toggle-xs"
                checked={isActive(id)}
                onChange={(event) =>
                  void updateWorkspace(id, {
                    teamEnabled: event.target.checked,
                  })
                }
                aria-label={t("team.active_label")}
                data-guide={`team-active-${id}`}
              />
            </label>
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
            <label className="mb-1 flex items-center justify-between gap-2 px-1 text-[10px] text-base-content/60">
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
                      openAdd({ ...entry, workspaceId: member.workspaceId })
                    }
                  />
                ))}
              </ul>
            ) : total === 0 && id === ids[0] ? (
              <div className="flex flex-col gap-2 px-1 py-2">
                <p className="text-[11px] leading-relaxed text-base-content/60">
                  {t("team.empty")}
                </p>
                {/* The first bundle keeps a static data-guide: the guide
                    validator and the e2e selector look for the literal. */}
                <button
                  type="button"
                  data-guide="team-starter"
                  onClick={() =>
                    void addStarterTeam(
                      ids[0],
                      interfaceLanguage,
                      STARTER_BUNDLES[0],
                    )
                  }
                  className="flex items-center justify-center gap-1.5 rounded-md border border-dashed border-base-300 px-2 py-1.5 text-[11px] font-medium text-base-content/70 hover:border-accent hover:text-accent"
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("team.add_bundle", {
                    name: t(`team.bundle_${STARTER_BUNDLES[0]}`),
                    count: starterTeamFor(interfaceLanguage, STARTER_BUNDLES[0])
                      .length,
                  })}
                </button>
                {STARTER_BUNDLES.slice(1).map((bundle) => (
                  <button
                    key={bundle}
                    type="button"
                    data-guide={`team-starter-${bundle}`}
                    onClick={() =>
                      void addStarterTeam(ids[0], interfaceLanguage, bundle)
                    }
                    className="flex items-center justify-center gap-1.5 rounded-md border border-dashed border-base-300 px-2 py-1.5 text-[11px] font-medium text-base-content/70 hover:border-accent hover:text-accent"
                  >
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("team.add_bundle", {
                      name: t(`team.bundle_${bundle}`),
                      count: starterTeamFor(interfaceLanguage, bundle).length,
                    })}
                  </button>
                ))}
              </div>
            ) : null}
          </section>
        ))}
      </div>

      {total > 0 && (
        <div className="flex flex-col gap-1 px-1">
          <p className="flex items-center gap-1 text-[9px] text-base-content/40">
            <Bot className="h-3 w-3" aria-hidden="true" />
            {anyActive ? t("team.hint") : t("team.paused_hint")}
          </p>
          <div className="flex flex-wrap items-center gap-1 text-[9px]">
            <button
              type="button"
              data-guide="team-undo"
              disabled={!round.canUndoRound || round.running}
              onClick={() =>
                window.dispatchEvent(new Event(TEAM_UNDO_EVENT))
              }
              className="rounded px-1 py-0.5 font-medium text-accent hover:bg-accent/10 disabled:opacity-40"
            >
              {t("team.undo")}
            </button>
            <span className="text-base-content/20">·</span>
            <button
              type="button"
              data-guide="team-import"
              onClick={async () => {
                try {
                  const added = await importTeamFromFolder(ids[0]);
                  notifySuccess(t("team.import_done", { count: added }));
                } catch (reason) {
                  notifyError(reason?.message || t("team.import_failed"));
                }
              }}
              className="rounded px-1 py-0.5 font-medium text-accent hover:bg-accent/10"
            >
              {t("team.import")}
            </button>
            <span className="text-base-content/20">·</span>
            <button
              type="button"
              data-guide="team-export"
              onClick={async () => {
                try {
                  const written = await exportTeamToFolder(ids[0]);
                  notifySuccess(t("team.export_done", { count: written }));
                } catch (reason) {
                  notifyError(reason?.message || t("team.export_failed"));
                }
              }}
              className="rounded px-1 py-0.5 font-medium text-accent hover:bg-accent/10"
            >
              {t("team.export")}
            </button>
          </div>
          <p className="text-[9px] text-base-content/40">
            {t("team.round_cost", {
              count: Math.min(
                6,
                Math.max(
                  1,
                  Number(workspaceById.get(ids[0])?.teamMaxTurns) || 6,
                ),
              ),
            })}
          </p>
        </div>
      )}
    </div>
  );
}
