// Direct MCP transport to the Chat AI Browser Control Chrome extension.
//
// The extension lists the Chat AI origin in `externally_connectable`; the page
// talks to its service worker with chrome.runtime.sendMessage, so no local
// relay process or HTTP endpoint is involved.

const EXTENSION_ID = /^[a-p]{32}$/;
const DEFAULT_PING_TIMEOUT_MS = 1_500;
const KEEPALIVE_INTERVAL_MS = 20_000;
export const FIREFOX_EXTENSION_MCP_URL =
  "firefox-extension://browser-control/mcp";

export function isChromeExtensionId(value) {
  return EXTENSION_ID.test(String(value ?? ""));
}

/** Returns the extension id for `chrome-extension://<id>/mcp`, otherwise "". */
export function parseChromeExtensionMcpUrl(value) {
  const raw = String(value ?? "").trim();
  if (!/^chrome-extension:\/\//i.test(raw)) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "chrome-extension:") return "";
    if (!isChromeExtensionId(url.hostname)) return "";
    if (url.pathname !== "/mcp" && url.pathname !== "/" && url.pathname !== "") return "";
    return url.hostname;
  } catch {
    return "";
  }
}

export function isChromeExtensionMcpUrl(value) {
  return Boolean(parseChromeExtensionMcpUrl(value));
}

export function isFirefoxExtensionMcpUrl(value) {
  const raw = String(value ?? "").trim();
  if (!/^firefox-extension:\/\//i.test(raw)) return false;
  try {
    const url = new URL(raw);
    if (url.protocol !== "firefox-extension:") return false;
    if (url.hostname !== "browser-control") return false;
    return (
      url.pathname === "/mcp" || url.pathname === "/" || url.pathname === ""
    );
  } catch {
    return false;
  }
}

export function firefoxExtensionMcpUrl() {
  return FIREFOX_EXTENSION_MCP_URL;
}

export function isBrowserExtensionMcpUrl(value) {
  return isChromeExtensionMcpUrl(value) || isFirefoxExtensionMcpUrl(value);
}
/**
 * The extension URL for the browser this page runs in. A Chrome entry opened
 * in Firefox (or the other way around, e.g. after importing settings) is
 * mapped to the extension of the current browser; an entry that cannot be
 * mapped to this browser returns "".
 */
export function effectiveBrowserExtensionUrl(value) {
  const raw = String(value ?? "").trim();
  const chromeId = parseChromeExtensionMcpUrl(raw);
  const firefoxUrl = isFirefoxExtensionMcpUrl(raw);
  if (!chromeId && !firefoxUrl) return "";
  if (isFirefoxBrowser()) return FIREFOX_EXTENSION_MCP_URL;
  const configured = configuredChromeExtensionId();
  if (configured) return chromeExtensionMcpUrl(configured);
  if (chromeId) return chromeExtensionMcpUrl(chromeId);
  return "";
}

export function isFirefoxBrowser() {
  try {
    return (
      typeof navigator !== "undefined" &&
      /Firefox\//.test(navigator.userAgent || "")
    );
  } catch {
    return false;
  }
}

export function chromeExtensionMcpUrl(extensionId) {
  const id = String(extensionId ?? "").trim();
  return isChromeExtensionId(id) ? `chrome-extension://${id}/mcp` : "";
}

/** Chrome Web Store listing for the published extension, derived from its id. */
export function chromeExtensionStoreUrl(extensionId) {
  const id = String(extensionId ?? "").trim();
  return isChromeExtensionId(id)
    ? `https://chromewebstore.google.com/detail/${id}`
    : "";
}

/** Extension id configured for this deployment (`chromiumMcpExtensionId` in front.json). */
export function configuredChromeExtensionId() {
  const env = import.meta.env || {};
  const id = String(env.VITE_CHROMIUM_MCP_EXTENSION_ID ?? "").trim();
  return isChromeExtensionId(id) ? id : "";
}

export function chromeRuntimeAvailable() {
  return Boolean(
    typeof globalThis.chrome?.runtime?.sendMessage === "function",
  );
}

function lastErrorMessage(runtime) {
  const error = runtime?.lastError;
  if (!error) return "";
  return error.message || String(error);
}

/**
 * Sends one external message with the callback form every Chromium version
 * supports. `chrome.runtime.lastError` is read inside the callback, where
 * Chrome requires it.
 */
export function sendChromeExtensionMessage(extensionId, message, runtime) {
  const target = runtime ?? globalThis.chrome?.runtime;
  if (!target || typeof target.sendMessage !== "function") {
    const error = new Error(
      "This browser cannot reach the Chat AI browser extension.",
    );
    error.code = "CHROME_EXTENSION_UNAVAILABLE";
    return Promise.reject(error);
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (callback, value) => {
      if (settled) return;
      settled = true;
      callback(value);
    };
    try {
      const maybePromise = target.sendMessage(extensionId, message, (response) => {
        const messageText = lastErrorMessage(target);
        if (messageText) {
          const error = new Error(messageText);
          error.code = "CHROME_EXTENSION_UNAVAILABLE";
          finish(reject, error);
          return;
        }
        finish(resolve, response);
      });
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise.then(
          (value) => finish(resolve, value),
          (error) => {
            const wrapped = new Error(
              error?.message || "The Chat AI browser extension did not answer.",
            );
            wrapped.code = "CHROME_EXTENSION_UNAVAILABLE";
            finish(reject, wrapped);
          },
        );
      }
    } catch (error) {
      const wrapped = new Error(
        error?.message || "The Chat AI browser extension did not answer.",
      );
      wrapped.code = "CHROME_EXTENSION_UNAVAILABLE";
      finish(reject, wrapped);
    }
  });
}

