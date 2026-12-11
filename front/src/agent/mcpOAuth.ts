// OAuth for user-added MCP servers.
//
// The MCP SDK drives the protocol (discovery, dynamic registration, PKCE, token
// exchange and refresh); this module supplies the browser pieces:
//
// - storage for the client registration, tokens and the PKCE verifier,
// - a fixed redirect page (`public/oauth-callback.html`) that hands the code
//   back to this tab,
// - a popup flow, so the chat and the dialog stay open.
//
// Tokens are kept in localStorage, unencrypted, like the static Authorization
// headers of the other servers. Signing out removes them.

import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import type {
  OAuthClientInformationMixed,
  OAuthClientMetadata,
  OAuthTokens,
} from "@modelcontextprotocol/sdk/shared/auth.js";

import i18n from "../i18n";
import { normalizeMcpUrl } from "./mcpUrl";

const STORE_KEY = "chatai:mcp-oauth:v1";
const FLOW_KEY = "chatai:mcp-oauth-flow:v1";
const CALLBACK_KEY = "chatai:mcp-oauth-callback:v1";
const FLOW_TTL_MS = 15 * 60 * 1000;
const CALLBACK_TTL_MS = 5 * 60 * 1000;
const POPUP_TIMEOUT_MS = 5 * 60 * 1000;

type StoredOAuth = {
  client?: OAuthClientInformationMixed;
  /** The redirect URI the client was registered with. A different origin needs a new client. */
  clientRedirect?: string;
  tokens?: OAuthTokens;
  /** When the current tokens were saved, to show an expiry hint. */
  savedAt?: number;
};

type StoredFlow = {
  verifier?: string;
  state?: string;
  createdAt?: number;
};

export type McpOAuthServer = {
  url: string;
  name?: string;
  headers?: Record<string, string>;
  authMode?: "oauth";
};

export type McpOAuthStatus = {
  connected: boolean;
  expired: boolean;
  expiresAt: number | null;
  scope?: string;
};

/** Thrown when a connection needs a sign-in that only a user action may start. */
export class McpOAuthLoginRequired extends Error {
  readonly code = "OAUTH_LOGIN_REQUIRED";
  readonly serverUrl: string;

  constructor(serverUrl: string) {
    super("This MCP server needs an OAuth sign-in.");
    this.name = "McpOAuthLoginRequired";
    this.serverUrl = serverUrl;
  }
}

/** Thrown when the callback does not belong to the flow this tab started. */
export class McpOAuthStateError extends Error {
  readonly code = "OAUTH_STATE_MISMATCH";

  constructor() {
    super("The sign-in response does not belong to this request.");
    this.name = "McpOAuthStateError";
  }
}

const serverKey = (url: string) => normalizeMcpUrl(url) || String(url || "").trim();

function readJson<T>(storage: Storage | undefined, key: string, fallback: T): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(storage: Storage | undefined, key: string, value: unknown) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or a full quota: the flow then fails on the next step.
  }
}

