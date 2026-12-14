import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import BaseModal from "../BaseModal";
import { useChatWorkspaces } from "../../db/workspaceDb";
import { useToast } from "../../hooks/useToast";
import { writeTeamMemberFile } from "../../team/actions";
import { extractArtefact } from "../../team/artefacts";

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "artefact";

/**
 * Saves a team message's artifact into the chat's workspace under `design/`.
 *
 * The model never writes the workspace: the file is created when the user confirms
 * here, which is the explicit step the read-only team is built around.
 */
export default function TeamSaveArtefactModal({
  isOpen,
  onClose,
  conversationId,
  message,
}) {
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const chatLinks = useChatWorkspaces(conversationId);
  const workspaceId = chatLinks?.[0]?.workspaceId ?? null;
  const artefact = useMemo(() => extractArtefact(message), [message]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const participant = message?.meta?.teamParticipant;
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
    setName(
      `design/${slugify(participant?.name || participant?.slug)}-${stamp}.${artefact.extension}`,
    );
  }, [isOpen, artefact.extension, message]);

  const save = async () => {
    if (!workspaceId || !name.trim()) return;
    const path = name.trim().startsWith("/") ? name.trim() : `/${name.trim()}`;
    setBusy(true);
    try {
      await writeTeamMemberFile(workspaceId, path, artefact.content);
      notifySuccess(t("team.save_done", { path }));
      onClose?.();
    } catch (reason) {
      notifyError(reason?.message || t("team.save_failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="team.save_title"
      maxWidth="max-w-lg"
    >
      <p className="text-xs leading-relaxed text-base-content/70">
        {workspaceId ? t("team.save_folder_hint") : t("team.save_no_workspace")}
      </p>
      <label className="mt-3 flex flex-col gap-1">
        <span className="text-xs font-medium text-base-content">
          {t("team.save_name_label")}
        </span>
        <input
          className="input input-sm w-full font-mono text-xs"
          value={name}
          onChange={(event) => setName(event.target.value)}
          data-guide="team-save-name"
        />
      </label>
      <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-base-200 p-2 font-mono text-[10px] text-base-content/70">
        {artefact.content.slice(0, 2000)}
      </pre>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          {t("common.cancel")}
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={busy || !workspaceId || !name.trim()}
          onClick={() => void save()}
          data-guide="team-save-confirm"
        >
          {t("team.save_confirm")}
        </button>
      </div>
    </BaseModal>
  );
}
