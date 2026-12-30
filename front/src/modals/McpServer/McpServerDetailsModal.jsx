// modals/McpServer/McpServerDetailsModal.jsx
// What a local MCP server reports about itself after the initialize handshake: version,
// protocol version, capabilities, instructions and tools. Opened by double-clicking the
// server in the sidebar or from its options menu.
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CircleAlert, ExternalLink, Loader2, RefreshCw } from "lucide-react";

import BaseModal from "../BaseModal";
import McpServerIcon from "../../components/Others/McpServerIcon";
import McpTransportIndicator from "../../components/Others/McpTransportIndicator";
import { describeMcpServer, getMcpTransportSecurity } from "../../agent/mcp";
import { isMcpOAuthConnected, runMcpOAuth } from "../../agent/mcpOAuth";
import { useToast } from "../../hooks/useToast";

function Row({ label, children }) {
  return (
    <div className="flex gap-2 text-xs">
      <span className="w-32 shrink-0 text-base-content/70">{label}</span>
      <span className="min-w-0 flex-1 break-words">{children}</span>
    </div>
  );
}

export default function McpServerDetailsModal({ isOpen, onClose, server }) {
  const { t } = useTranslation();
  const { notifySuccess, notifyError } = useToast();
  const [details, setDetails] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isOpen || !server) return;
    let cancelled = false;
    setDetails(null);
    setError(null);
    setLoading(true);
    describeMcpServer({
      url: server.url,
      headers: server.headers,
      authMode: server.authMode,
      enabled: true,
    })
      .then((info) => {
        if (!cancelled) setDetails(info);
      })
      .catch((reason) => {
        if (!cancelled) {
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, server, attempt]);

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="mcp.details_title"
      maxWidth="max-w-xl"
      fullScreenOnCompact
      contentClassName="min-h-0 flex-1 p-5 pt-0 flex flex-col gap-2"
    >
      <div className="max-h-[min(78dvh,720px)] overflow-y-auto">
        <div className="rounded-xl border border-base-300 bg-base-200/40 p-3">
          <Row label={t("mcp.details_name")}>
            <span className="inline-flex items-center gap-2">
              <McpServerIcon
                server={server}
                size={12}
                tileClassName="h-6 w-6"
              />
              <span className="min-w-0 break-words">
                {server?.name || server?.url || "—"}
              </span>
            </span>
          </Row>
          <Row label={t("mcp.details_address")}>
            <span className="inline-flex items-center gap-1.5">
              <span className="min-w-0 break-all">
                {server?.url || "—"}
              </span>
              <McpTransportIndicator server={server} size={12} />
            </span>
            {getMcpTransportSecurity(server?.url) === "http-insecure" && (
              <span className="mt-1 block text-[11px] text-warning">
                {t("mcp.transport_http_insecure_hint")}
              </span>
            )}
          </Row>
        </div>

        {loading ? (
          <div className="mt-3 flex items-center gap-2 text-xs text-base-content/70">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t("mcp.details_loading")}
          </div>
        ) : error ? (
          <div className="mt-3 rounded-xl border border-error/40 bg-error/10 p-3">
            <p className="flex items-start gap-2 text-xs font-medium text-error">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              {t("mcp.details_failed")}
            </p>
            <p className="mt-1 break-words text-xs text-base-content/70">
              {error}
            </p>
            {server?.authMode === "oauth" && !isMcpOAuthConnected(server.url) && (
              <button
                type="button"
                onClick={() => {
                  void runMcpOAuth(server, {
                    notifySuccess,
                    notifyError,
                  })
                    .then(() => setAttempt((value) => value + 1))
                    .catch(() => {});
                }}
                className="btn btn-accent btn-xs mt-2"
              >
                {t("mcp.oauth_sign_in")}
              </button>
            )}
            <button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
              className="btn btn-xs mt-2"
            >
              <RefreshCw className="h-3 w-3" />
              {t("mcp.details_retry")}
            </button>
          </div>
        ) : details ? (
          <div className="mt-3 space-y-3">
            <div className="space-y-1.5">
              <Row label={t("mcp.details_server_name")}>
                {details.name}
                {details.title && details.title !== details.name && (
                  <span className="text-base-content/70">
                    {" "}
                    ({details.title})
                  </span>
                )}
              </Row>
              <Row label={t("mcp.details_version")}>
                {details.version || t("mcp.details_none")}
              </Row>
              <Row label={t("mcp.details_protocol")}>
                {details.protocolVersion || t("mcp.details_none")}
              </Row>
              <Row label={t("mcp.details_website")}>
                {details.websiteUrl ? (
                  <a
                    href={details.websiteUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="link link-primary inline-flex items-center gap-1 break-all"
                  >
                    {details.websiteUrl}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  t("mcp.details_none")
                )}
              </Row>
              {details.description && (
                <Row label={t("mcp.details_description")}>
                  {details.description}
                </Row>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-base-content/70">
                {t("mcp.details_capabilities")}
              </p>
              {details.capabilities.length ? (
                <div className="mt-1 flex flex-wrap gap-1">
                  {details.capabilities.map((capability) => (
                    <span
                      key={capability.name}
                      className="badge badge-outline badge-sm"
                      title={capability.detail}
                    >
                      {capability.name}
                      {capability.detail ? ` · ${capability.detail}` : ""}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-base-content/70">
                  {t("mcp.details_none")}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-base-content/70">
                {t("mcp.details_tools", { count: details.tools.length })}
              </p>
              {details.tools.length ? (
                <ul className="mt-1 max-h-80 space-y-1 overflow-y-auto pr-1">
                  {details.tools.map((tool) => (
                    <li
                      key={tool.name}
                      className="rounded-lg border border-base-300 bg-base-200/30 px-2 py-1.5"
                    >
                      <p className="text-xs font-medium">{tool.name}</p>
                      {(tool.title || tool.description) && (
                        <p className="text-[11px] leading-snug text-base-content/60">
                          {tool.title && tool.title !== tool.name
                            ? `${tool.title} — `
                            : ""}
                          {tool.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-base-content/70">
                  {t("mcp.details_no_tools")}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-base-content/70">
                {t("mcp.details_resources", {
                  count: details.resources?.length ?? 0,
                })}
              </p>
              {details.resources?.length ? (
                <ul className="mt-1 space-y-1">
                  {details.resources.map((resource) => (
                    <li
                      key={resource.uri}
                      className="rounded-lg border border-base-300 bg-base-200/30 px-2 py-1.5"
                    >
                      <p className="text-xs font-medium">
                        {resource.name || resource.uri}
                      </p>
                      <p className="break-all text-[11px] text-base-content/60">
                        {resource.uri}
                        {resource.mimeType ? ` · ${resource.mimeType}` : ""}
                      </p>
                      {resource.description && (
                        <p className="text-[11px] leading-snug text-base-content/60">
                          {resource.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-base-content/70">
                  {t("mcp.details_no_resources")}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-base-content/70">
                {t("mcp.details_prompts", {
                  count: details.prompts?.length ?? 0,
                })}
              </p>
              {details.prompts?.length ? (
                <ul className="mt-1 space-y-1">
                  {details.prompts.map((prompt) => (
                    <li
                      key={prompt.name}
                      className="rounded-lg border border-base-300 bg-base-200/30 px-2 py-1.5"
                    >
                      <p className="text-xs font-medium">{prompt.name}</p>
                      {(prompt.title || prompt.description) && (
                        <p className="text-[11px] leading-snug text-base-content/60">
                          {prompt.title && prompt.title !== prompt.name
                            ? `${prompt.title} — `
                            : ""}
                          {prompt.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-base-content/70">
                  {t("mcp.details_no_prompts")}
                </p>
              )}
            </div>

            {details.instructions && (
              <div>
                <p className="text-xs font-medium text-base-content/70">
                  {t("mcp.details_instructions")}
                </p>
                <p className="mt-1 whitespace-pre-wrap rounded-lg border border-base-300 bg-base-200/30 px-2 py-1.5 text-[11px] leading-snug text-base-content/70">
                  {details.instructions}
                </p>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </BaseModal>
  );
}
