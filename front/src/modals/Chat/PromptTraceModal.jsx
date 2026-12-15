import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import BaseModal from "../BaseModal";
import {
  getPromptTrace,
  subscribePromptTrace,
} from "../../utils/promptTrace";

/**
 * Read-only view of the blocks that were appended to this chat's system prompt in
 * its last request. The labels come from the same i18n keys the send paths use, so
 * the dialog names the feature, not a generic section.
 */
export default function PromptTraceModal({
  isOpen,
  onClose,
  conversationId,
  trace: given = null,
}) {
  const { t } = useTranslation();
  const trace = useSyncExternalStore(
    subscribePromptTrace,
    getPromptTrace,
    getPromptTrace,
  );
  const mine = given
    ? given
    : trace && (!conversationId || trace.conversationId === conversationId)
      ? trace
      : null;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="prompt_trace.title"
      maxWidth="max-w-2xl"
      fullScreenOnCompact
    >
      <p className="text-xs leading-relaxed text-base-content/70">
        {t("prompt_trace.intro")}
      </p>

      {!mine ? (
        <p className="mt-4 text-sm text-base-content/70">
          {t(trace ? "prompt_trace.other" : "prompt_trace.empty")}
        </p>
      ) : (
        <div className="mt-3 flex max-h-[55vh] flex-col gap-3 overflow-y-auto">
          {mine.blocks.map((block) => (
            <section
              key={block.id}
              data-guide={`prompt-trace-${block.id}`}
              className="rounded-lg border border-base-300"
            >
              <h3 className="flex items-center justify-between gap-2 border-b border-base-300 bg-base-200/60 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-base-content/60">
                {t(block.labelKey)}
                <span className="font-normal normal-case text-base-content/40">
                  {t("prompt_trace.readonly")}
                </span>
              </h3>
              <pre className="max-h-48 overflow-auto whitespace-pre-wrap px-2 py-1.5 font-mono text-[10px] leading-relaxed text-base-content/70">
                {block.text}
              </pre>
            </section>
          ))}
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          {t("common.close")}
        </button>
      </div>
    </BaseModal>
  );
}
