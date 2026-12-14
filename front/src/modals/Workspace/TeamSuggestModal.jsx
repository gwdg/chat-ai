import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import BaseModal from "../BaseModal";
import { getConversation } from "../../db";
import { useToast } from "../../hooks/useToast";
import { addSuggestedTeam } from "../../team/actions";
import { suggestTeam } from "../../team/suggestTeam";
import {
  listWorkspaceIndex,
  openTeamWorkspace,
} from "../../team/workspaceAccess";

/**
 * "Suggest team": proposes members from the chat and the file tree, then writes
 * the accepted ones as `agents/<slug>/AGENTS.md` so they stay editable.
 */
export default function TeamSuggestModal({
  isOpen,
  onClose,
  workspaceId,
  conversationId,
}) {
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [selected, setSelected] = useState([]);

  useEffect(() => {
    if (!isOpen || !workspaceId) return undefined;
    let cancelled = false;
    setLoading(true);
    setError("");
    setCandidates([]);
    setSelected([]);

    const run = async () => {
      let workspace = null;
      try {
        const conversation = conversationId
          ? await getConversation(conversationId).catch(() => null)
          : null;
        const fileIndex = conversationId
          ? await (async () => {
              workspace = await openTeamWorkspace(
                workspaceId,
                conversationId,
              );
              return listWorkspaceIndex(workspace.vfs, {
                maxEntries: 150,
                maxDepth: 3,
              });
            })()
          : [];
        const model =
          (typeof conversation?.settings?.model === "string"
            ? conversation.settings.model
            : conversation?.settings?.model?.id) ||
          import.meta.env.VITE_PROPOSAL_GENERATION_MODEL ||
          import.meta.env.VITE_DEFAULT_SETTINGS?.model?.id;
        const result = await suggestTeam({
          messages: conversation?.messages ?? [],
          title: conversation?.title,
          fileIndex,
          model,
        });
        if (cancelled) return;
        setCandidates(result);
        setSelected(result.map((_, index) => index));
      } catch (reason) {
        if (!cancelled) {
          setError(reason?.message || t("team.suggest_failed"));
        }
      } finally {
        workspace?.close?.();
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [isOpen, workspaceId, conversationId, t]);

  const toggle = (index) =>
    setSelected((previous) =>
      previous.includes(index)
        ? previous.filter((value) => value !== index)
        : [...previous, index],
    );

  const accept = async () => {
    const chosen = candidates.filter((_, index) => selected.includes(index));
    if (!chosen.length) return;
    try {
      const result = await addSuggestedTeam(
        workspaceId,
        chosen.map((candidate) => ({
          name: candidate.name,
          prompt: candidate.prompt,
        })),
      );
      const added = result?.added ?? 0;
      if (!added) {
        notifySuccess(t("team.members_none"));
      } else if (result?.skipped) {
        notifySuccess(
          t("team.members_partial", { added, skipped: result.skipped }),
        );
      } else {
        notifySuccess(t("team.suggest_added", { count: added }));
      }
      onClose?.();
    } catch (reason) {
      notifyError(reason?.message || t("team.save_failed"));
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="team.suggest_title"
      maxWidth="max-w-2xl"
    >
      <p className="text-xs leading-relaxed text-base-content/70">
        {t("team.suggest_intro")}
      </p>

      {loading && (
        <p className="mt-4 text-sm text-base-content/70" aria-live="polite">
          {t("team.suggest_loading")}
        </p>
      )}
      {error && <p className="mt-4 text-sm text-error">{error}</p>}
      {!loading && !error && candidates.length === 0 && (
        <p className="mt-4 text-sm text-base-content/70">
          {t("team.suggest_empty")}
        </p>
      )}

      <div className="mt-3 flex max-h-[50vh] flex-col gap-2 overflow-y-auto">
        {candidates.map((candidate, index) => (
          <label
            key={`${candidate.name}-${index}`}
            className="flex gap-2 rounded-lg border border-base-300 p-2"
            data-guide={`team-suggest-candidate-${index}`}
          >
            <input
              type="checkbox"
              className="checkbox checkbox-xs mt-1"
              checked={selected.includes(index)}
              onChange={() => toggle(index)}
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-base-content">
                {candidate.name}
              </span>
              {candidate.why && (
                <span className="mt-0.5 block text-[11px] leading-relaxed text-base-content/65">
                  {candidate.why}
                </span>
              )}
              <details className="mt-1">
                <summary className="cursor-pointer text-[10px] text-accent">
                  {t("team.suggest_preview")}
                </summary>
                <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-base-200 p-2 font-mono text-[10px] text-base-content/70">
                  {candidate.prompt}
                </pre>
              </details>
            </span>
          </label>
        ))}
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          {t("common.cancel")}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={loading || !selected.length}
          onClick={() => void accept()}
          data-guide="team-suggest-accept"
        >
          {t("team.suggest_accept", { count: selected.length })}
        </button>
      </div>
    </BaseModal>
  );
}
