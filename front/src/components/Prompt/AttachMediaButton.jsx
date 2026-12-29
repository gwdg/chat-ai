import { useRef } from "react";

import Tooltip from "../Others/Tooltip";
import { useTranslation } from "react-i18next";
import { useToast } from "../../hooks/useToast";
import { Image } from "@carbon/icons-react";

import { useAttachments } from "../../hooks/useAttachments";
import { isAgentEnabled } from "../../apis/agentEndpoints";

export default function AttachMediaButton({
    localState,
    setLocalState,
}) {
    const { t, i18n } = useTranslation();
    const { notifySuccess, notifyError } = useToast();

    const hiddenFileInputImage = useRef(null);

    const { addAttachments } = useAttachments();

    const model = localState.settings.model;
    const loading = localState.messages[localState.messages.length - 2]?.role === "assistant"
    ? localState.messages[localState.messages.length - 2]?.loading || false
    : false;

    // The agent transcribes audio and keeps images in its workspace, whatever the model
    const agentMode = isAgentEnabled()
    const isAudioSupported = (agentMode || model?.input?.includes("audio") || false)
    const isVideoSupported = (model?.input?.includes("video") || false)
    const isImageSupported = (agentMode || model?.input?.includes("image") || false)

    const getAcceptedFileTypes = (
        isImageSupported,
        isVideoSupported,
        isAudioSupported
    ) => {
        const types = [];

        if (isImageSupported) {
        types.push(".jpg", ".jpeg", ".png", ".gif", ".webp");
        }
        if (isVideoSupported) {
        types.push(".mp4", ".avi");
        }
        if (isAudioSupported) {
        types.push(".mp3", ".wav");
        }

        return types.join(",");
    };

    // Handle media file attachments
    const handleFilesChangeMedia = async (e) => {
        addAttachments({
            localState,
            setLocalState,
            selectedFiles: e.target.files
        });
    };

    return (isImageSupported || isVideoSupported || isAudioSupported) && (
            <>
            <input
            type="file"
            ref={hiddenFileInputImage}
            multiple
            accept={getAcceptedFileTypes(
                isImageSupported,
                isVideoSupported,
                isAudioSupported
            )}
            onChange={handleFilesChangeMedia}
            hidden
            className="hidden"
            />
            <Tooltip text={t("conversation.prompt.attach_media")}>
            <button
                type="button"
                className="h-6 w-6 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                data-guide="attach-media"
                aria-label={t("conversation.prompt.attach_media")}
                onClick={() => hiddenFileInputImage.current?.click()}
                disabled={loading}
            >
                <Image size={24} className="cursor-pointer text-accent" aria-hidden="true" />
            </button>
            </Tooltip>
        </>
    )
}