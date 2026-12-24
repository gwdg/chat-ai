// MCP servers the user adds by URL (Streamable HTTP). Each turn connects to the enabled ones,
// lists their tools and offers them to the agent; a call goes to the server as tools/call.
// The SDK is loaded only when a server is enabled.
import type { AgentTool, AgentToolResult } from "@earendil-works/pi-agent-core";
import i18n from "../i18n";
import { isBrandExternalAllowed } from "../config/brandPolicy";
import { isFeatureEnabled } from "../config/deployment";
import { requestMcpConfirmation } from "./mcpConfirmation";
import { getMcpTransportSecurity, normalizeMcpUrl } from "./mcpUrl";
import {
  effectiveBrowserExtensionUrl,
  isBrowserExtensionMcpUrl,
} from "./chromeExtensionMcp";
import {
  McpOAuthLoginRequired,
  createMcpOAuthProvider,
  hasMcpOAuth,
} from "./mcpOAuth";

export { getMcpTransportSecurity, normalizeMcpUrl } from "./mcpUrl";

export type McpToolPermission = "ask" | "allow" | "never";

export interface McpServer {
  url: string;
  enabled: boolean;
  /** ID of the global definition when selected from user settings. */
  globalId?: string;
  /** The server name from the last test or connection. Shown read-only in the settings. */
  name?: string;
  /** Extra request headers, e.g. Authorization. Not shared or exported. */
  headers?: Record<string, string>;
  /** "oauth" uses the MCP OAuth flow; otherwise a static header or no auth. */
  authMode?: "oauth";
  /** Trusted servers run their tools without confirmation unless a tool says "ask". */
  trusted?: boolean;
  /** Per-tool overrides keyed by the server's own tool name. */
  toolPolicies?: Record<string, McpToolPermission>;
  /** Browser extension: per-action permissions for existing / self-created pages. */
  existingToolPolicies?: Record<string, McpToolPermission>;
  selfCreatedToolPolicies?: Record<string, McpToolPermission>;
  blockedSites?: string[];
  alwaysAskSites?: string[];
}

export interface GlobalMcpServer {
  id: string;
  name?: string;
  url: string;
  headers?: Record<string, string>;
  authMode?: "oauth";
  trusted?: boolean;
  toolPolicies?: Record<string, McpToolPermission>;
  /** Browser extension: per-action permissions for existing / self-created pages. */
  existingToolPolicies?: Record<string, McpToolPermission>;
  selfCreatedToolPolicies?: Record<string, McpToolPermission>;
  blockedSites?: string[];
  alwaysAskSites?: string[];
  /** Disabled servers stay configured but are hidden from chat turns. */
  disabled?: boolean;
}

/** How the advanced setting lets chat turns call tools of user-added MCP servers. */
export type McpToolPolicy = "ask" | "always" | "never";

export function normalizeMcpAuthorization(value: unknown): string {
  const trimmed = String(value ?? "").trim();
  if (!trimmed || /^bearer$/i.test(trimmed)) return "";
  if (/^bearer\s+/i.test(trimmed)) {
    const token = trimmed.replace(/^bearer\s+/i, "").trim();
    return token ? `Bearer ${token}` : "";
  }
  // Another scheme the user typed explicitly (Basic, Token, ...) stays as-is.
  if (/^[a-z][a-z0-9_-]*\s+/i.test(trimmed)) return trimmed;
  return `Bearer ${trimmed}`;
}

export function normalizeMcpHeaders(
  value: unknown,
): Record<string, string> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const headers: Record<string, string> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (typeof raw !== "string") continue;
    const name = key.trim();
    if (!name) continue;
    if (/^authorization$/i.test(name)) {
      const authorization = normalizeMcpAuthorization(raw);
      if (authorization) headers.Authorization = authorization;
    } else {
      headers[name] = raw;
    }
  }
  return Object.keys(headers).length ? headers : undefined;
}

