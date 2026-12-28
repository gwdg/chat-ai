import { Trans } from "react-i18next";
import { useModal } from "../../modals/ModalContext";
import { Share } from "lucide-react";
import { useToast } from "../../hooks/useToast";
import { encodeBase64UrlUtf8 } from "../../utils/base64url";
import { hasMcpServerValue, withoutHeaders } from "../../agent/mcp";

export default function ShareSettingsButton({ localState }) {
  const { openModal } = useModal();
  const { notifyError, notifySuccess } = useToast();
  // ==== SHARING FUNCTIONALITY ====

  // Generate and copy shareable settings URL
  const handleShareSettings = (shareArcana = false, shareMcpServers = false) => {
    // Validate system prompt exists
    if (!localState?.messages[0]?.content[0]?.text) {
      notifyError("System prompt is missing");
      return;
    }

    try {
      const rawTools = localState?.settings?.tools || {};
      const tools = {
        ...rawTools,
      };
      const mcpServers = localState?.settings?.mcp_servers;
      const hasMcpServers = hasMcpServerValue(mcpServers);
      const shouldShareMcpServers =
        !!shareMcpServers && hasMcpServers;

      // Prepare settings object for sharing
      const settings = {
        system_prompt: localState?.messages[0]?.content[0]?.text,
        // ["model-name"]: localState.settings["model-name"],
        // Model id
        model: {
          id: localState.settings.model?.id || localState.settings.model,
        },
        // Temperature
        temperature:
          localState?.settings?.temperature !== undefined &&
          localState?.settings?.temperature !== null
            ? Number(localState.settings.temperature)
            : null,
        // top_p
        top_p:
          localState?.settings?.top_p !== undefined &&
          localState?.settings?.top_p !== null
            ? Number(localState.settings.top_p)
            : null,
        // tools
        enable_tools: localState?.settings?.enable_tools,
        tools: tools,
        ...(shouldShareMcpServers && { mcp_servers: withoutHeaders(mcpServers) }),
        // Include arcana settings if enabled
        ...(shareArcana && {
            arcana: {
              id: localState?.settings?.arcana?.id,
            },
          }),
      };

      // Validate all settings are defined
      if (Object.values(settings).some((value) => value === undefined)) {
        throw new Error("Invalid settings detected");
      }

      // Convert settings to base64 URL
      const settingsString = JSON.stringify(settings);
      const encodedSettings = encodeBase64UrlUtf8(settingsString);

      const baseURL = window.location.origin;
      const url = `${baseURL}/chat?settings=${encodedSettings}`;

      // Copy URL to clipboard
      const isVeryLong = url.length > 1800;
      navigator.clipboard
        .writeText(url)
        .then(() => {
          notifySuccess(
            isVeryLong
              ? `URL copied, but it is very long (${url.length} characters) and may be truncated by a login redirect such as SAML. Consider sharing a persona link instead.`
              : "URL copied successfully",
          );
        })
        .catch((err) => {
          console.error("Failed to copy text: ", err);
          notifyError("Failed to copy URL to clipboard");
        });
    } catch (error) {
      console.error("Error generating settings URL:", error);
      notifyError("Failed to generate settings URL");
    }
  };

  return (
    <button
      className="btn btn-success md:w-fit select-none flex gap-2"
      type="reset"
      data-guide="share-settings"
      onClick={() =>
        openModal("shareSettings", {
          handleShareSettings,
          showArcanaOption: !!localState?.settings?.arcana?.id,
          showMcpServersOption:
            hasMcpServerValue(localState?.settings?.mcp_servers),
        })
      }
    >
      <div className="hidden desktop:block text-sm">
        <Trans i18nKey="common.share" />
      </div>
      <Share
        className="h-[20px] w-[20px] desktop:h-[16px] desktop:w-[16px] cursor-pointer text-white"
        alt="share_icon"
      />
    </button>
  );
}
