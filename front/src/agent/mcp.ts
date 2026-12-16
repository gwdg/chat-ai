// MCP servers the user adds by URL (Streamable HTTP). Each turn connects to the enabled ones,
// lists their tools and offers them to the agent; a call goes to the server as tools/call.
// The SDK is loaded only when a server is enabled.
import type { AgentTool, AgentToolResult } from "@earendil-works/pi-agent-core";
import i18n from "../i18n";
import { isBrandExternalAllowed } from "../config/brandPolicy";
import { isFeatureEnabled } from "../config/deployment";
import { requestMcpConfirmation } from "./mcpConfirmation";
import { normalizeMcpUrl } from "./mcpUrl";
import {
  McpOAuthLoginRequired,
  createMcpOAuthProvider,
  hasMcpOAuth,
} from "./mcpOAuth";

export { normalizeMcpUrl } from "./mcpUrl";

export interface McpServer {
  url: string;
  enabled: boolean;
  /** The server name from the last test or connection. Shown read-only in the settings. */
  name?: string;
  /** Extra request headers, e.g. Authorization. Not shared or exported. */
  headers?: Record<string, string>;
  /** "oauth" uses the MCP OAuth flow; otherwise a static header or no auth. */
  authMode?: "oauth";
}

export interface GlobalMcpServer {
  id: string;
  name?: string;
  url: string;
  headers?: Record<string, string>;
  authMode?: "oauth";
}

/** How the advanced setting lets chat turns call tools of user-added MCP servers. */
export type McpToolPolicy = "ask" | "always" | "never";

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
    .filter((server): server is GlobalMcpServer => !!server?.url)
    .map((server) => ({
      url: server.url,
      name: server.name,
      headers: server.headers,
      authMode: server.authMode,
      enabled: true,
      globalId: server.id,
    }));
  const merged: any[] = [...legacyLocal, ...selected];
  const seen = new Set<string>();
  return merged.filter((server) => {
    const key = normalizeMcpUrl(server?.url ?? "");
    if (!key || seen.has(key)) return false;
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
        .filter((server) => server.url)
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

function toResult(result: any): AgentToolResult<any> {
  const content: AgentToolResult<any>["content"] = [];
  for (const block of result?.content ?? []) {
    if (block.type === "text") content.push({ type: "text", text: block.text });
    else if (block.type === "image") content.push({ type: "image", data: block.data, mimeType: block.mimeType });
    else if (block.type === "resource") content.push({ type: "text", text: block.resource?.text ?? `[Resource ${block.resource?.uri}]` });
    else if (block.type === "resource_link") content.push({ type: "text", text: `[Resource ${block.uri}]` });
    else content.push({ type: "text", text: `[Unsupported ${block.type} content]` });
  }
  if (!result?.content && result?.toolResult !== undefined) content.push({ type: "text", text: JSON.stringify(result.toolResult) });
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
    content.push({ type: "text", text: structuredText });
  }
  if (!content.length) content.push({ type: "text", text: "(no output)" });
  // pi reports a thrown error to the model as a failed tool result
  if (result?.isError) throw new Error(content.map((part) => (part.type === "text" ? part.text : "")).join("\n"));
  return { content, details: undefined };
}

type Connection = { client: any; tools: any[]; prefix: string; name: string };

// Open connections by server (URL + headers). They are opened ahead of the first message
// (prefetchMcpServers) and kept across turns; one that fails is dropped and opened again
// on the next use, so only then does a turn wait for the connection.
const connections = new Map<string, Promise<Connection>>();
// The normalized URL is the identity: the settings keep what the user typed, so the same
// server could otherwise be opened twice and one entry would never be dropped.
const keyOf = (server: McpServer) =>
  JSON.stringify([normalizeMcpUrl(server.url), server.headers ?? {}]);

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
  const url = normalizeMcpUrl(server.url);
  if (!url) throw new Error(i18n.t("settings.mcp_test_invalid_url"));
  // A server marked as OAuth needs an explicit sign-in before it can be used. Checking
  // here avoids discovery and dynamic registration on every background prefetch.
  if (server.authMode === "oauth" && !hasMcpOAuth(url)) {
    throw new McpOAuthLoginRequired(url);
  }
  const useOAuth =
    server.authMode === "oauth" || (!server.headers && hasMcpOAuth(url));
  const [{ Client }, { StreamableHTTPClientTransport }] = await Promise.all([
    import("@modelcontextprotocol/sdk/client/index.js"),
    import("@modelcontextprotocol/sdk/client/streamableHttp.js"),
  ]);
  const client = new Client({ name: "chat-ai", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(url), {
    requestInit:
      !useOAuth && server.headers ? { headers: server.headers } : undefined,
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
    const name = client.getServerVersion()?.name || new URL(url).host;
    reportMcpServerStatus(url, "ready");
    return { client, tools, prefix: toName(name), name };
  } catch (error) {
    reportMcpServerStatus(url, "error");
    client.close().catch(() => {});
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
  const { client, tools, name } = await connect(server);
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
  return text || "(no output)";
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
    for (const tool of connection.tools) {
      let name = `${connection.prefix}__${toName(tool.name)}`.slice(0, MAX_NAME);
      for (let i = 2; names.has(name); i++) name = `${name.slice(0, MAX_NAME - String(i).length - 1)}_${i}`;
      names.add(name);
      tools.push({
        name,
        label: tool.title || tool.name,
        description: `${tool.description ?? ""} (MCP server ${server.url})`.trim(),
        parameters: (tool.inputSchema ?? { type: "object", properties: {} }) as any,
        execute: async (toolCallId, args, signal) => {
          if (options.confirm !== false) {
            const allowed = await requestMcpConfirmation(
              {
                id: String(toolCallId),
                server: server.url,
                tool: tool.name,
                callName: name,
                args: args ?? {},
              },
              signal,
            );
            if (!allowed) {
              throw new Error(
                i18n.t("mcp_confirmation.denied", { tool: tool.name, server: server.url }),
              );
            }
          }
          let result;
          try {
            result = await connection.client.callTool({ name: tool.name, arguments: args ?? {} }, undefined, { signal });
          } catch (error) {
            // The connection may be gone (server restarted, session expired): open a new one next time
            if (!signal?.aborted) drop(key, current);
            throw error;
          }
          return toResult(result);
        },
      });
    }
  }
  return { tools };
}
