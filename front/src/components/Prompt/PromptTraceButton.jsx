import { useTranslation } from "react-i18next";
import { Document } from "@carbon/icons-react";

import Tooltip from "../Others/Tooltip";
import { useModal } from "../../modals/ModalContext";

/**
 * Opens the read-only prompt inspector: what the last request in this chat appended
 * to the system prompt, and which feature added each block.
 */
export default function PromptTraceButton({ conversationId }) {
  const { t } = useTranslation();
  const { openModal } = useModal();

  return (
    <Tooltip text={t("prompt_trace.button")}>
      <button
        type="button"
        data-guide="prompt-trace"
        aria-label={t("prompt_trace.button")}
        onClick={() => openModal("promptTrace", { conversationId })}
        className="flex cursor-pointer text-base-content/60 transition-colors hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
      >
        <Document size={24} aria-hidden="true" />
      </button>
    </Tooltip>
  );
}
