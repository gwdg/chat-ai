import { useTranslation } from "react-i18next";

import BaseModal from "../BaseModal";

/**
 * Shown once, the first time a reader rates an answer.
 *
 * A rating always sends the thumbs value and the comment. Whether the chat text
 * travels too depends on "send chat transcripts" and, for a brand with a consent
 * gate, on the chat-content consent — so the card names the actual behaviour
 * instead of a generic "data is sent" sentence.
 */
export default function FeedbackNoticeModal({
  isOpen,
  onClose,
  includeTranscript = false,
  onConfirm,
}) {
  const { t } = useTranslation();

  const continueWith = () => {
    onConfirm?.();
    onClose?.();
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="feedback.notice.title"
      maxWidth="max-w-lg"
    >
      <p className="text-sm leading-relaxed text-base-content/80">
        {t(
          includeTranscript
            ? "feedback.notice.with_transcript"
            : "feedback.notice.rating_only",
        )}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-base-content/60">
        {t("feedback.notice.change_hint")}
      </p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className="btn btn-ghost btn-sm">
          {t("common.cancel")}
        </button>
        <button
          type="button"
          onClick={continueWith}
          className="btn btn-primary btn-sm"
        >
          {t(
            includeTranscript
              ? "feedback.notice.confirm_with_transcript"
              : "feedback.notice.confirm_rating_only",
          )}
        </button>
      </div>
    </BaseModal>
  );
}
