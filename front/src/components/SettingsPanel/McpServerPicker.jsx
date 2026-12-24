import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { TriangleAlert } from "lucide-react";

import Tooltip from "../Others/Tooltip";
import McpServerIcon from "../Others/McpServerIcon";
import McpTransportIndicator from "../Others/McpTransportIndicator";

import { selectGlobalMcpServers } from "../../Redux/reducers/userSettingsReducer";
import { isBrowserExtensionMcpUrl } from "../../agent/chromeExtensionMcp";

export default function McpServerPicker({ localState, setLocalState, disabled = false }) {
  const { t } = useTranslation();
  // The browser extension is built in and switched on in Chat preferences;
  // it is not part of the per-chat MCP server selection.
  const servers = (useSelector(selectGlobalMcpServers) ?? []).filter(
    (server) => !isBrowserExtensionMcpUrl(server.url),
  );
  const selectedIds = new Set(
    Array.isArray(localState?.settings?.mcp_local_server_ids)
      ? localState.settings.mcp_local_server_ids
      : [],
  );

  const toggle = (server) => {
    if (disabled) return;
    setLocalState((prev) => {
      const current = new Set(
        Array.isArray(prev.settings?.mcp_local_server_ids)
          ? prev.settings.mcp_local_server_ids
          : [],
      );
      if (current.has(server.id)) current.delete(server.id);
      else current.add(server.id);
      return {
        ...prev,
        settings: {
          ...prev.settings,
          mcp_local_server_ids: [...current],
          tools: {
            ...prev.settings?.tools,
            ...(current.size ? { mcp: true } : {}),
          },
        },
        flush: true,
      };
    });
  };

  return (
    <div className="w-full space-y-2" data-guide="mcp-server-picker">
      <p className="flex items-center gap-1.5 text-sm text-base-content">
        <Tooltip text={t("mcp.tooltip")}>
          <span>{t("mcp.configured")}</span>
        </Tooltip>
        {servers.length > 0 && (
          <TriangleAlert
            className="h-3.5 w-3.5 shrink-0 text-warning"
            aria-hidden="true"
          />
        )}
      </p>
      {servers.length === 0 ? (
        <p className="text-xs text-base-content/60">
          {t("mcp.none_configured")}
        </p>
      ) : (
        <div className="flex flex-col gap-1">
          {servers.map((server) => {
            const serverDisabled = server.disabled === true;
            const unavailable = disabled || serverDisabled;
            return (
              <label
                key={server.id}
                className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                  unavailable
                    ? "cursor-not-allowed opacity-50"
                    : "cursor-pointer hover:bg-base-200"
                }`}
              >
                <input
                  type="checkbox"
                  checked={!serverDisabled && selectedIds.has(server.id)}
                  disabled={unavailable}
                  onChange={() => toggle(server)}
                  className="checkbox checkbox-sm"
                />
                <McpServerIcon
                  server={server}
                  size={12}
                  tileClassName="h-6 w-6"
                />
                <span className="min-w-0 flex-1 truncate">
                  {server.name || server.url}
                </span>
                <McpTransportIndicator server={server} size={11} />
                {serverDisabled && (
                  <span className="shrink-0 text-[10px] text-base-content/50">
                    {t("mcp.server_disabled")}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