export function normalizeMcpToolPolicies(
  value: unknown,
): Record<string, McpToolPermission> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(
      ([name, policy]) =>
        name.trim() &&
        (policy === "ask" || policy === "allow" || policy === "never"),
    )
    .map(([name, policy]) => [name, policy as McpToolPermission]);
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export function normalizeSiteRules(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const host = String(item ?? "")
      .trim()
      .toLowerCase()
      .replace(/^[a-z]+:\/\//, "")
      .split(/[/?#]/)[0]
      .replace(/^\*\./, "");
    if (!host || !/^[a-z0-9.-]+$/.test(host) || seen.has(host)) continue;
    seen.add(host);
    out.push(host);
  }
  return out;
}

/** Trust and auto-allow are only available over HTTPS or on localhost. */
export function canTrustMcpServer(
  serverOrUrl: Pick<McpServer, "url"> | string | undefined,
): boolean {
  const url =
    typeof serverOrUrl === "string" ? serverOrUrl : serverOrUrl?.url;
  const security = getMcpTransportSecurity(url);
  return (
    security === "https" ||
    security === "http-local" ||
    security === "extension"
  );
}

/**
 * The effective permission for one tool: per-tool override, then server trust,
 * then the global chat policy. "never" means the tool is not offered at all.
 * Plain HTTP outside localhost cannot be trusted or auto-allowed per tool.
 */
export function mcpToolPermission(
  server:
    | Pick<McpServer, "url" | "trusted" | "toolPolicies">
    | undefined,
  toolName: string,
  globalPolicy: McpToolPolicy = "ask",
): McpToolPermission {
  if (globalPolicy === "never") return "never";
  const override = normalizeMcpToolPolicies(server?.toolPolicies)?.[toolName];
  if (override === "never") return "never";
  // Plain HTTP outside localhost is never auto-allowed, not even by the
  // global "always" policy or a stored trust/per-tool allow.
  if (!canTrustMcpServer(server)) return "ask";
  if (override) return override;
  if (server?.trusted === true) return "allow";
  return globalPolicy === "always" ? "allow" : "ask";
}

/**
 * Whether a tool call waits for the user's confirmation. A per-tool override
 * wins over the server's trust flag, which wins over the global chat policy
 * ("never" skips the servers entirely before this is asked).
 */
export function mcpToolNeedsConfirmation(
  server: Pick<McpServer, "url" | "trusted" | "toolPolicies"> | undefined,
  toolName: string,
  globalPolicy: McpToolPolicy = "ask",
): boolean {
  return mcpToolPermission(server, toolName, globalPolicy) === "ask";
}

const selectedIds = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .map((item) =>
          typeof item === "string"
            ? item
            : item && typeof item === "object" && typeof (item as any).id === "string"
              ? (item as any).id
              : "",
        )
        .filter(Boolean)
    : [];

/**
 * The browser-extension server(s) enabled in the global settings. This is a
 * built-in integration: it is stored in `mcp_servers` internally, but works
 * regardless of the MCP feature flag, the brand's `external.mcp` restriction,
 * the per-chat MCP switch or the MCP tool policy. The extension still asks for
 * every tab access itself.
 */
export function enabledBrowserExtensionServers(
  globals: GlobalMcpServer[] = [],
): McpServer[] {
  const seen = new Set<string>();
  const servers: McpServer[] = [];
  for (const server of globals ?? []) {
    if (!server || server.disabled === true) continue;
    const rawUrl = normalizeMcpUrl(server.url);
    if (!rawUrl || !isBrowserExtensionMcpUrl(rawUrl)) continue;
    const url = effectiveBrowserExtensionUrl(rawUrl);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const existingToolPolicies = normalizeMcpToolPolicies(
      server.existingToolPolicies,
    );
    const selfCreatedToolPolicies = normalizeMcpToolPolicies(
      server.selfCreatedToolPolicies,
    );
    // The extension enforces its own per-category Ask/Allow/Never. Chat AI
    // only hides an action when both page categories are "never"; everything
    // else passes through with policy "always".
    const hidden: Record<string, McpToolPermission> = {};
    const toolNames = new Set([
      ...Object.keys(existingToolPolicies ?? {}),
      ...Object.keys(selfCreatedToolPolicies ?? {}),
    ]);
    for (const tool of toolNames) {
      // browser_status only reports extension status and is always allowed.
      if (tool === "browser_status") continue;
      const existing = existingToolPolicies?.[tool] ?? "ask";
      const selfCreated = selfCreatedToolPolicies?.[tool] ?? "allow";
      if (existing === "never" && selfCreated === "never") hidden[tool] = "never";
    }
    servers.push({
      url,
      name: server.name,
      enabled: true,
      globalId: server.id,
      ...(Object.keys(hidden).length ? { toolPolicies: hidden } : {}),
      ...(existingToolPolicies ? { existingToolPolicies } : {}),
      ...(selfCreatedToolPolicies ? { selfCreatedToolPolicies } : {}),
      ...(normalizeSiteRules(server.blockedSites).length
        ? { blockedSites: normalizeSiteRules(server.blockedSites) }
        : {}),
      ...(normalizeSiteRules(server.alwaysAskSites).length
        ? { alwaysAskSites: normalizeSiteRules(server.alwaysAskSites) }
        : {}),
    });
  }
  return servers;
}

/** Per-chat settings with legacy server entries plus the globally configured selections. */
export function resolveMcpServers(settings: any, globals: GlobalMcpServer[] = []) {
  // A deployment that switched the MCP feature off, or a brand that forbids
  // user-configured MCP servers (config/brandPolicy.js), has none at all.
  // Returning none here covers the agent turn, the idle prefetch and the plain
  // chat request, because every caller resolves the list through this function.
  if (!isFeatureEnabled("mcp_servers") || !isBrandExternalAllowed("mcp")) {
    return [];
  }
  const legacy = mcpServers(settings);
  const configuredIds = selectedIds(settings?.mcp_local_server_ids);
  // Turning MCP support on without ever choosing a server means "all configured servers"; an
  // explicit selection (including an empty one) or legacy per-chat entries wins over that.
  // The key is absent until the picker is used, so `[]` means the user cleared the selection.
  const hasSelection = Array.isArray(settings?.mcp_local_server_ids);
  const localIds = new Set(
    !hasSelection && legacy.length === 0 && settings?.tools?.mcp === true
      ? (globals ?? []).map((server) => server.id).filter(Boolean)
      : configuredIds,
  );
  // Once a chat selects globally configured servers, those definitions win over legacy per-chat
  // entries; this keeps the connection on the address stored in the global settings.
  const legacyLocal = localIds.size ? [] : legacy;
  const byId = new Map((globals ?? []).map((server) => [server.id, server]));
  const selected = [...localIds]
    .map((id) => byId.get(id))
    .filter(
      (server): server is GlobalMcpServer =>
        !!server?.url && server.disabled !== true,
    )
    .map((server) => ({
      url: server.url,
      name: server.name,
      headers: server.headers,
      authMode: server.authMode,
      trusted: server.trusted === true,
      ...(normalizeMcpToolPolicies(server.toolPolicies)
        ? { toolPolicies: normalizeMcpToolPolicies(server.toolPolicies) }
        : {}),
      enabled: true,
      globalId: server.id,
    }));
  const merged: any[] = [...legacyLocal, ...selected];
  const seen = new Set<string>();
  return merged.filter((server) => {
    const key = normalizeMcpUrl(server?.url ?? "");
    // The browser extension is handled as its own built-in integration
    // (enabledBrowserExtensionServers) so it does not depend on MCP settings.
    if (!key || seen.has(key) || isBrowserExtensionMcpUrl(key)) return false;
    seen.add(key);
    return true;
  });
}

export const hasSelectedLocalMcpServers = (settings: any) =>
  selectedIds(settings?.mcp_local_server_ids).length > 0;

/**
 * The servers in `settings.mcp_servers`. Older conversations held a gateway server id (a
 * string, or an entry without a URL); those are not addresses and are ignored.
 */
export function mcpServers(settings: any): McpServer[] {
  const value = settings?.mcp_servers;
  if (!Array.isArray(value)) return [];
  return value.filter((server) => server && typeof server === "object" && typeof server.url === "string");
}

/** The servers the agent uses this turn. */
export const activeMcpServers = (settings: any) =>
  isFeatureEnabled("mcp_servers") && settings?.tools?.mcp === true
    ? mcpServers(settings)
        .filter((server) => server.enabled)
        .map((server) => ({ ...server, url: normalizeMcpUrl(server.url) }))
        .filter(
          (server) => server.url && !isBrowserExtensionMcpUrl(server.url),
        )
    : [];

/** Whether `settings.mcp_servers` holds a server with a URL. */
export const hasLocalMcpServerValue = (value: unknown) =>
  Array.isArray(value) &&
  value.some(
    (server) =>
      server &&
      typeof server === "object" &&
      typeof (server as { url?: unknown }).url === "string" &&
      (server as { url: string }).url.trim().length > 0,
  );

/** Whether `settings.mcp_servers` holds any server. */
export const hasMcpServerValue = (value: unknown) => hasLocalMcpServerValue(value);

/** The servers without their headers, for sharing and exporting. */
export const withoutHeaders = (servers: unknown) =>
  Array.isArray(servers) ? servers.map(({ headers, ...rest }) => rest) : servers;

export type McpStatusValue = "ready" | "error";

/** Last status per normalized server URL, from a test or a real connection in this tab. */
const serverStatuses = new Map<string, McpStatusValue>();

/** The last known status of a server, so a light can start green instead of untested. */
export function getMcpServerStatus(url: string): McpStatusValue | undefined {
  return serverStatuses.get(normalizeMcpUrl(url));
}

/**
 * Records a server status and announces it, so the sidebar light follows every test (settings,
 * dialog, sidebar, Meta chat) and every connection the agent opens.
 */
export function reportMcpServerStatus(url: string, status: McpStatusValue) {
  const key = normalizeMcpUrl(url);
  if (!key) return;
  const previous = serverStatuses.get(key);
  serverStatuses.set(key, status);
  if (previous === status || typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("chatai:mcp-status", { detail: { url: key, status } }),
  );
}

export class McpUnavailableError extends Error {
  constructor(readonly url: string, cause: unknown) {
    super(`MCP server ${url} is not reachable: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
}

const MAX_NAME = 64;
const toName = (value: string) => value.replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "mcp";

export const MAX_MCP_RESULT_CHARS = 50_000;

export function truncateMcpText(
  text: string,
  maxChars: number = MAX_MCP_RESULT_CHARS,
): string {
  const value = String(text ?? "");
  if (value.length <= maxChars) return value;
  const omitted = value.length - maxChars;
  return `${value.slice(0, maxChars)}\n\n[... truncated ${omitted} characters; the full MCP tool result is ${value.length} characters ...]`;
}

function structuredContentText(result: any): string {
  const structured = result?.structuredContent;
  if (structured === undefined) return "";
  return typeof structured === "string" ? structured : JSON.stringify(structured);
}

function structuredContentAlreadyInText(content: any, structuredText: string): boolean {
  return (
    Array.isArray(content) &&
    content.some(
      (part) =>
        part?.type === "text" &&
        typeof part.text === "string" &&
        part.text.includes(structuredText),
    )
  );
}

/** Adds the structured payload as a text block when the server only summarised it in content. */
function withStructuredContentFallback(result: any) {
  const structuredText = structuredContentText(result);
  if (!structuredText) return result;
  const content = Array.isArray(result?.content) ? result.content : [];
  if (structuredContentAlreadyInText(content, structuredText)) return result;
  return {
    ...result,
    content: [...content, { type: "text", text: structuredText }],
  };
}

export interface McpAttachment {
  name: string;
  mimeType: string;
  /** Base64 payload, with or without a data URL prefix. */
  data: string;
  uri?: string;
}

export type McpAttachFile = (attachment: McpAttachment) => void | Promise<void>;

const MIME_EXTENSIONS: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "text/plain": "txt",
  "text/markdown": "md",
  "text/csv": "csv",
  "application/json": "json",
  "text/html": "html",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "application/zip": "zip",
};

function mcpResourceName(
  uri: unknown,
  mimeType: string,
  fallback: string,
): string {
  let name = fallback;
  if (typeof uri === "string" && uri) {
    try {
      const last = new URL(uri).pathname.split("/").filter(Boolean).pop();
      if (last) name = decodeURIComponent(last);
    } catch {
      const last = uri.split(/[/?#]/).filter(Boolean).pop();
      if (last) {
        try {
          name = decodeURIComponent(last);
        } catch {
          name = last;
        }
      }
    }
  }
  name = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_").trim() || fallback;
  if (!/\.[^./]+$/.test(name)) {
    const extension =
      MIME_EXTENSIONS[String(mimeType).split(";")[0].trim().toLowerCase()] ||
      "bin";
    name = `${name}.${extension}`;
  }
  return name;
}

/** Attaches a binary resource blob to the chat message and returns the name used. */
async function attachMcpBlob(
  resource: any,
  attachFile: McpAttachFile | undefined,
  fallbackName: string,
): Promise<{ name: string; mimeType: string } | null> {
  if (typeof resource?.blob !== "string" || !resource.blob || !attachFile) {
    return null;
  }
  const mimeType = String(resource.mimeType || "application/octet-stream");
  const name = mcpResourceName(resource.uri, mimeType, fallbackName);
  try {
    await attachFile({
      name,
      mimeType,
      data: resource.blob,
      uri: typeof resource.uri === "string" ? resource.uri : undefined,
    });
    return { name, mimeType };
  } catch (error) {
    console.warn("Could not attach an MCP resource:", error);
    return null;
  }
}

const attachedResourceText = (name: string, mimeType: string) =>
  `[Attached ${name} (${mimeType}) to the message; the user can preview or download it.]`;

const blobResourceText = (resource: any) =>
  `[blob ${resource?.mimeType ?? "binary"}${resource?.uri ? ` ${resource.uri}` : ""}]`;

async function toResult(
  result: any,
  attachFile?: McpAttachFile,
): Promise<AgentToolResult<any>> {
  const content: AgentToolResult<any>["content"] = [];
  const blocks = result?.content ?? [];
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (block.type === "text") content.push({ type: "text", text: truncateMcpText(block.text) });
    else if (block.type === "image") content.push({ type: "image", data: block.data, mimeType: block.mimeType });
    else if (block.type === "resource") {
      const resource = block.resource;
      if (resource?.text !== undefined) {
        content.push({ type: "text", text: truncateMcpText(resource.text) });
      } else {
        const attached = await attachMcpBlob(
          resource,
          attachFile,
          `resource-${index + 1}`,
        );
        content.push({
          type: "text",
          text: attached
            ? attachedResourceText(attached.name, attached.mimeType)
            : truncateMcpText(blobResourceText(resource ?? { uri: block.resource?.uri })),
        });
      }
    } else if (block.type === "resource_link") content.push({ type: "text", text: `[Resource ${block.uri}]` });
    else content.push({ type: "text", text: `[Unsupported ${block.type} content]` });
  }
  if (!result?.content && result?.toolResult !== undefined) content.push({ type: "text", text: truncateMcpText(JSON.stringify(result.toolResult)) });
  // A server may put the full data in structuredContent and only a summary in
  // content. Many clients/models forward only the text blocks, so include the
  // structured payload as text unless the server already sent it there.
  const structuredText = structuredContentText(result);
  if (
    structuredText &&
    !content.some(
      (part) =>
        part.type === "text" &&
        typeof part.text === "string" &&
        part.text.includes(structuredText),
    )
  ) {
    content.push({ type: "text", text: truncateMcpText(structuredText) });
  }
  if (!content.length) content.push({ type: "text", text: "(no output)" });
  // pi reports a thrown error to the model as a failed tool result
  if (result?.isError) throw new Error(content.map((part) => (part.type === "text" ? part.text : "")).join("\n"));
  return { content, details: undefined };
}

type Connection = {
  client: any;
  tools: any[];
  resources: any[];
  resourceTemplates: any[];
  prompts: any[];
  prefix: string;
  name: string;
};

async function listPaged(client: any, method: string, key: string) {
  if (typeof client?.[method] !== "function") return [];
  const rows: any[] = [];
  try {
    let cursor: string | undefined;
    do {
      const page = await client[method](cursor ? { cursor } : undefined);
      rows.push(...(Array.isArray(page?.[key]) ? page[key] : []));
      cursor = page?.nextCursor;
    } while (cursor);
  } catch {
    // Optional capability: a listing failure must not make the server unusable.
  }
  return rows;
}

// Open connections by server (URL + headers). They are opened ahead of the first message
// (prefetchMcpServers) and kept across turns; one that fails is dropped and opened again
// on the next use, so only then does a turn wait for the connection.
const connections = new Map<string, Promise<Connection>>();
// The normalized URL is the identity: the settings keep what the user typed, so the same
// server could otherwise be opened twice and one entry would never be dropped.
const sortedPolicies = (value?: Record<string, McpToolPermission>) =>
  Object.fromEntries(
    Object.entries(normalizeMcpToolPolicies(value) ?? {}).sort(([a], [b]) =>
      a.localeCompare(b),
    ),
  );
const keyOf = (server: McpServer) => {
  const rawUrl = normalizeMcpUrl(server.url);
  const url = isBrowserExtensionMcpUrl(rawUrl)
    ? effectiveBrowserExtensionUrl(rawUrl) || rawUrl
    : rawUrl;
  return JSON.stringify([
    url,
    normalizeMcpHeaders(server.headers) ?? {},
    // Browser extension only: the per-category policies travel with the
    // transport, so changing them must not reuse an old connection.
    sortedPolicies(server.existingToolPolicies),
    sortedPolicies(server.selfCreatedToolPolicies),
    normalizeSiteRules(server.blockedSites),
    normalizeSiteRules(server.alwaysAskSites),
  ]);
};

function drop(key: string, connection?: Promise<Connection>) {
  const current = connections.get(key);
  if (!current || (connection && current !== connection)) return;
  connections.delete(key);
  current.then(({ client }) => client.close()).catch(() => {});
}

// Signing in or out changes the Authorization header, so a connection opened
// with the previous token must not be reused. mcpOAuth.ts announces the URL;
// this module owns the connection map and drops the matching entry.
if (typeof window !== "undefined") {
  window.addEventListener("chatai:mcp-oauth-reconnect", (event: Event) => {
    const url = normalizeMcpUrl((event as CustomEvent).detail?.url);
    if (!url) return;
    for (const key of [...connections.keys()]) {
      try {
        if (JSON.parse(key)[0] === url) drop(key);
      } catch {
        // A malformed key is not ours to drop.
      }
    }
  });
}

/**
 * The browser reports a refused connection, a rejected CORS preflight and a mixed-content
 * block all as a bare `TypeError: Failed to fetch` (Firefox: `NetworkError`; Safari: `Load
 * failed`), and an SDK may re-wrap it. Naming the address and the three causes is the only
 * way the user (or a model reading a tool result) can tell them apart.
 */
const FETCH_FAILURE = /Failed to fetch|NetworkError|Load failed|Network request failed/i;

function asReachableError(url: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (!(error instanceof TypeError) && !FETCH_FAILURE.test(message)) return error;
  return new Error(
    `Could not reach the MCP server at ${url}: the browser must be able to call it. ` +
      "Check that it is running, that it answers this page's origin with CORS headers, " +
      "and that an https page is not calling a plain http host other than localhost.",
  );
}

async function open(server: McpServer): Promise<Connection> {
  // Normalize before parsing: `new URL("localhost:9000/mcp")` reads `localhost:` as the
  // scheme and every request then fails with `Failed to fetch`, while the settings test —
  // which does normalize — reports the same server as working.
  const rawUrl = normalizeMcpUrl(server.url);
  if (!rawUrl) throw new Error(i18n.t("settings.mcp_test_invalid_url"));
  const url = isBrowserExtensionMcpUrl(rawUrl)
    ? effectiveBrowserExtensionUrl(rawUrl)
    : rawUrl;
  if (!url) throw new Error(i18n.t("settings.mcp_extension_unreachable"));
  // A server marked as OAuth needs an explicit sign-in before it can be used. Checking
  // here avoids discovery and dynamic registration on every background prefetch.
  if (server.authMode === "oauth" && !hasMcpOAuth(url)) {
    throw new McpOAuthLoginRequired(url);
  }
  const useOAuth =
    server.authMode === "oauth" || (!server.headers && hasMcpOAuth(url));
  const [{ Client }, extensionTransport] = await Promise.all([
    import("@modelcontextprotocol/sdk/client/index.js"),
    url.startsWith("chrome-extension://") ||
    url.startsWith("firefox-extension://")
      ? import("./chromeExtensionMcp.js").then((module) => ({
          StreamableHTTPClientTransport: null,
          createChromeExtensionMcpTransport:
            module.createChromeExtensionMcpTransport,
        }))
      : import("@modelcontextprotocol/sdk/client/streamableHttp.js").then(
          (module) => ({
            StreamableHTTPClientTransport:
              module.StreamableHTTPClientTransport,
            createChromeExtensionMcpTransport: null,
          }),
        ),
  ]);
  const client = new Client({ name: "chat-ai", version: "1.0.0" });
  const requestHeaders = normalizeMcpHeaders(server.headers);
  const transport = extensionTransport.createChromeExtensionMcpTransport
    ? extensionTransport.createChromeExtensionMcpTransport(url, {
        toolPolicies: {
          existing: server.existingToolPolicies ?? {},
          selfCreated: server.selfCreatedToolPolicies ?? {},
        },
        siteRules: {
          blocked: normalizeSiteRules(server.blockedSites),
          alwaysAsk: normalizeSiteRules(server.alwaysAskSites),
        },
      })
    : new extensionTransport.StreamableHTTPClientTransport(new URL(url), {
        requestInit:
          !useOAuth && requestHeaders ? { headers: requestHeaders } : undefined,
        authProvider: useOAuth ? createMcpOAuthProvider(url) : undefined,
      });
  try {
    await client.connect(transport);
    const tools = [];
    let cursor: string | undefined;
    do {
      const page = await client.listTools(cursor ? { cursor } : undefined);
      tools.push(...page.tools);
      cursor = page.nextCursor;
    } while (cursor);
    const resources = await listPaged(client, "listResources", "resources");
    const resourceTemplates = await listPaged(
      client,
      "listResourceTemplates",
      "resourceTemplates",
    );
    const prompts = await listPaged(client, "listPrompts", "prompts");
    const name = client.getServerVersion()?.name || new URL(url).host;
    reportMcpServerStatus(url, "ready");
    return {
      client,
      tools,
      resources,
      resourceTemplates,
      prompts,
      prefix: toName(name),
      name,
    };
  } catch (error) {
    reportMcpServerStatus(url, "error");
    client.close().catch(() => {});
    if ((error as { code?: string })?.code === "CHROME_EXTENSION_UNAVAILABLE") {
      throw new Error(i18n.t("settings.mcp_extension_unreachable"));
    }
    throw asReachableError(url, error);
  }
}

export interface McpTestResult {
  name: string;
  toolCount: number;
}

/** Connects to a server, lists its tools, and closes again. Used by the settings test button. */
export async function testMcpServer(server: McpServer): Promise<McpTestResult> {
  const url = normalizeMcpUrl(server.url);
  if (!url) throw new Error(i18n.t("settings.mcp_test_invalid_url"));
  const { client, tools, name } = await open({ ...server, url });
  try {
    return { name, toolCount: tools.length };
  } finally {
    client.close().catch(() => {});
  }
}

export interface McpServerDetails {
  name: string;
  title?: string;
  version?: string;
  description?: string;
  websiteUrl?: string;
  protocolVersion?: string;
  instructions?: string;
  capabilities: Array<{ name: string; detail?: string }>;
  tools: Array<{ name: string; title?: string; description?: string }>;
  resources: Array<{ name?: string; uri: string; mimeType?: string; description?: string }>;
  prompts: Array<{ name: string; title?: string; description?: string }>;
}

const TRUE_FLAGS = (value: unknown) =>
  value && typeof value === "object"
    ? Object.entries(value as Record<string, unknown>)
        .filter(([, enabled]) => enabled === true)
        .map(([flag]) => flag)
    : [];

/**
 * What a server reports about itself after the MCP initialize handshake: its implementation
 * name/title/version, the negotiated protocol version, capabilities, instructions and tools.
 * Uses the shared connection, so a server the chat already uses is not contacted twice.
 */
export async function describeMcpServer(server: McpServer): Promise<McpServerDetails> {
  const { client, tools, resources, prompts, name } = await connect(server);
  const version = client.getServerVersion?.() as
    | {
        name?: string;
        title?: string;
        version?: string;
        description?: string;
        websiteUrl?: string;
      }
    | undefined;
  const capabilities = (client.getServerCapabilities?.() ?? {}) as Record<
    string,
    unknown
  >;
  const protocolVersion = (
    client.transport as { protocolVersion?: string } | undefined
  )?.protocolVersion;
  return {
    name: version?.name || name,
    title: version?.title,
    version: version?.version,
    description: version?.description,
    websiteUrl: version?.websiteUrl,
    protocolVersion,
    instructions: client.getInstructions?.(),
    capabilities: Object.entries(capabilities).map(([capability, value]) => {
      const flags = TRUE_FLAGS(value);
      return { name: capability, detail: flags.length ? flags.join(", ") : undefined };
    }),
    tools: tools.map((tool: any) => ({
      name: tool.name,
      title: tool.title,
      description: tool.description,
    })),
    resources: resources.map((resource: any) => ({
      name: resource.name,
      uri: resource.uri,
      mimeType: resource.mimeType,
      description: resource.description,
    })),
    prompts: prompts.map((prompt: any) => ({
      name: prompt.name,
      title: prompt.title,
      description: prompt.description,
    })),
  };
}

function connect(server: McpServer): Promise<Connection> {
  const key = keyOf(server);
  let connection = connections.get(key);
  if (!connection) {
    connection = open(server);
    connections.set(key, connection);
    const opened = connection;
    // A failed attempt is not kept: the next use tries again
    opened.catch(() => drop(key, opened));
  }
  return connection;
}

/** Opens the connections to these servers in the background and closes all others. */
export function prefetchMcpServers(servers: McpServer[]) {
  const keep = new Set(servers.map(keyOf));
  for (const key of [...connections.keys()]) if (!keep.has(key)) drop(key);
  for (const server of servers) connect(server).catch(() => {});
}

const mcpResultText = (result: any) => {
  const lines: string[] = [];
  for (const block of result?.content ?? []) {
    if (block.type === "text") lines.push(block.text);
    else if (block.type === "image") lines.push(`[image ${block.mimeType ?? "image"}]`);
    else if (block.type === "resource") lines.push(block.resource?.text ?? `[resource ${block.resource?.uri}]`);
    else if (block.type === "resource_link") lines.push(`[resource ${block.uri}]`);
    else lines.push(`[${block.type ?? "unsupported"} content]`);
  }
  let text = lines.filter(Boolean).join("\n");
  const structuredText = structuredContentText(result);
  if (structuredText && !text.includes(structuredText)) {
    text = text ? `${text}\n\n${structuredText}` : structuredText;
  }
  return truncateMcpText(text || "(no output)");
};

export async function listMcpServerTools(server: McpServer) {
  const { tools } = await connect(server);
  return tools.map((tool) => ({
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema: tool.inputSchema,
  }));
}

export async function callMcpServerTool(
  server: McpServer,
  toolName: string,
  args: unknown,
) {
  const { client } = await connect(server);
  const result = await client.callTool({
    name: toolName,
    arguments: (args as Record<string, unknown>) ?? {},
  });
  const text = mcpResultText(result);
  return result?.isError ? `MCP error: ${text}` : text;
}

/**
 * The upstream's own MCP answer (`content`, `isError`), for a caller that has to forward it
 * unchanged.
 *
 * The bridge's single-server proxy uses this: OpenCode spawned a stdio server for one
 * configured MCP server, so what the model sees should be that server's result — an image or a
 * structured block included — instead of the flattened text the chat path needs.
 */
export async function callMcpServerToolResult(
  server: McpServer,
  toolName: string,
  args: unknown,
) {
  const { client } = await connect(server);
  const result = await client.callTool({
    name: toolName,
    arguments: (args as Record<string, unknown>) ?? {},
  });
  // Keep the raw structuredContent/isError answer for the bridge proxy, but
  // also put the payload into content text so MCP clients that ignore
  // structuredContent still see the full result.
  return withStructuredContentFallback(result);
}

export interface McpTools {
  tools: AgentTool<any>[];
}

export interface McpConnectOptions {
  /**
   * Called when the name stored for a server differs from the name it reports on connecting.
   * Return true to connect and accept the new name; false to skip the server for this turn.
   */
  onNameMismatch?: (server: McpServer, actualName: string) => Promise<boolean>;
  /**
   * False skips the per-call confirmation and runs the tool directly. Used when the
   * advanced MCP tool policy is "always"; the default asks the user for every call.
   */
  confirm?: boolean;
  /**
   * The advanced chat policy for user MCP servers. When set, the server's
   * trust flag and per-tool overrides decide whether a call asks for confirmation.
   */
  policy?: McpToolPolicy;
  /**
   * Saves a binary resource blob as a file attachment of the current reply.
   * Without it, a blob is reported to the model as a text placeholder.
   */
  attachFile?: McpAttachFile;
}

/**
 * The tools of all servers as agent tools, named `<server>__<tool>`. Connects to the servers
 * at the same time, reusing open connections. Throws McpUnavailableError for a server that
 * cannot be reached; the turn stops then.
 */
export async function connectMcpServers(
  servers: McpServer[],
  taken: Set<string>,
  options: McpConnectOptions = {},
): Promise<McpTools> {
  const opened = await Promise.all(
    servers.map(async (server) => {
      try {
        return { server, connection: await connect(server) };
      } catch (error) {
        throw new McpUnavailableError(server.url, error);
      }
    }),
  );
  const accepted: typeof opened = [];
  for (const entry of opened) {
    const { server, connection } = entry;
    if (options.onNameMismatch && server.name && server.name !== connection.name) {
      if (!(await options.onNameMismatch(server, connection.name))) {
        drop(keyOf(server));
        continue;
      }
    }
    accepted.push(entry);
  }
  const names = new Set(taken);
  const tools: AgentTool<any>[] = [];
  for (const { server, connection } of accepted) {
    const key = keyOf(server);
    const current = connections.get(key);
    const permissionFor = (toolName: string) => {
      const override =
        normalizeMcpToolPolicies(server.toolPolicies)?.[toolName];
      if (options.policy) {
        return mcpToolPermission(server, toolName, options.policy);
      }
      if (override) return override;
      return options.confirm === false ? "allow" : "ask";
    };
    const uniqueName = (toolName: string) => {
      let name = `${connection.prefix}__${toName(toolName)}`.slice(0, MAX_NAME);
      for (let i = 2; names.has(name); i++) {
        name = `${name.slice(0, MAX_NAME - String(i).length - 1)}_${i}`;
      }
      names.add(name);
      return name;
    };
    const requireConfirmation = async (
      permission: McpToolPermission,
      toolName: string,
      name: string,
      toolCallId: string,
      args: unknown,
      signal?: AbortSignal,
    ) => {
      if (permission !== "ask") return;
      const allowed = await requestMcpConfirmation(
        {
          id: String(toolCallId),
          server: server.url,
          tool: toolName,
          callName: name,
          args: (args as Record<string, unknown>) ?? {},
        },
        signal,
      );
      if (!allowed) {
        throw new Error(
          i18n.t("mcp_confirmation.denied", {
            tool: toolName,
            server: server.url,
          }),
        );
      }
    };
    for (const tool of connection.tools) {
      const permission = permissionFor(tool.name);
      if (permission === "never") continue;
      const name = uniqueName(tool.name);
      tools.push({
        name,
        label: tool.title || tool.name,
        description: `${tool.description ?? ""} (MCP server ${server.url})`.trim(),
        parameters: (tool.inputSchema ?? { type: "object", properties: {} }) as any,
        execute: async (toolCallId, args, signal) => {
          await requireConfirmation(
            permission,
            tool.name,
            name,
            toolCallId,
            args,
            signal,
          );
          let result;
          try {
            result = await connection.client.callTool({ name: tool.name, arguments: args ?? {} }, undefined, { signal });
          } catch (error) {
            // The connection may be gone (server restarted, session expired): open a new one next time
            if (!signal?.aborted) drop(key, current);
            throw error;
          }
          return await toResult(result, options.attachFile);
        },
      });
    }
    const registerSynthetic = (
      toolName: string,
      label: string,
      description: string,
      parameters: any,
      run: (args: any, signal?: AbortSignal) => Promise<AgentToolResult<any>>,
    ) => {
      const permission = permissionFor(toolName);
      if (permission === "never") return;
      const name = uniqueName(toolName);
      tools.push({
        name,
        label,
        description: `${description} (MCP server ${server.url})`,
        parameters,
        execute: async (toolCallId, args, signal) => {
          await requireConfirmation(
            permission,
            toolName,
            name,
            toolCallId,
            args,
            signal,
          );
          return run(args ?? {}, signal);
        },
      });
    };
    if (connection.resources.length || connection.resourceTemplates.length) {
      registerSynthetic(
        "list_resources",
        "List MCP resources",
        "List the resources and resource templates this MCP server exposes.",
        { type: "object", properties: {} },
        async () => ({
          content: [
            {
              type: "text",
              text: truncateMcpText(
                JSON.stringify({
                  resources: connection.resources.map((resource: any) => ({
                    uri: resource.uri,
                    name: resource.name,
                    mimeType: resource.mimeType,
                    description: resource.description,
                  })),
                  resourceTemplates: connection.resourceTemplates.map(
                    (template: any) => ({
                      uriTemplate: template.uriTemplate,
                      name: template.name,
                      mimeType: template.mimeType,
                      description: template.description,
                    }),
                  ),
                }),
              ),
            },
          ],
          details: undefined,
        }),
      );
      if (typeof connection.client.readResource === "function") {
        registerSynthetic(
          "read_resource",
          "Read MCP resource",
          "Read an MCP resource by its URI.",
          {
            type: "object",
            properties: {
              uri: { type: "string", description: "The resource URI" },
            },
            required: ["uri"],
          },
          async (args, signal) => {
            const uri = String(args?.uri ?? "").trim();
            if (!uri) {
              throw new Error("A resource uri is required.");
            }
            const result = await connection.client.readResource(
              { uri },
              { signal },
            );
            const contents = result?.contents ?? [];
            const parts: string[] = [];
            for (let index = 0; index < contents.length; index += 1) {
              const content = contents[index];
              if (content?.text !== undefined) {
                parts.push(String(content.text));
                continue;
              }
              if (typeof content?.blob === "string" && content.blob) {
                const attached = await attachMcpBlob(
                  content,
                  options.attachFile,
                  `resource-${index + 1}`,
                );
                parts.push(
                  attached
                    ? attachedResourceText(attached.name, attached.mimeType)
                    : blobResourceText(content),
                );
                continue;
              }
              parts.push(JSON.stringify(content));
            }
            const text = parts.join("\n") || "(no content)";
            return {
              content: [{ type: "text", text: truncateMcpText(text) }],
              details: undefined,
            };
          },
        );
      }
    }
    if (connection.prompts.length) {
      registerSynthetic(
        "list_prompts",
        "List MCP prompts",
        "List the prompt templates this MCP server exposes.",
        { type: "object", properties: {} },
        async () => ({
          content: [
            {
              type: "text",
              text: truncateMcpText(
                JSON.stringify(
                  connection.prompts.map((prompt: any) => ({
                    name: prompt.name,
                    title: prompt.title,
                    description: prompt.description,
                    arguments: prompt.arguments,
                  })),
                ),
              ),
            },
          ],
          details: undefined,
        }),
      );
      if (typeof connection.client.getPrompt === "function") {
        registerSynthetic(
          "get_prompt",
          "Get MCP prompt",
          "Load a prompt template from this MCP server with optional arguments.",
          {
            type: "object",
            properties: {
              name: { type: "string", description: "The prompt name" },
              arguments: {
                type: "object",
                description: "Optional prompt arguments",
              },
            },
            required: ["name"],
          },
          async (args, signal) => {
            const promptName = String(args?.name ?? "").trim();
            if (!promptName) throw new Error("A prompt name is required.");
            const result = await connection.client.getPrompt(
              {
                name: promptName,
                arguments:
                  args?.arguments && typeof args.arguments === "object"
                    ? args.arguments
                    : {},
              },
              { signal },
            );
            const text =
              (result?.messages ?? [])
                .map((message: any) => {
                  const parts = Array.isArray(message?.content)
                    ? message.content
                    : [message?.content];
                  const body = parts
                    .map((part: any) =>
                      typeof part === "string"
                        ? part
                        : part?.type === "text"
                          ? part.text
                          : part?.type === "resource"
                            ? part.resource?.text ??
                              `[Resource ${part.resource?.uri}]`
                            : JSON.stringify(part),
                    )
                    .join("\n");
                  return `${message?.role ?? "message"}: ${body}`;
                })
                .join("\n\n") || "(no messages)";
            return {
              content: [{ type: "text", text: truncateMcpText(text) }],
              details: undefined,
            };
          },
        );
      }
    }
  }
  return { tools };
}
