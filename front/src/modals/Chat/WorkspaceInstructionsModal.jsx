import { useState } from "react";
import BaseModal from "../BaseModal";
import { useTranslation } from "react-i18next";
import { setConversationInstructionsDisabled, useConversationInstructions } from "../../db/conversationInstructions";
import { INSTRUCTIONS_FILE, reloadConversationInstructions } from "../../workspace/instructions";

const STATUS_KEYS = {
  missing: "not_present",
  too_large: "too_large",
  over_total_limit: "over_total_limit",
  unsupported: "unsupported",
  error: "error",
};

export default function WorkspaceInstructionsModal({ isOpen, onClose, conversationId }) {
  const { t, i18n } = useTranslation();
  const snapshot = useConversationInstructions(conversationId);
  const entries = snapshot?.entries ?? [];
  const [reloading, setReloading] = useState(false);
  const [reloadError, setReloadError] = useState("");
  const [toggling, setToggling] = useState(false);

  const toggleLoaded = async () => {
    if (!snapshot) return;
    setToggling(true);
    setReloadError("");
    try {
      await setConversationInstructionsDisabled(conversationId, !snapshot.disabled);
    } catch (error) {
      setReloadError(error instanceof Error ? error.message : String(error ?? ""));
    } finally {
      setToggling(false);
    }
  };

  const reload = async () => {
    setReloading(true);
    setReloadError("");
    try {
      await reloadConversationInstructions(conversationId);
    } catch (error) {
      setReloadError(error instanceof Error ? error.message : String(error ?? ""));
    } finally {
      setReloading(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="workspace_instructions.title"
      maxWidth="max-w-2xl"
    >
      <div className="flex flex-col gap-3 max-h-[65dvh] overflow-y-auto pr-1" data-guide="workspace-instructions-viewer">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <p className="text-sm opacity-70 flex-1 min-w-[16rem]">{t("workspace_instructions.frozen_note")}</p>
          <div className="flex items-center gap-2">
            {snapshot && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                data-guide="workspace-instructions-toggle"
                disabled={toggling}
                onClick={toggleLoaded}
              >
                {snapshot.disabled
                  ? t("workspace_instructions.load_saved")
                  : t("workspace_instructions.unload")}
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              data-guide="workspace-instructions-reload"
              disabled={reloading}
              onClick={reload}
            >
              {reloading ? t("workspace_instructions.reloading") : t("workspace_instructions.reload")}
            </button>
          </div>
        </div>
        {snapshot?.disabled && (
          <p className="text-sm text-warning">{t("workspace_instructions.unloaded_note")}</p>
        )}
        {reloadError && <p className="text-sm text-error">{reloadError}</p>}
        {!snapshot && (
          <p className="text-sm">{t("workspace_instructions.not_captured")}</p>
        )}
        {entries.map((entry) => (
          <section key={`${entry.kind}:${entry.id}`} className="border border-base-300 rounded-box p-3">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <div className="font-semibold flex items-center gap-2">
                  {entry.kind === "chat" ? t("workspace_instructions.chat_folder") : entry.label}
                  {entry.status === "loaded" && entry.warn && (
                    <span className="badge badge-warning badge-sm">
                      {t("workspace_instructions.large_warning")}
                    </span>
                  )}
                </div>
                <div className="text-xs opacity-60">
                  {entry.kind === "chat" ? t("workspace_instructions.chat_source") : t("workspace_instructions.workspace_source")} · {INSTRUCTIONS_FILE}
                  {typeof entry.bytes === "number" ? ` · ${entry.bytes} B` : ""}
                </div>
              </div>
              <span className={`badge badge-sm ${entry.status === "loaded" ? (entry.warn ? "badge-warning" : "badge-success") : "badge-ghost"}`}>
                {entry.status === "loaded"
                  ? t("workspace_instructions.loaded")
                  : t(`workspace_instructions.${STATUS_KEYS[entry.status] ?? "error"}`)}
              </span>
            </div>
            {entry.status === "loaded" ? (
              <pre className="mt-3 p-2 bg-base-200 rounded text-xs whitespace-pre-wrap break-words">{entry.content?.trim() ? entry.content : t("workspace_instructions.empty_file")}</pre>
            ) : (
              <p className="mt-2 text-xs opacity-70">
                {entry.status === "missing"
                  ? t("workspace_instructions.missing_hint")
                  : entry.error || t(`workspace_instructions.${STATUS_KEYS[entry.status] ?? "error"}_hint`)}
              </p>
            )}
          </section>
        ))}
        {snapshot?.capturedAt && (
          <p className="text-xs opacity-60">
            {t("workspace_instructions.captured_at", {
              date: new Date(snapshot.capturedAt).toLocaleString(i18n.resolvedLanguage || i18n.language || undefined),
            })}
          </p>
        )}
      </div>
    </BaseModal>
  );
}
