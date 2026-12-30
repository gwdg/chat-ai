import { useTranslation } from "react-i18next";
import { TrashCan } from "@carbon/icons-react";
import { useToast } from "../../../hooks/useToast";
import { useModal } from "../../../modals/ModalContext";


export default function DeleteChatButton({
  localState,
  setLocalState,
  variant = "menu",
  closeMenu = null,
  convId = null,
  conversations = null,
}) {
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const { openModal } = useModal();

  const handleDeleteChat = () => {
    openModal("deleteChat", {
        id: convId,
        conversations,
        currentConversationId: localState?.id,
    });
  };

  if (variant === "menu") {
    return (
        <button
            type="button"
            role="menuitem"
            onClick={(e) => {
            e.stopPropagation();
            handleDeleteChat();
            closeMenu();
            }}
            className="group flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-error transition-colors hover:bg-error/10"
        >
            <TrashCan size={14} />
            {t("common.delete")}
        </button>
    )
  }

  // Default fallback
  return null;
}
