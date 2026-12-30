import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ChromeExtensionMcpTransport,
  FIREFOX_EXTENSION_MCP_URL,
  chromeExtensionMcpUrl,
  chromeExtensionStoreUrl,
  configuredChromeExtensionId,
  createChromeExtensionMcpTransport,
  effectiveBrowserExtensionUrl,
  isBrowserExtensionMcpUrl,
  isFirefoxExtensionMcpUrl,
  notifyBrowserExtensionRunEnd,
  parseChromeExtensionMcpUrl,
  probeChromeExtension,
  sendChromeExtensionMessage,
  sendFirefoxBridgeMessage,
} from "../chromeExtensionMcp";
import { getMcpTransportSecurity, normalizeMcpUrl } from "../mcpUrl";

const EXT_ID = "bknpgnjodjmejhlbenhmppbhkbfcglfo";
const EXT_URL = `chrome-extension://${EXT_ID}/mcp`;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("Chrome extension MCP URLs", () => {
  it("recognises the extension URL shape and keeps other schemes unchanged", () => {
    expect(parseChromeExtensionMcpUrl(EXT_URL)).toBe(EXT_ID);
    expect(parseChromeExtensionMcpUrl(`chrome-extension://${EXT_ID}/`)).toBe(EXT_ID);
    expect(parseChromeExtensionMcpUrl(`chrome-extension://${EXT_ID}/other`)).toBe("");
    expect(parseChromeExtensionMcpUrl("chrome-extension://short/mcp")).toBe("");
    expect(parseChromeExtensionMcpUrl("https://example.com/mcp")).toBe("");
    expect(chromeExtensionMcpUrl(EXT_ID)).toBe(EXT_URL);
    expect(chromeExtensionMcpUrl("nope")).toBe("");
    expect(chromeExtensionStoreUrl(EXT_ID)).toBe(
      `https://chromewebstore.google.com/detail/${EXT_ID}`,
    );
    expect(chromeExtensionStoreUrl("nope")).toBe("");

    expect(normalizeMcpUrl(EXT_URL)).toBe(EXT_URL);
    expect(normalizeMcpUrl(`chrome-extension://${EXT_ID}`)).toBe(EXT_URL);
    expect(normalizeMcpUrl(`chrome-extension://${EXT_ID}/other`)).toBe("");
    expect(normalizeMcpUrl("chrome-extension://not-an-id/mcp")).toBe("");
    expect(getMcpTransportSecurity(EXT_URL)).toBe("extension");
    expect(isFirefoxExtensionMcpUrl(FIREFOX_EXTENSION_MCP_URL)).toBe(true);
    expect(isFirefoxExtensionMcpUrl("firefox-extension://other/mcp")).toBe(false);
    expect(isBrowserExtensionMcpUrl(EXT_URL)).toBe(true);
    expect(isBrowserExtensionMcpUrl(FIREFOX_EXTENSION_MCP_URL)).toBe(true);
    expect(normalizeMcpUrl(FIREFOX_EXTENSION_MCP_URL)).toBe(
      FIREFOX_EXTENSION_MCP_URL,
    );
    expect(getMcpTransportSecurity(FIREFOX_EXTENSION_MCP_URL)).toBe(
      "extension",
    );
  });

  it("maps an extension entry to the current browser", () => {
    const original = navigator.userAgent;
    const setUserAgent = (value) =>
      Object.defineProperty(navigator, "userAgent", {
        value,
        configurable: true,
      });
    try {
      setUserAgent("Mozilla/5.0 Chrome/130.0");
      vi.stubEnv("VITE_CHROMIUM_MCP_EXTENSION_ID", "");
      expect(effectiveBrowserExtensionUrl(EXT_URL)).toBe(EXT_URL);
      expect(effectiveBrowserExtensionUrl(FIREFOX_EXTENSION_MCP_URL)).toBe("");
      vi.stubEnv("VITE_CHROMIUM_MCP_EXTENSION_ID", EXT_ID);
      expect(effectiveBrowserExtensionUrl(EXT_URL)).toBe(EXT_URL);
      expect(effectiveBrowserExtensionUrl(FIREFOX_EXTENSION_MCP_URL)).toBe(EXT_URL);

      setUserAgent("Mozilla/5.0 Firefox/130.0");
      expect(effectiveBrowserExtensionUrl(EXT_URL)).toBe(
        FIREFOX_EXTENSION_MCP_URL,
      );
      expect(effectiveBrowserExtensionUrl(FIREFOX_EXTENSION_MCP_URL)).toBe(
        FIREFOX_EXTENSION_MCP_URL,
      );
    } finally {
      setUserAgent(original);
      vi.unstubAllEnvs();
    }
  });

  it("reads the configured extension id from the build environment", () => {
    vi.stubEnv("VITE_CHROMIUM_MCP_EXTENSION_ID", EXT_ID);
    expect(configuredChromeExtensionId()).toBe(EXT_ID);
    vi.stubEnv("VITE_CHROMIUM_MCP_EXTENSION_ID", "not-an-extension-id");
    expect(configuredChromeExtensionId()).toBe("");
    vi.stubEnv("VITE_CHROMIUM_MCP_EXTENSION_ID", "");
    expect(configuredChromeExtensionId()).toBe("");
  });

  it("notifies the browser extension when a run ends", async () => {
    vi.stubEnv("VITE_CHROMIUM_MCP_EXTENSION_ID", EXT_ID);
    const sent = [];
    const originalChrome = globalThis.chrome;
    globalThis.chrome = {
      runtime: {
        sendMessage(extensionId, message, callback) {
          sent.push({ extensionId, message });
          callback({ ok: true });
        },
      },
    };
    try {
      expect(await notifyBrowserExtensionRunEnd()).toBe(true);
    } finally {
      globalThis.chrome = originalChrome;
    }
    expect(sent).toEqual([
      { extensionId: EXT_ID, message: { type: "run-end" } },
    ]);
  });
});