const FIREFOX_PAGE_SOURCE = "chatai-page-bridge";
const FIREFOX_EXTENSION_SOURCE = "chatai-extension-bridge";
const pendingFirefoxMessages = new Map();
let firefoxBridgeListening = false;
let firefoxMessageSequence = 0;

function ensureFirefoxBridgeListener() {
  if (firefoxBridgeListening || typeof window === "undefined") return;
  firefoxBridgeListening = true;
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (
      typeof window.location !== "undefined" &&
      event.origin !== window.location.origin
    ) {
      return;
    }
    const data = event.data;
    if (
      !data ||
      data.source !== FIREFOX_EXTENSION_SOURCE ||
      typeof data.id !== "string"
    ) {
      return;
    }
    const pending = pendingFirefoxMessages.get(data.id);
    if (!pending) return;
    pendingFirefoxMessages.delete(data.id);
    if (pending.timer) clearTimeout(pending.timer);
    pending.resolve(data.response);
  });
}

/**
 * Sends one message through the Firefox content script bridge. Firefox has no
 * externally_connectable, so the extension runs a content script on the
 * allowed Chat AI origins that relays window.postMessage to its background.
 */
export function sendFirefoxBridgeMessage(message, { timeoutMs = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const fail = (text) => {
      const error = new Error(text);
      error.code = "CHROME_EXTENSION_UNAVAILABLE";
      reject(error);
    };
    if (typeof window === "undefined") {
      fail("This browser cannot reach the Chat AI browser extension.");
      return;
    }
    ensureFirefoxBridgeListener();
    const id = `ff-${Date.now()}-${++firefoxMessageSequence}`;
    let timer = null;
    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        pendingFirefoxMessages.delete(id);
        fail("The browser extension did not answer in time.");
      }, timeoutMs);
    }
    pendingFirefoxMessages.set(id, { resolve, reject, timer });
    try {
      window.postMessage(
        { source: FIREFOX_PAGE_SOURCE, id, message },
        window.location.origin,
      );
    } catch (error) {
      pendingFirefoxMessages.delete(id);
      if (timer) clearTimeout(timer);
      fail(error instanceof Error ? error.message : String(error));
    }
  });
}

