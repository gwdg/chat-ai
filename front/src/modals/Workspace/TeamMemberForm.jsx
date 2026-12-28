import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { saveTeamParticipant } from "../../db/workspaceDb";
import ModelButton from "../../components/Prompt/ModelButton";
import WarningExternalModel from "../../components/Header/WarningExternalModel";
import { useBrand } from "../../config/BrandProvider";
import { isDataClassificationConfidential } from "../../config/dataClassification";
import { isExternalModel } from "../../utils/modelExternality";

/**
 * The free-text member form: name, optional model and the role prompt. Used by the
 * edit dialog and by the "Free text" tab of the add catalogue, so both write the
 * same row and report the same duplicate error.
 */
export default function TeamMemberForm({
  workspaceId,
  participant = null,
  modelsData = [],
  localState = null,
  userData = null,
  onSaved,
  onCancel,
}) {
  const { t } = useTranslation();
  const { brand } = useBrand();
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

  // Only the classification (never a chat model) is passed to the shared
  // selector: the member keeps its own model, and the picker only needs to know
  // whether external models may be offered here.
  const classificationState = useMemo(
    () => ({
      id: localState?.id,
      isMetaChat: localState?.isMetaChat,
      settings: {
        data_classification: localState?.settings?.data_classification,
      },
    }),
    [
      localState?.id,
      localState?.isMetaChat,
      localState?.settings?.data_classification,
    ],
  );
  const confidential = isDataClassificationConfidential(
    classificationState,
    brand,
  );
  const availableModels = useMemo(() => {
    const list = Array.isArray(modelsData) ? modelsData : [];
    return confidential
      ? list.filter((entry) => !isExternalModel(entry))
      : list;
  }, [modelsData, confidential]);
  const selectedModel = useMemo(() => {
    const id = model.trim();
    if (!id) return null;
    const found = availableModels.find((entry) => entry.id === id);
    if (found) return found;
    // Keep showing a stored id the deployment no longer lists, except in a
    // confidential context where an unknown model cannot be assumed internal.
    if (confidential) return null;
    return { id, name: id, input: [], output: [] };
  }, [model, availableModels, confidential]);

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
        model: selectedModel?.id || null,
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

      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium text-base-content">
          {t("team.model_label")}
        </span>
        <div className="flex min-w-0 items-center gap-2">
          <div className="min-w-0 flex-1">
            <ModelButton
              localState={classificationState}
              modelsData={modelsData}
              selectedModel={selectedModel}
              onChange={(entry) => setModel(entry?.id || "")}
              allowClear
              clearLabel={t("team.model_same_as_chat")}
              onClear={() => setModel("")}
              dataGuide="team-member-model"
            />
          </div>
          {selectedModel && isExternalModel(selectedModel) && (
            <WarningExternalModel
              localState={{ settings: { model: selectedModel } }}
              userData={userData}
              compact
              portalPanel
            />
          )}
        </div>
        <span className="text-[10px] text-base-content/50">
          {t("team.model_hint")}
        </span>
      </div>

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
