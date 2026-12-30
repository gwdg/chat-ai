// URL helpers for MCP servers. Split out of `mcp.ts` so the OAuth provider can use
// the same identity without importing the whole agent tool chain.

const LOCAL_HOST =
  /^(localhost|127(?:\.\d{1,3}){3}|\[?::1\]?|0\.0\.0\.0)(?::\d+)?(?:[/?#]|$)/i;
const HOST_LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;

/**
 * URL accepts host names that DNS does not, such as `julian_kunkel`; a bare word like that is
 * usually a user name or a label, not a server address. Reject those instead of contacting them.
 */
function isValidMcpHost(hostname: string): boolean {
  if (!hostname) return false;
  if (hostname.startsWith("[")) return true; // IPv6 literal, already validated by URL
  const labels = hostname.replace(/\.$/, "").split(".");
  return labels.every((label) => HOST_LABEL.test(label));
}

/** A server URL with a scheme; bare hosts like `localhost:9000` default to http on this machine. */
export function normalizeMcpUrl(value: unknown): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^chrome-extension:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      if (url.protocol !== "chrome-extension:") return "";
      if (!/^[a-p]{32}$/.test(url.hostname)) return "";
      if (url.pathname !== "/mcp" && url.pathname !== "/" && url.pathname !== "") return "";
      return `chrome-extension://${url.hostname}/mcp`;
    } catch {
      return "";
    }
  }
  if (/^firefox-extension:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      if (url.protocol !== "firefox-extension:") return "";
      if (url.hostname !== "browser-control") return "";
      if (url.pathname !== "/mcp" && url.pathname !== "/" && url.pathname !== "") return "";
      return "firefox-extension://browser-control/mcp";
    } catch {
      return "";
    }
  }
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw)
    ? raw
    : `${LOCAL_HOST.test(raw) ? "http" : "https"}://${raw}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return isValidMcpHost(url.hostname) ? url.toString() : "";
  } catch {
    return "";
  }
}

export type McpTransportSecurity =
  | "https"
  | "http-local"
  | "http-insecure"
  | "extension"
  | "none";

/** Whether a parsed host is the local machine, where plain http is not sent over a network. */
export function isLoopbackMcpHost(hostname: unknown): boolean {
  const host = String(hostname ?? "")
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, "");
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "::1" ||
    host === "0.0.0.0" ||
    /^127(?:\.\d{1,3}){3}$/.test(host)
  );
}

/**
 * Transport security of an MCP server URL. Plain http is only acceptable on
 * localhost (or another loopback address); every other host should use https.
 */
export function getMcpTransportSecurity(value: unknown): McpTransportSecurity {
  const normalized = normalizeMcpUrl(value);
  if (!normalized) return "none";
  if (
    normalized.startsWith("chrome-extension://") ||
    normalized.startsWith("firefox-extension://")
  ) {
    return "extension";
  }
  try {
    const url = new URL(normalized);
    if (url.protocol === "https:") return "https";
    return isLoopbackMcpHost(url.hostname) ? "http-local" : "http-insecure";
  } catch {
    return "none";
  }
}
