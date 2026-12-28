import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { getConversation } from "../../db";
import { useToast } from "../../hooks/useToast";
import { addCatalogueEntries } from "../../team/actions";
import {
  cleanCharacterName,
  generateFamousCharacter,
} from "../../team/characterProfile";

/**
 * Type a famous person or character and create a complete teammate on the fly.
 * The proposal model writes the system prompt, role and reply-suggestion saying;
 * the user sees the generated profile and can edit it before adding it.
 */
export default function TeamCharacterPanel({
  workspaceId,
  conversationId,
  language = "en",
  onDone,
  onCancel,
}) {
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    setName("");
    setDraft(null);
    setError("");
    setBusy(false);
    setSaving(false);
  }, [workspaceId]);

  const resolveModel = async () => {
    const conversation = conversationId
      ? await getConversation(conversationId).catch(() => null)
      : null;
    return (
      (typeof conversation?.settings?.model === "string"
        ? conversation.settings.model
        : conversation?.settings?.model?.id) ||
      import.meta.env.VITE_PROPOSAL_GENERATION_MODEL ||
      import.meta.env.VITE_DEFAULT_SETTINGS?.model?.id
    );
  };

  const generate = async () => {
    const cleanName = cleanCharacterName(name);
    if (!cleanName) return;
    setBusy(true);
    setError("");
    setDraft(null);
    try {
      const model = await resolveModel();
      const profile = await generateFamousCharacter({
        name: cleanName,
        language,
        model,
      });
      setDraft(profile);
    } catch (reason) {
      setError(reason?.message || t("team.famous_failed"));
    } finally {
      setBusy(false);
    }
  };

  const add = async () => {
    if (!draft || !workspaceId) return;
    setSaving(true);
    setError("");
    try {
      const result = await addCatalogueEntries(workspaceId, [draft], language);
      const added = result?.added ?? 0;
      if (!added) {
        setError(t("team.duplicate_member", { name: draft.name }));
        return;
      }
      notifySuccess(t("team.catalogue_added", { count: added }));
      onDone?.();
    } catch (reason) {
      notifyError(reason?.message || t("team.save_failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs leading-relaxed text-base-content/70">
        {t("team.famous_intro")}
      </p>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-base-content">
          {t("team.famous_name_label")}
        </span>
        <div className="flex gap-2">
          <input
            className="input input-sm min-w-0 flex-1"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !busy && name.trim()) {
                event.preventDefault();
                void generate();
              }
            }}
            placeholder={t("team.famous_name_placeholder")}
            data-guide="team-famous-name"
          />
          <button
            type="button"
            className="btn btn-primary btn-sm shrink-0"
            disabled={busy || !name.trim()}
            onClick={() => void generate()}
            data-guide="team-famous-generate"
          >
            {busy ? t("team.famous_generating") : t("team.famous_generate")}
          </button>
        </div>
        <span className="text-[10px] text-base-content/50">
          {t("team.famous_name_hint")}
        </span>
      </label>

      {error && <p className="text-xs text-error">{error}</p>}

      {draft && (
        <>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-base-content">
              {t("team.name_label")}
            </span>
            <input
              className="input input-sm w-full"
              value={draft.name}
              onChange={(event) =>
                setDraft((prev) =>
                  prev ? { ...prev, name: event.target.value } : prev,
                )
              }
              data-guide="team-famous-preview-name"
            />
          </label>
          <p className="text-[11px] leading-relaxed text-base-content/65">
            {draft.role}
          </p>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-base-content">
              {t("team.famous_preview_label")}
            </span>
            <textarea
              className="textarea min-h-56 w-full font-mono text-xs"
              value={draft.prompt}
              onChange={(event) =>
                setDraft((prev) =>
                  prev ? { ...prev, prompt: event.target.value } : prev,
                )
              }
              data-guide="team-famous-prompt"
            />
            <span className="text-[10px] text-base-content/50">
              {t("team.prompt_hint")}
            </span>
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setDraft(null)}
            >
              {t("team.famous_another")}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={saving || !draft.name.trim() || !draft.prompt.trim()}
              onClick={() => void add()}
              data-guide="team-famous-add"
            >
              {t("team.famous_add")}
            </button>
          </div>
        </>
      )}

      {!draft && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCancel}
          >
            {t("common.cancel")}
          </button>
        </div>
      )}
    </div>
  );
}