export async function probeFirefoxExtension(
  { sendMessage, timeoutMs = DEFAULT_PING_TIMEOUT_MS } = {},
) {
  const send =
    sendMessage ||
    ((message) => sendFirefoxBridgeMessage(message, { timeoutMs }));
  try {
    const response = await withTimeout(
      Promise.resolve(send({ type: "ping" })),
      timeoutMs,
      "The browser extension did not answer in time.",
    );
    if (!response?.ok) return null;
    return response;
  } catch {
    return null;
  }
}

/** Detects an installed browser extension: Firefox bridge first, then Chromium. */
export async function probeBrowserExtension() {
  if (isFirefoxBrowser()) {
    const response = await probeFirefoxExtension();
    if (response?.ok) {
      return {
        ...response,
        kind: "firefox",
        url: FIREFOX_EXTENSION_MCP_URL,
      };
    }
  }
  const chromeId = configuredChromeExtensionId();
  if (chromeId) {
    const response = await probeChromeExtension(chromeId);
    if (response?.ok) {
      return {
        ...response,
        kind: "chromium",
        extensionId: chromeId,
        url: chromeExtensionMcpUrl(chromeId),
      };
    }
  }
  return null;
}

function withTimeout(promise, timeoutMs, message) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(message)), timeoutMs);
    }),
  ]);
}

/**
 * Checks whether the extension is installed and allows this page to talk to
 * it. Answers null for every failure (not installed, origin not allowed,
 * browser without extension messaging, timeout).
 */
export async function probeChromeExtension(
  extensionId,
  { sendMessage, timeoutMs = DEFAULT_PING_TIMEOUT_MS } = {},
) {
  const id = String(extensionId ?? "").trim();
  if (!isChromeExtensionId(id)) return null;
  const send =
    sendMessage ||
    ((message) => sendChromeExtensionMessage(id, message));
  try {
    const response = await withTimeout(
      Promise.resolve(send({ type: "ping" })),
      timeoutMs,
      "The browser extension did not answer in time.",
    );
    if (!response?.ok) return null;
    return response;
  } catch {
    return null;
  }
}

/**
 * MCP Transport over chrome.runtime messaging. The SDK sends a JSON-RPC
 * request through `send`; the answer is delivered through `onmessage`, like a
 * streaming HTTP transport does.
 */
export class ChromeExtensionMcpTransport {
  constructor(url, { sendMessage, keepaliveIntervalMs, toolPolicies, siteRules } = {}) {
    const extensionId = parseChromeExtensionMcpUrl(url);
    const firefox = isFirefoxExtensionMcpUrl(url);
    if (!extensionId && !firefox) {
      throw new Error(`Not a browser extension MCP URL: ${url}`);
    }
    this.url = firefox
      ? FIREFOX_EXTENSION_MCP_URL
      : chromeExtensionMcpUrl(extensionId);
    this.extensionId = extensionId || "";
    this.extensionKind = firefox ? "firefox" : "chromium";
    this.protocolVersion = "2025-06-18";
    this.onmessage = undefined;
    this.onerror = undefined;
    this.onclose = undefined;
    this.closed = false;
    this.started = false;
    this.pending = 0;
    this.keepaliveTimer = null;
    this.keepaliveIntervalMs = keepaliveIntervalMs ?? KEEPALIVE_INTERVAL_MS;
    this.toolPolicies = {
      existing: { ...(toolPolicies?.existing ?? {}) },
      selfCreated: { ...(toolPolicies?.selfCreated ?? {}) },
    };
    this.siteRules = {
      blocked: Array.isArray(siteRules?.blocked) ? [...siteRules.blocked] : [],
      alwaysAsk: Array.isArray(siteRules?.alwaysAsk)
        ? [...siteRules.alwaysAsk]
        : [],
    };
    this.sendMessage =
      sendMessage ||
      ((message) =>
        firefox
          ? sendFirefoxBridgeMessage(message, {
              // A tool call can wait for the extension's confirmation window;
              // other requests (initialize/tools/list/keepalive) fail fast when
              // no content script is present on this page.
              timeoutMs: message.method === "tools/call" ? 300_000 : 5_000,
            })
          : sendChromeExtensionMessage(this.extensionId, message));
  }

