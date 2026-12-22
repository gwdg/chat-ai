import { useTranslation } from "react-i18next";
import { useModal } from "../../modals/ModalContext";
import { useConversationInstructions } from "../../db/conversationInstructions";

export default function InstructionsIndicator({ conversationId }) {
  const { t } = useTranslation();
  const { openModal } = useModal();
  const snapshot = useConversationInstructions(conversationId);
  if (!snapshot) return null;

  const loaded = snapshot.entries.filter((entry) => entry.status === "loaded");
  const attention = snapshot.entries.some(
    (entry) => entry.status !== "missing" && (entry.status !== "loaded" || entry.warn),
  );
  if (!loaded.length && !attention) return null;

  return (
    <button
      type="button"
      data-guide="workspace-instructions"
      className={`btn btn-ghost btn-sm gap-1 ${attention ? "text-warning" : ""}`}
      title={t("workspace_instructions.badge_title")}
      aria-label={t("workspace_instructions.badge_title")}
      onClick={() => openModal("workspaceInstructions", { conversationId })}
    >
      <span aria-hidden="true" className="text-sm">§</span>
      <span className="hidden xl:inline">
        {loaded.length
          ? t("workspace_instructions.badge", { count: loaded.length })
          : t("workspace_instructions.badge_attention")}
      </span>
    </button>
  );
}
