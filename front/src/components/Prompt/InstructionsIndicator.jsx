import { useTranslation } from "react-i18next";
import { FileText } from "lucide-react";
import { useModal } from "../../modals/ModalContext";
import { useConversationInstructions } from "../../db/conversationInstructions";
import { useConversationInstructionPresence } from "../../hooks/useConversationInstructionPresence";

export default function InstructionsIndicator({ conversationId }) {
  const { t } = useTranslation();
  const { openModal } = useModal();
  const snapshot = useConversationInstructions(conversationId);
  const present = useConversationInstructionPresence(
    conversationId,
    snapshot?.capturedAt,
  );
  if (!snapshot && !present) return null;

  const disabled = snapshot?.disabled === true;
  const loaded = snapshot?.entries.filter((entry) => entry.status === "loaded") ?? [];
  const activeLoaded = disabled ? [] : loaded;
  const attention = !disabled && (snapshot?.entries ?? []).some(
    (entry) => entry.status !== "missing" && (entry.status !== "loaded" || entry.warn),
  );
  const pending = present && activeLoaded.length === 0 && !disabled;
  if (!activeLoaded.length && !attention && !pending && !disabled) return null;

  const suffix = disabled
    ? t("workspace_instructions.unloaded")
    : pending
      ? t("workspace_instructions.not_loaded")
      : "";

  return (
    <button
      type="button"
      data-guide="workspace-instructions"
      className={`btn btn-xs gap-1 ${attention ? "btn-warning" : "btn-accent"}`}
      title={
        disabled
          ? t("workspace_instructions.unloaded_title")
          : pending
            ? t("workspace_instructions.not_loaded_title")
            : t("workspace_instructions.badge_title")
      }
      aria-label={suffix ? `AGENTS.md – ${suffix}` : "AGENTS.md"}
      onClick={() => openModal("workspaceInstructions", { conversationId })}
    >
      <FileText size={14} aria-hidden="true" />
      <span>AGENTS.md</span>
      {suffix && <span className="opacity-70">· {suffix}</span>}
    </button>
  );
}
