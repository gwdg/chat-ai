import { useTranslation } from "react-i18next";
import Tooltip from "../Others/Tooltip";
import { Undo2 } from "lucide-react";
import { planUndo } from "../../utils/undoPlan";

export default function UndoButton({ localState, setLocalState }) {
  const { t } = useTranslation();
  const messages = localState?.messages || [];
  const last = messages[messages.length - 1];
  const previous = messages[messages.length - 2];
  const loading =
    (last?.role === "assistant" && last?.loading) ||
    (previous?.role === "assistant" && previous?.loading) ||
    false;

  const handleUndo = (e) => {
    e.preventDefault();
    setLocalState((prev) => {
      // planUndo handles a team reply (one reply per click, or restoring the
      // directly mentioned user prompt) and a normal LLM/agent reply (removing
      // only the reply and keeping the preceding user prompt for a redo).
      const next = planUndo(prev.messages);
      if (!next) return prev;
      return { ...prev, messages: next, flush: true };
    });
  };

  return (
    <Tooltip text={t("common.undo")}>
      <button
        className="btn btn-circle shadow-lg"
        onClick={handleUndo}
        disabled={loading}
        data-guide="undo"
        aria-label={t("common.undo")}
      >
        <Undo2 className="cursor-pointer h-5 w-5 text-accent hover:text-info transition-colors" />
      </button>
    </Tooltip>
  );
}