  async start() {
    this.started = true;
  }

  setProtocolVersion(version) {
    this.protocolVersion = version;
  }

  startKeepalive() {
    if (this.keepaliveTimer || this.keepaliveIntervalMs <= 0) return;
    this.keepaliveTimer = setInterval(() => {
      try {
        void Promise.resolve(this.sendMessage({ type: "keepalive" })).catch(
          () => undefined,
        );
      } catch {
        // A keepalive failure is not worth interrupting the pending request.
      }
    }, this.keepaliveIntervalMs);
  }

  stopKeepalive() {
    if (!this.keepaliveTimer) return;
    clearInterval(this.keepaliveTimer);
    this.keepaliveTimer = null;
  }

  async send(message) {
    if (this.closed) throw new Error("The browser extension connection is closed.");
    // Notifications (initialized, cancelled, progress) need no answer; the
    // extension learns about the connection from the requests it receives.
    if (!message || typeof message.method !== "string") return;
    if (message.id === undefined) return;

    this.pending += 1;
    this.startKeepalive();
    try {
      const params =
        message.params && typeof message.params === "object"
          ? message.params
          : {};
      const envelope = {
        type: "mcp",
        method: message.method,
        params,
      };
      if (message.method === "tools/call" && typeof params.name === "string") {
        const tool = params.name;
        envelope.permissions = {
          existing: this.toolPolicies.existing[tool] ?? "ask",
          selfCreated: this.toolPolicies.selfCreated[tool] ?? "allow",
          ...(this.siteRules.blocked.length
            ? { blockedSites: this.siteRules.blocked }
            : {}),
          ...(this.siteRules.alwaysAsk.length
            ? { alwaysAskSites: this.siteRules.alwaysAsk }
            : {}),
        };
      }
      const response = await this.sendMessage(envelope);
      if (!response || typeof response !== "object") {
        throw new Error("The browser extension returned an invalid answer.");
      }
      if (!response.ok) {
        const code = Number.isFinite(response.error?.code)
          ? response.error.code
          : -32603;
        const text = response.error?.message || "The browser extension rejected the request.";
        this.onmessage?.({
          jsonrpc: "2.0",
          id: message.id,
          error: { code, message: text },
        });
        return;
      }
      this.onmessage?.({
        jsonrpc: "2.0",
        id: message.id,
        result: response.result,
      });
    } catch (error) {
      const wrapped =
        error instanceof Error ? error : new Error(String(error ?? ""));
      if (!wrapped.code) wrapped.code = "CHROME_EXTENSION_UNAVAILABLE";
      this.onerror?.(wrapped);
      throw wrapped;
    } finally {
      this.pending -= 1;
      if (this.pending <= 0) {
        this.pending = 0;
        this.stopKeepalive();
      }
    }
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    this.stopKeepalive();
    this.onclose?.();
  }
}

export function createChromeExtensionMcpTransport(url, options) {
  return new ChromeExtensionMcpTransport(url, options);
}

/**
 * Tells the installed browser extension that the current Chat AI run finished,
 * so it can auto-close managed tabs when that option is enabled.
 */
export async function notifyBrowserExtensionRunEnd() {
  const message = { type: "run-end" };
  const chromeId = configuredChromeExtensionId();
  if (chromeId) {
    try {
      await withTimeout(
        sendChromeExtensionMessage(chromeId, message),
        1_500,
        "The browser extension did not answer in time.",
      );
      return true;
    } catch {
      // Fall through to the Firefox bridge when applicable.
    }
  }
  if (isFirefoxBrowser()) {
    try {
      await sendFirefoxBridgeMessage(message, { timeoutMs: 1_500 });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
