import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import BaseModal from "../BaseModal";
import {
  listTeamParticipants,
  saveTeamParticipant,
} from "../../db/workspaceDb";
import { listTeamFiles } from "../../team/actions";
import { createWorkspaceRootProvider } from "../../workspace/workspaceRoot";
import { streamOf } from "../../workspace/bytes";
import { openTeamWorkspace, readWorkspaceText } from "../../team/workspaceAccess";

/**
 * Add or edit one team member: an inline prompt, or an AGENTS.md file in the
 * workspace. A file member writes its edits back to the file, so there is one
 * source of truth rather than a prompt that drifts from the markdown.
 */
export default function TeamMemberModal({
  isOpen,
  onClose,
  workspaceId,
  participant = null,
  conversationId,
  modelsData = [],
}) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [prompt, setPrompt] = useState("");
  const [sourcePath, setSourcePath] = useState(null);
  const [files, setFiles] = useState([]);
  const [fileCount, setFileCount] = useState(0);
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !workspaceId) return;
    setName(participant?.name ?? "");
    setPrompt(participant?.prompt ?? "");
    setSourcePath(participant?.sourcePath ?? null);
    setModel(participant?.model ?? "");
    setError("");
    void Promise.all([
      listTeamFiles(workspaceId).catch(() => []),
      listTeamParticipants(workspaceId).catch(() => []),
    ]).then(([paths, members]) => {
      // A file that already backs another member is not offered: saving it would
      // give two roles the same markdown, which cannot be edited apart.
      const used = new Set(
        members
          .filter((member) => member.id !== participant?.id)
          .map((member) => member.sourcePath)
          .filter(Boolean),
      );
      setFileCount(paths.length);
      setFiles(paths.filter((path) => !used.has(path)));
    });
  }, [isOpen, workspaceId, participant]);

  const isFileMember = Boolean(sourcePath);

  const loadFile = async (path) => {
    if (!workspaceId) return;
    setSourcePath(path);
    setError("");
    let handle = null;
    try {
      handle = await openTeamWorkspace(workspaceId, conversationId);
      const text = await readWorkspaceText(handle.vfs, path);
      setPrompt(text);
      if (!name.trim()) {
        const heading = text.match(/^#\s+(.+)$/m)?.[1]?.trim();
        if (heading) setName(heading);
      }
    } catch (reason) {
      setError(reason?.message || t("team.file_read_failed"));
    } finally {
      handle?.close?.();
    }
  };

  const save = async () => {
    if (!name.trim() || !prompt.trim()) return;
    setBusy(true);
    setError("");
    try {
      // A file member keeps its prompt in the markdown; an inline member has no
      // path. Both carry the optional model of their own.
      if (sourcePath) {
        const provider = createWorkspaceRootProvider(workspaceId);
        await provider.connect().catch(() => {});
        try {
          await provider.write(sourcePath, streamOf(prompt), {
            overwrite: true,
          });
        } finally {
          provider.close?.();
        }
      }
      await saveTeamParticipant({
        id: participant?.id,
        workspaceId,
        name: name.trim(),
        prompt,
        sourcePath: sourcePath ?? null,
        model: model.trim() || null,
      });
      onClose?.();
    } catch (reason) {
      setError(
        reason?.code === "DUPLICATE_MEMBER"
          ? t("team.duplicate_member", { name: name.trim() })
          : reason?.message || t("team.save_failed"),
      );
    } finally {
      setBusy(false);
    }
  };

  const mode = useMemo(
    () => (isFileMember ? "file" : "prompt"),
    [isFileMember],
  );

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey={
        participant ? "team.edit_title" : "team.add_title"
      }
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-base-content">
            {t("team.name_label")}
          </span>
          <input
            className="input input-sm w-full"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("team.name_placeholder")}
            data-guide="team-member-name"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-base-content">
            {t("team.model_label")}
          </span>
          <select
            className="select select-sm w-full"
            value={model}
            onChange={(event) => setModel(event.target.value)}
            data-guide="team-member-model"
          >
            <option value="">{t("team.model_same_as_chat")}</option>
            {modelsData.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name || entry.id}
              </option>
            ))}
          </select>
          <span className="text-[10px] text-base-content/50">
            {t("team.model_hint")}
          </span>
        </label>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-base-content">
            {t("team.source_label")}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={`btn btn-xs ${mode === "prompt" ? "btn-primary" : "btn-ghost"}`}
              onClick={() => setSourcePath(null)}
            >
              {t("team.source_prompt")}
            </button>
            <span className="text-[10px] text-base-content/50">
              {t("team.source_or_file")}
            </span>
            <select
              className="select select-xs max-w-[60%]"
              value={sourcePath ?? ""}
              onChange={(event) =>
                event.target.value
                  ? void loadFile(event.target.value)
                  : setSourcePath(null)
              }
              aria-label={t("team.source_file_label")}
            >
              <option value="">{t("team.source_file_none")}</option>
              {files.map((path) => (
                <option key={path} value={path}>
                  {path}
                </option>
              ))}
            </select>
          </div>
          {files.length === 0 && (
            <p className="text-[10px] text-base-content/50">
              {fileCount
                ? t("team.source_all_used")
                : t("team.source_no_files")}
            </p>
          )}
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-base-content">
            {isFileMember
              ? t("team.file_content_label")
              : t("team.prompt_label")}
          </span>
          <textarea
            className="textarea min-h-56 w-full font-mono text-xs"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={t("team.prompt_placeholder")}
            data-guide="team-member-prompt"
          />
          <span className="text-[10px] text-base-content/50">
            {isFileMember
              ? t("team.file_hint", { path: sourcePath })
              : t("team.prompt_hint")}
          </span>
        </label>

        {error && <p className="text-xs text-error">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={busy || !name.trim() || !prompt.trim()}
            onClick={() => void save()}
            data-guide="team-member-save"
          >
            {t("team.save")}
          </button>
        </div>
      </div>
    </BaseModal>
  );
}
