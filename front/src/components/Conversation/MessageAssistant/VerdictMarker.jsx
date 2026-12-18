import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Bot, CircleAlert, CircleHelp, X } from "lucide-react";

const LABEL_KEYS = {
  partial: "conversation.answer_verification.verdict_partial",
  contradicted: "conversation.answer_verification.verdict_contradicted",
  unsupported: "conversation.answer_verification.verdict_unsupported",
};

const TONE = {
  partial: "badge-info",
  unsupported: "badge-warning",
  contradicted: "badge-error",
};

const ICON = {
  partial: CircleHelp,
  unsupported: CircleAlert,
  contradicted: X,
};

/**
 * A small marker after a sentence the answer judge flagged. Opening it shows
 * why the sentence was flagged, the excerpt number/quote when available and
 * the AI notice.
 */
export default function VerdictMarker({ verdict }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const label = verdict?.label;
  const key = LABEL_KEYS[label];
  const Icon = ICON[label] || CircleHelp;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!key) return null;
  return (
    <>
      <button
        type="button"
        data-guide="answer-verdict-marker"
        className={`badge ${TONE[label] || "badge-warning"} badge-outline badge-xs mx-1 cursor-pointer align-super`}
        aria-label={t(key)}
        title={t(key)}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
      >
        <Icon size={10} aria-hidden="true" />
      </button>
      {open && (
        <span
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 text-left font-normal normal-case"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          }}
        >
          <span
            className="relative flex max-h-[80vh] w-full max-w-md flex-col gap-3 overflow-auto rounded-box bg-base-100 p-4 text-sm text-base-content shadow-xl"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <span className="flex items-start justify-between gap-2">
              <span className="font-semibold">{t(key)}</span>
              <button
                type="button"
                className="btn btn-ghost btn-xs btn-square"
                aria-label={t("conversation.answer_verification.close")}
                onClick={() => setOpen(false)}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </span>
            {verdict.source != null && (
              <span className="text-xs text-base-content/70">
                {t("conversation.answer_verification.source", {
                  n: verdict.source,
                })}
              </span>
            )}
            {verdict.quote && (
              <blockquote className="border-l-2 border-base-300 pl-3 text-xs italic text-base-content/80">
                {verdict.quote}
              </blockquote>
            )}
            <span className="flex items-center gap-1.5 text-[11px] text-base-content/60">
              <Bot size={13} aria-hidden="true" />
              {t("conversation.answer_verification.ai_notice")}
            </span>
          </span>
        </span>
      )}
    </>
  );
}