describe("probing and messaging the extension", () => {
  it("probes without throwing when the extension is absent", async () => {
    const answer = await probeChromeExtension(EXT_ID, {
      sendMessage: async () => ({ ok: true, direct: true }),
    });
    expect(answer).toEqual({ ok: true, direct: true });

    await expect(
      probeChromeExtension(EXT_ID, {
        sendMessage: async () => {
          throw new Error("Receiving end does not exist.");
        },
      }),
    ).resolves.toBeNull();

    await expect(
      probeChromeExtension(EXT_ID, {
        sendMessage: async () => ({ ok: false }),
      }),
    ).resolves.toBeNull();

    await expect(
      probeChromeExtension("bad", { sendMessage: async () => ({ ok: true }) }),
    ).resolves.toBeNull();
  });

  it("reads chrome.runtime.lastError inside the sendMessage callback", async () => {
    const runtime = {
      lastError: undefined,
      sendMessage(extensionId, message, callback) {
        expect(extensionId).toBe(EXT_ID);
        expect(message).toEqual({ type: "ping" });
        this.lastError = { message: "Could not establish connection." };
        callback(undefined);
        this.lastError = undefined;
      },
    };
    await expect(
      sendChromeExtensionMessage(EXT_ID, { type: "ping" }, runtime),
    ).rejects.toMatchObject({ code: "CHROME_EXTENSION_UNAVAILABLE" });

    const okRuntime = {
      sendMessage(_id, _message, callback) {
        callback({ ok: true });
      },
    };
    await expect(
      sendChromeExtensionMessage(EXT_ID, { type: "ping" }, okRuntime),
    ).resolves.toEqual({ ok: true });
  });
});

