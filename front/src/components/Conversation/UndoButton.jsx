import { useTranslation } from "react-i18next";
import Tooltip from "../Others/Tooltip";
import { Undo2 } from "lucide-react";
import { planTeamUndo } from "../../utils/undoPlan";

export default function UndoButton({ localState, setLocalState }) {
  const { t } = useTranslation();
  const loading = localState.messages[localState.messages.length - 2]?.role === "assistant"
    ? localState.messages[localState.messages.length - 2]?.loading || false
    : false;

  // Function to handle retry of last message
  const handleUndo = (e) => {
    e.preventDefault();
    setLocalState(prev => {
      // A team reply is not a chat-model turn: undo removes the reply itself. When
      // it answered a @mention directly, the user's message becomes the draft again.
      const teamPlan = planTeamUndo(prev.messages);
      if (teamPlan) return { ...prev, messages: teamPlan, flush: true };
      if (prev.messages.length <= 3) return prev;
      // Truncated messages after the removal
      const truncated = prev.messages.slice(0, Math.max(2, prev.messages.length - 2))

      // Check if the user prompt has attachments
      const prompt = prev.messages[prev.messages.length - 1];
      const hasAttachments =
        Array.isArray(prompt.content) &&
        prompt.content.length > 1

      // If no attachments, move on
      if (!hasAttachments) {
        return { ...prev, messages: truncated };
      }

      // Append all attachments to the new last message
      const newPrompt = {
        ...truncated[truncated.length - 1],
        content: [
          ...truncated[truncated.length - 1].content,
          ...prompt.content.slice(1),
        ],
      }
      
      const merged = [...truncated]; // Avoid mutating prev
      merged[merged.length - 1] = newPrompt;
      // Return new truncated
      return { ...prev, messages: merged };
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
