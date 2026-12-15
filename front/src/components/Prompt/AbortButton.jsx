import Tooltip from "../Others/Tooltip";
import { useTranslation } from "react-i18next";
import { abortRequest } from "../../apis/chatCompletions";
import { useToast } from "../../hooks/useToast";
import { extractMessageText } from "../../utils/conversationSummary";
import { StopFilled } from "@carbon/icons-react";

export default function AbortButton({
    localState,
    setLocalState,
}) {
    const { t, i18n } = useTranslation();
    const { notifySuccess, notifyError } = useToast();

    // A running answer is either the last message or sits before the trailing
    // empty user placeholder the composer leaves behind. Team answers can also
    // be appended last, so checking only the second-to-last message hid Stop.
    const messages = localState?.messages || [];
    const lastIndex = messages.length - 1;
    const last = messages[lastIndex];
    const answerIndex =
      last?.role === "user" && !extractMessageText(last).trim()
        ? lastIndex - 1
        : lastIndex;
    const answer = messages[answerIndex];
    const loading =
      answer?.role === "assistant" && (answer?.loading || false);

    // Handle cancellation of ongoing request
    const handleAbort = () => {
        abortRequest(notifyError);
    };

    return loading && (
         <Tooltip text={t("common.abort")}>
            {/* Abort Button */}
            <button className="h-7 w-7 cursor-pointer" onClick={handleAbort}>
            <StopFilled size={28} className="cursor-pointer text-accent" />
            </button>
        </Tooltip>
    );
}