function localStore() {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

function sessionStore() {
  return typeof window === "undefined" ? undefined : window.sessionStorage;
}

function readStore(): Record<string, StoredOAuth> {
  return readJson(localStore(), STORE_KEY, {});
}

function writeStore(store: Record<string, StoredOAuth>) {
  writeJson(localStore(), STORE_KEY, store);
}

function readFlows(): Record<string, StoredFlow> {
  const flows = readJson(sessionStore(), FLOW_KEY, {});
  const now = Date.now();
  let changed = false;
  for (const [key, flow] of Object.entries(flows)) {
    if (!flow?.createdAt || now - flow.createdAt > FLOW_TTL_MS) {
      delete flows[key];
      changed = true;
    }
  }
  if (changed) writeJson(sessionStore(), FLOW_KEY, flows);
  return flows;
}

function writeFlows(flows: Record<string, StoredFlow>) {
  writeJson(sessionStore(), FLOW_KEY, flows);
}

function clearFlow(key: string) {
  const flows = readFlows();
  if (!(key in flows)) return;
  delete flows[key];
  writeFlows(flows);
}

function randomToken(bytes = 32): string {
  const buffer = new Uint8Array(bytes);
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error("Web Crypto is not available in this browser.");
  }
  globalThis.crypto.getRandomValues(buffer);
  let binary = "";
  for (const byte of buffer) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The page the authorization server redirects to; served from `front/public`. */
export function mcpOAuthRedirectUrl(): string {
  const base = import.meta.env.BASE_URL || "/";
  return new URL(`${base}oauth-callback.html`, window.location.origin).toString();
}

export function mcpOAuthServerKey(url: string): string {
  return serverKey(url);
}

export function hasMcpOAuth(url: string): boolean {
  const tokens = readStore()[serverKey(url)]?.tokens;
  return Boolean(tokens?.access_token);
}

/** Whether the stored tokens can still be used or refreshed. */
export function isMcpOAuthConnected(url: string): boolean {
  return mcpOAuthStatus(url).connected;
}

export function mcpOAuthStatus(url: string): McpOAuthStatus {
  const stored = readStore()[serverKey(url)];
  const tokens = stored?.tokens;
  const expiresAt =
    tokens?.expires_in && stored?.savedAt
      ? stored.savedAt + Number(tokens.expires_in) * 1000
      : null;
  const expired = Boolean(expiresAt && Date.now() > expiresAt);
  return {
    connected: Boolean(tokens?.access_token) && (!expired || Boolean(tokens?.refresh_token)),
    expired,
    expiresAt,
    scope: tokens?.scope,
  };
}

export type McpOAuthProviderInfo = {
  issuer: string;
  authorizationServerUrl: string;
  authorizationEndpoint: string;
  scopes: string[];
  resourceName: string;
  /** Whether the provider offers dynamic client registration. */
  registration: boolean;
};

/**
 * Reads the OAuth provider a server advertises without registering a client.
 * Used by the manual form to show the login page and whether self-registration
 * is supported before the user starts the flow.
 */
export async function inspectMcpOAuth(
  server: { url: string },
): Promise<McpOAuthProviderInfo | null> {
  const url = normalizeMcpUrl(server.url);
  if (!url) throw new Error(i18n.t("settings.mcp_test_invalid_url"));
  const { discoverOAuthServerInfo } = await import(
    "@modelcontextprotocol/sdk/client/auth.js"
  );
  try {
    const info = await discoverOAuthServerInfo(url);
    const metadata: any = info.authorizationServerMetadata;
    if (!metadata) return null;
    const resource: any = info.resourceMetadata;
    return {
      issuer: String(metadata.issuer || info.authorizationServerUrl),
      authorizationServerUrl: String(info.authorizationServerUrl),
      authorizationEndpoint: String(metadata.authorization_endpoint || ""),
      scopes: Array.isArray(resource?.scopes_supported)
        ? resource.scopes_supported
        : Array.isArray(metadata.scopes_supported)
          ? metadata.scopes_supported
          : [],
      resourceName: String(resource?.resource_name || ""),
      registration: Boolean(metadata.registration_endpoint),
    };
  } catch {
    return null;
  }
}

/** Removes tokens, the client registration and a pending verifier for this URL. */
export function clearMcpOAuth(url: string) {
  const key = serverKey(url);
  const store = readStore();
  if (key in store) {
    const next = { ...store };
    delete next[key];
    writeStore(next);
  }
  clearFlow(key);
  try {
    localStore()?.removeItem(CALLBACK_KEY);
  } catch {
    // ignore
  }
  if (typeof window !== "undefined") {
    const detail = normalizeMcpUrl(url);
    window.dispatchEvent(
      new CustomEvent("chatai:mcp-oauth-changed", { detail: { url: detail } }),
    );
    window.dispatchEvent(
      new CustomEvent("chatai:mcp-oauth-reconnect", { detail: { url: detail } }),
    );
  }
}

function announce(url: string) {
  if (typeof window === "undefined") return;
  const detail = normalizeMcpUrl(url);
  window.dispatchEvent(
    new CustomEvent("chatai:mcp-status", {
      detail: { url: detail, status: "ready" },
    }),
  );
  window.dispatchEvent(
    new CustomEvent("chatai:mcp-oauth-changed", { detail: { url: detail } }),
  );
  window.dispatchEvent(
    new CustomEvent("chatai:mcp-oauth-reconnect", { detail: { url: detail } }),
  );
}

class McpOAuthProvider implements OAuthClientProvider {
  private readonly key: string;
  private readonly redirect: string;
  private readonly onRedirect?: (url: URL) => void;

  constructor(
    url: string,
    options: { redirectUrl?: string; onRedirect?: (url: URL) => void } = {},
  ) {
    this.key = serverKey(url);
    this.redirect = options.redirectUrl || mcpOAuthRedirectUrl();
    this.onRedirect = options.onRedirect;
  }

  get redirectUrl(): string {
    return this.redirect;
  }

  get clientMetadata(): OAuthClientMetadata {
    return {
      client_name: "Chat AI",
      redirect_uris: [this.redirect],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    };
  }

  state(): string {
    const state = randomToken(24);
    const flows = readFlows();
    flows[this.key] = {
      ...flows[this.key],
      state,
      createdAt: Date.now(),
    };
    writeFlows(flows);
    return state;
  }

  clientInformation(): OAuthClientInformationMixed | undefined {
    const stored = readStore()[this.key];
    if (!stored?.client || stored.clientRedirect !== this.redirect) {
      return undefined;
    }
    return stored.client;
  }

  saveClientInformation(clientInformation: OAuthClientInformationMixed) {
    const store = readStore();
    store[this.key] = {
      ...store[this.key],
      client: clientInformation,
      clientRedirect: this.redirect,
    };
    writeStore(store);
  }

  tokens(): OAuthTokens | undefined {
    return readStore()[this.key]?.tokens;
  }

  saveTokens(tokens: OAuthTokens) {
    const store = readStore();
    store[this.key] = { ...store[this.key], tokens, savedAt: Date.now() };
    writeStore(store);
  }

  saveCodeVerifier(codeVerifier: string) {
    const flows = readFlows();
    flows[this.key] = {
      ...flows[this.key],
      verifier: codeVerifier,
      createdAt: Date.now(),
    };
    writeFlows(flows);
  }

  codeVerifier(): string {
    const verifier = readFlows()[this.key]?.verifier;
    if (!verifier) {
      throw new Error(i18n.t("mcp.oauth_missing_verifier"));
    }
    return verifier;
  }

  redirectToAuthorization(authorizationUrl: URL) {
    if (!this.onRedirect) {
      throw new McpOAuthLoginRequired(this.key);
    }
    this.onRedirect(authorizationUrl);
  }

  invalidateCredentials(scope: "all" | "client" | "tokens" | "verifier" | "discovery") {
    const store = readStore();
    const current = store[this.key];
    if (!current) {
      clearFlow(this.key);
      return;
    }
    if (scope === "all") {
      const next = { ...store };
      delete next[this.key];
      writeStore(next);
      clearFlow(this.key);
      return;
    }
    const next = { ...current };
    if (scope === "tokens") delete next.tokens;
    if (scope === "client") {
      delete next.client;
      delete next.clientRedirect;
    }
    if (scope === "verifier") clearFlow(this.key);
    store[this.key] = next;
    writeStore(store);
  }
}

export function createMcpOAuthProvider(
  url: string,
  options: { redirectUrl?: string; onRedirect?: (url: URL) => void } = {},
): OAuthClientProvider {
  return new McpOAuthProvider(url, options);
}

export function needsMcpOAuth(server: { url: string; authMode?: string }): boolean {
  return server?.authMode === "oauth" && !hasMcpOAuth(server.url);
}

type OAuthStartResult =
  | { status: "connected"; name: string; toolCount: number | null }
  | { status: "redirect" };

/**
 * Starts the authorization flow. `onRedirect` receives the URL the user must
 * open; every other step (discovery, registration, PKCE) runs here.
 */
export async function startMcpOAuth(
  server: McpOAuthServer,
  { onRedirect }: { onRedirect?: (url: URL) => void } = {},
): Promise<OAuthStartResult> {
  const url = normalizeMcpUrl(server.url);
  if (!url) throw new Error(i18n.t("settings.mcp_test_invalid_url"));
  const [{ Client }, { StreamableHTTPClientTransport }, { UnauthorizedError }] =
    await Promise.all([
      import("@modelcontextprotocol/sdk/client/index.js"),
      import("@modelcontextprotocol/sdk/client/streamableHttp.js"),
      import("@modelcontextprotocol/sdk/client/auth.js"),
    ]);
  const provider = new McpOAuthProvider(url, { onRedirect });
  const transport = new StreamableHTTPClientTransport(new URL(url), {
    authProvider: provider,
  });
  const client = new Client({ name: "chat-ai", version: "1.0.0" });

  try {
    await client.connect(transport);
    const tools = await client.listTools().catch(() => null);
    const name = client.getServerVersion()?.name || new URL(url).host;
    return {
      status: "connected",
      name,
      toolCount: tools?.tools?.length ?? null,
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) return { status: "redirect" };
    throw error;
  } finally {
    client.close().catch(() => {});
  }
}

/**
 * Exchanges the authorization code and verifies the connection. The transport
 * used here is the one that `finishAuth` needs; the tokens are persisted by the
 * provider and the next `open()` uses them.
 */
export async function finishMcpOAuth(
  server: McpOAuthServer,
  { code, state }: { code: string; state?: string },
): Promise<{ name: string; toolCount: number | null }> {
  const key = serverKey(server.url);
  const flow = readFlows()[key];
  if (!flow?.state || !state || flow.state !== state) {
    clearFlow(key);
    throw new McpOAuthStateError();
  }

  const url = normalizeMcpUrl(server.url);
  if (!url) throw new Error(i18n.t("settings.mcp_test_invalid_url"));
  const [{ Client }, { StreamableHTTPClientTransport }] = await Promise.all([
    import("@modelcontextprotocol/sdk/client/index.js"),
    import("@modelcontextprotocol/sdk/client/streamableHttp.js"),
  ]);
  const provider = new McpOAuthProvider(url);
  const transport = new StreamableHTTPClientTransport(new URL(url), {
    authProvider: provider,
  });

  try {
    await transport.finishAuth(code);
  } finally {
    clearFlow(key);
  }

  const client = new Client({ name: "chat-ai", version: "1.0.0" });
  try {
    await client.connect(transport);
    const tools = await client.listTools().catch(() => null);
    const name = client.getServerVersion()?.name || new URL(url).host;
    return { name, toolCount: tools?.tools?.length ?? null };
  } finally {
    client.close().catch(() => {});
  }
}

type CallbackMessage = {
  type: "chatai:mcp-oauth";
  code?: string;
  state?: string;
  error?: string;
  error_description?: string;
};

function readCallbackFromStorage(): CallbackMessage | null {
  try {
    const raw = localStore()?.getItem(CALLBACK_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as CallbackMessage & { timestamp?: number };
    if (data?.timestamp && Date.now() - data.timestamp > CALLBACK_TTL_MS) {
      localStore()?.removeItem(CALLBACK_KEY);
      return null;
    }
    if (data?.type !== "chatai:mcp-oauth") return null;
    return data;
  } catch {
    return null;
  }
}

function popupError(messageKey: string): Error {
  return new Error(i18n.t(messageKey));
}

/**
 * Runs the whole browser flow: open a popup, let the SDK redirect it, wait for
 * the callback page, exchange the code and report the result.
 *
 * Call this synchronously from a click handler: the popup is opened before the
 * first await so browsers do not block it.
 */
export async function runMcpOAuth(
  server: McpOAuthServer,
  {
    notifySuccess,
    notifyError,
  }: {
    notifySuccess?: (message: string) => void;
    notifyError?: (message: string) => void;
  } = {},
): Promise<{ name: string; toolCount: number | null }> {
  if (typeof window === "undefined") {
    throw new Error("OAuth needs a browser window.");
  }

  const popup = window.open(
    "about:blank",
    "chatai-mcp-oauth",
    "popup=yes,width=560,height=760",
  );
  if (!popup) {
    const error = popupError("mcp.oauth_popup_blocked");
    notifyError?.(error.message);
    throw error;
  }

  try {
    popup.document.title = i18n.t("mcp.oauth_popup_title");
    popup.document.body.textContent = i18n.t("mcp.oauth_popup_loading");
  } catch {
    // about:blank should be writable; a hardened browser may reject it.
  }

  let settled = false;
  let cleanup = () => {};

  const callbackPromise = new Promise<CallbackMessage>((resolve, reject) => {
    const finish = (fn: (value: any) => void, value: any) => {
      if (settled) return;
      settled = true;
      cleanup();
      fn(value);
    };
    const matchesFlow = (data: CallbackMessage | undefined) => {
      if (!data || data.type !== "chatai:mcp-oauth") return false;
      const flow = readFlows()[serverKey(server.url)];
      // Another tab may see the storage event too; only the tab that started
      // this flow has the matching state and may exchange the code.
      return Boolean(flow?.state && data.state && flow.state === data.state);
    };
    const consume = () => {
      try {
        localStore()?.removeItem(CALLBACK_KEY);
      } catch {
        // ignore
      }
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== popup) return;
      const data = event.data as CallbackMessage | undefined;
      if (!matchesFlow(data)) return;
      consume();
      finish(resolve, data);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== CALLBACK_KEY) return;
      const data = readCallbackFromStorage();
      if (!matchesFlow(data)) return;
      consume();
      finish(resolve, data);
    };
    const interval = window.setInterval(() => {
      if (popup.closed) {
        const data = readCallbackFromStorage();
        if (matchesFlow(data)) {
          consume();
          finish(resolve, data);
        } else {
          finish(reject, popupError("mcp.oauth_cancelled"));
        }
      }
    }, 500);
    const timeout = window.setTimeout(() => {
      finish(reject, popupError("mcp.oauth_timeout"));
    }, POPUP_TIMEOUT_MS);
    cleanup = () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("storage", onStorage);
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
    window.addEventListener("message", onMessage);
    window.addEventListener("storage", onStorage);

    // A callback can arrive before the listener is attached only if the popup
    // was reused; check the cross-tab slot as well.
    const early = readCallbackFromStorage();
    if (matchesFlow(early)) {
      consume();
      finish(resolve, early);
    }
  });

  try {
    const started = await startMcpOAuth(server, {
      onRedirect: (url) => {
        if (popup.closed) throw popupError("mcp.oauth_cancelled");
        popup.location.replace(url.toString());
      },
    });

    if (started.status === "connected") {
      cleanup();
      popup.close();
      const message = i18n.t("mcp.oauth_connected", { name: started.name });
      notifySuccess?.(message);
      announce(server.url);
      return { name: started.name, toolCount: started.toolCount };
    }

    const callback = await callbackPromise;
    if (callback.error) {
      throw new Error(
        callback.error_description || callback.error || i18n.t("mcp.oauth_failed"),
      );
    }
    if (!callback.code) {
      throw new Error(i18n.t("mcp.oauth_missing_code"));
    }

    const result = await finishMcpOAuth(server, {
      code: callback.code,
      state: callback.state,
    });
    popup.close();
    notifySuccess?.(i18n.t("mcp.oauth_connected", { name: result.name }));
    announce(server.url);
    return result;
  } catch (error) {
    cleanup();
    try {
      popup.close();
    } catch {
      // ignore
    }
    notifyError?.(
      i18n.t("mcp.oauth_failed_reason", {
        error: error instanceof Error ? error.message : String(error),
      }),
    );
    throw error;
  }
}

/** Test helper: drops stored OAuth state for one URL. */
export function resetMcpOAuthForTests(url: string) {
  clearMcpOAuth(url);
  try {
    localStore()?.removeItem(CALLBACK_KEY);
    sessionStore()?.removeItem(FLOW_KEY);
  } catch {
    // ignore
  }
}
