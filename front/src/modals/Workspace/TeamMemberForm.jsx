import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { saveTeamParticipant } from "../../db/workspaceDb";

/**
 * The free-text member form: name, optional model and the role prompt. Used by the
 * edit dialog and by the "Free text" tab of the add catalogue, so both write the
 * same row and report the same duplicate error.
 */
export default function TeamMemberForm({
  workspaceId,
  participant = null,
  modelsData = [],
  onSaved,
  onCancel,
}) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setName(participant?.name ?? "");
    setPrompt(participant?.prompt ?? "");
    setModel(participant?.model ?? "");
    setError("");
  }, [workspaceId, participant]);

  const save = async () => {
    if (!name.trim() || !prompt.trim()) return;
    setBusy(true);
    setError("");
    try {
      await saveTeamParticipant({
        id: participant?.id,
        workspaceId,
        name: name.trim(),
        prompt,
        sourcePath: null,
        model: model.trim() || null,
      });
      onSaved?.();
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

  return (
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

      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-base-content">
          {t("team.prompt_label")}
        </span>
        <textarea
          className="textarea min-h-56 w-full font-mono text-xs"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder={t("team.prompt_placeholder")}
          data-guide="team-member-prompt"
        />
        <span className="text-[10px] text-base-content/50">
          {t("team.prompt_hint")}
        </span>
      </label>

      {error && <p className="text-xs text-error">{error}</p>}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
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
  );
}
