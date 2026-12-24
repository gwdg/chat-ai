import { useTranslation } from "react-i18next";
import { Lock, ShieldCheck, TriangleAlert } from "lucide-react";

import { getMcpTransportSecurity } from "../../agent/mcp";

/**
 * One icon for the server's connection/trust state:
 * - warning triangle: plain HTTP outside localhost (trust unavailable)
 * - shield: trusted, which requires HTTPS or localhost
 * - lock: HTTPS, not marked as trusted
 * - nothing: plain localhost HTTP
 */
export default function McpTransportIndicator({
  server,
  url = server?.url,
  size = 12,
  className = "",
}) {
  const { t } = useTranslation();
  const security = getMcpTransportSecurity(url);
  if (security === "none") return null;

  if (security === "http-insecure") {
    const label = t("mcp.transport_http_insecure");
    return (
      <span
        data-mcp-transport={security}
        className={`inline-flex shrink-0 items-center text-warning ${className}`}
        title={label}
        aria-label={label}
      >
        <TriangleAlert size={size} aria-hidden="true" />
      </span>
    );
  }

  const trustAllowed =
    security === "https" ||
    security === "http-local" ||
    security === "extension";
  const trusted = trustAllowed && server?.trusted === true;
  if (trusted) {
    const label = t("mcp.transport_trusted");
    return (
      <span
        data-mcp-transport={security}
        data-mcp-trusted="true"
        className={`inline-flex shrink-0 items-center text-success ${className}`}
        title={label}
        aria-label={label}
      >
        <ShieldCheck size={size} aria-hidden="true" />
      </span>
    );
  }

  if (security === "extension") {
    const label = t("mcp.transport_extension");
    return (
      <span
        data-mcp-transport={security}
        className={`inline-flex shrink-0 items-center text-success ${className}`}
        title={label}
        aria-label={label}
      >
        <Lock size={size} aria-hidden="true" />
      </span>
    );
  }

  if (security === "https") {
    const label = t("mcp.transport_https");
    return (
      <span
        data-mcp-transport={security}
        className={`inline-flex shrink-0 items-center text-success ${className}`}
        title={label}
        aria-label={label}
      >
        <Lock size={size} aria-hidden="true" />
      </span>
    );
  }

  return null;
}
