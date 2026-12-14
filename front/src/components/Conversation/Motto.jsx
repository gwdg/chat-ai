import { Trans } from "react-i18next";
import { useSelector } from "react-redux";

import { isChatFeedbackEnabled } from "../../apis/feedback";
import {
  selectFeedbackEnabled,
  selectFeedbackSendTranscripts,
} from "../../Redux/reducers/userSettingsReducer";
import { useFeedbackTranscriptConsent } from "../../hooks/useFeedbackTranscriptConsent";

/**
 * The reassurance under an empty chat.
 *
 * It is only true while no chat text leaves the app. With answer feedback on and
 * chat transcripts enabled (and the brand's chat-content consent granted), the
 * feedback service receives the last turns of every changed chat, so the
 * sentence is dropped instead of promising something the deployment does not do.
 * A rating without transcripts sends no chat text, so the line stays.
 */
export default function Motto() {
  const feedbackEnabled = useSelector(selectFeedbackEnabled);
  const sendTranscripts = useSelector(selectFeedbackSendTranscripts);
  const transcriptConsent = useFeedbackTranscriptConsent();
  const transcriptsTravel =
    isChatFeedbackEnabled() &&
    feedbackEnabled &&
    sendTranscripts &&
    transcriptConsent;

  if (transcriptsTravel) return null;

  return (
    <div className="flex flex-col items-center justify-center w-full pt-20 select-none">
      <p className="filter text-center text-base-content opacity-50 drop-shadow-lg">
        <Trans i18nKey="conversation.empty_message" />
      </p>
    </div>
  );
}