describe("ChromeExtensionMcpTransport", () => {
  it("turns chrome messaging into JSON-RPC responses", async () => {
    const calls = [];
    const transport = createChromeExtensionMcpTransport(EXT_URL, {
      sendMessage: async (message) => {
        calls.push(message);
        if (message.method === "initialize") {
          return { ok: true, result: { protocolVersion: "2025-06-18" } };
        }
        return { ok: false, error: { code: -32000, message: "Denied" } };
      },
      toolPolicies: {
        existing: { browser_read: "never" },
        selfCreated: { browser_read: "ask" },
      },
      keepaliveIntervalMs: 0,
    });
    expect(transport).toBeInstanceOf(ChromeExtensionMcpTransport);
    const received = [];
    transport.onmessage = (message) => received.push(message);
    await transport.start();

    await transport.send({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18" },
    });
    expect(calls).toEqual([
      {
        type: "mcp",
        method: "initialize",
        params: { protocolVersion: "2025-06-18" },
      },
    ]);
    expect(received).toEqual([
      {
        jsonrpc: "2.0",
        id: 1,
        result: { protocolVersion: "2025-06-18" },
      },
    ]);

    await transport.send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect(received[1]).toEqual({
      jsonrpc: "2.0",
      id: 2,
      error: { code: -32000, message: "Denied" },
    });

    await transport.send({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "browser_read", arguments: {} },
    });
    expect(calls[2]).toEqual({
      type: "mcp",
      method: "tools/call",
      params: { name: "browser_read", arguments: {} },
      permissions: { existing: "never", selfCreated: "ask" },
    });

    await transport.send({ jsonrpc: "2.0", method: "notifications/initialized" });
    expect(calls).toHaveLength(3);

    await transport.close();
    await expect(
      transport.send({ jsonrpc: "2.0", id: 3, method: "ping" }),
    ).rejects.toThrow(/closed/i);
  });

  it("creates the Firefox transport and resolves window bridge messages", async () => {
    const transport = createChromeExtensionMcpTransport(
      FIREFOX_EXTENSION_MCP_URL,
      { keepaliveIntervalMs: 0, sendMessage: async () => ({ ok: true }) },
    );
    expect(transport.url).toBe(FIREFOX_EXTENSION_MCP_URL);
    expect(transport.extensionKind).toBe("firefox");

    const posted = [];
    const originalPost = window.postMessage;
    window.postMessage = (data) => {
      posted.push(data);
      window.dispatchEvent(
        new MessageEvent("message", {
          source: window,
          origin: window.location.origin,
          data: {
            source: "chatai-extension-bridge",
            id: data.id,
            response: { ok: true, result: "pong" },
          },
        }),
      );
    };
    try {
      await expect(
        sendFirefoxBridgeMessage({ type: "ping" }, { timeoutMs: 1000 }),
      ).resolves.toEqual({ ok: true, result: "pong" });
    } finally {
      window.postMessage = originalPost;
    }
    expect(posted).toHaveLength(1);
    expect(posted[0]).toMatchObject({
      source: "chatai-page-bridge",
      message: { type: "ping" },
    });
  });

  it("keeps the service worker awake while a request is pending", async () => {
    vi.useFakeTimers();
    const calls = [];
    let resolveRequest;
    const transport = new ChromeExtensionMcpTransport(EXT_URL, {
      keepaliveIntervalMs: 1000,
      sendMessage: (message) => {
        calls.push(message.type);
        if (message.type === "keepalive") return Promise.resolve({ ok: true });
        return new Promise((resolve) => {
          resolveRequest = resolve;
        });
      },
    });
    transport.onmessage = vi.fn();
    const pending = transport.send({ jsonrpc: "2.0", id: 1, method: "tools/call" });
    await vi.advanceTimersByTimeAsync(2500);
    expect(calls.filter((type) => type === "keepalive").length).toBe(2);
    resolveRequest({ ok: true, result: { content: [] } });
    await pending;
    await vi.advanceTimersByTimeAsync(3000);
    expect(calls.filter((type) => type === "keepalive").length).toBe(2);
  });
});
