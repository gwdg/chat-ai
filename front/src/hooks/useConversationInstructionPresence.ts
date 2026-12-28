import { useEffect, useState } from "react";
import { hasConversationInstructionFile } from "../workspace/instructions";
import { WORKSPACE_FILES_CHANGED_EVENT } from "../workspace/filesChanged";

/** Probes for an instruction file without loading its content. */
export function useConversationInstructionPresence(
  conversationId: string | undefined,
  refreshKey?: unknown,
) {
  const [present, setPresent] = useState(false);
  useEffect(() => {
    if (!conversationId) {
      setPresent(false);
      return;
    }
    let cancelled = false;
    const check = () => {
      void hasConversationInstructionFile(conversationId)
        .then((found) => {
          if (!cancelled) setPresent(found);
        })
        .catch(() => {
          if (!cancelled) setPresent(false);
        });
    };
    check();
    window.addEventListener("focus", check);
    window.addEventListener(WORKSPACE_FILES_CHANGED_EVENT, check);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", check);
      window.removeEventListener(WORKSPACE_FILES_CHANGED_EVENT, check);
    };
  }, [conversationId, refreshKey]);
  return present;
}
