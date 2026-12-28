import Tooltip from "../Others/Tooltip";
import { useTranslation } from "react-i18next";
import { useSendWithEnter } from "../../hooks/useSendWithEnter";
import { SendFilled } from "@carbon/icons-react";
import {
  isDataClassificationBlocked,
  isSafeSettings,
} from "../../utils/dataSafety";

export default function SendButton({
  localState,
  setLocalState,
  handleSend,
  prompt,
  teamMembers = [],
  modelsData = [],
}) {
    const { t } = useTranslation();
    const sendWithEnter = useSendWithEnter();
    const sendShortcutKey = sendWithEnter
        ? "common.send_shortcut"
        : "common.send_shortcut_shift_enter";

    const loading = localState.messages[localState.messages.length - 2]?.role === "assistant"
    ? localState.messages[localState.messages.length - 2]?.loading || false
    : false;
    const attachments = localState.messages[localState.messages.length - 1].content.slice(1);
    const safetyContext = { teamMembers, modelsData };
    const isSafe = isSafeSettings(localState, safetyContext);
    const blocked = isDataClassificationBlocked(localState, safetyContext);

    if (loading) return null;

    const hasPrompt = prompt !== "" || attachments.length > 0;
    const className = blocked
      ? "cursor-not-allowed opacity-40 text-warning"
      : hasPrompt
        ? "cursor-pointer " + (isSafe ? "text-success" : "text-warning")
        : "opacity-10 " + (isSafe ? "text-success" : "text-warning");
    const tooltip = blocked
      ? t("conversation.data_classification.send_blocked_short")
      : t(sendShortcutKey);

    return (
        <Tooltip text={tooltip}>
            <SendFilled
                size={28}
                className={className}
                onClick={blocked ? undefined : handleSend}
                aria-disabled={blocked || undefined}
                data-guide="send"
            />
        </Tooltip>
    );
}
