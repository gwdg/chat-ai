import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isSaiaRagAvailable, saiaRagBaseUrl, saiaRagHealthUrl, saiaRagMcpUrl } from "../saiaRag";

beforeEach(() => {
  vi.stubEnv("VITE_BACKEND_ENDPOINT", "http://localhost:10000/public/v1/");
  vi.stubEnv("VITE_SAIA_RAG_ENDPOINT", "");
  vi.stubEnv("VITE_API_KEY", "");
  vi.stubEnv("VITE_FAKE_AUTH_HEADERS", "");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("saia-rag URLs", () => {
  it("defaults to the GWDG deployment's Arcana MCP endpoint", () => {
    expect(saiaRagBaseUrl()).toBe("https://chat-ai.academiccloud.de/arcanas2/rag");
    expect(saiaRagMcpUrl()).toBe("https://chat-ai.academiccloud.de/arcanas2/rag/mcp");
    expect(saiaRagHealthUrl()).toBe("https://chat-ai.academiccloud.de/arcanas2/rag/health");
  });

  it("takes a deployment's own base from `saiaRagEndpoint`", () => {
    vi.stubEnv("VITE_SAIA_RAG_ENDPOINT", "http://127.0.0.1:8096/mcp/saia-rag/");

    expect(saiaRagBaseUrl()).toBe("http://127.0.0.1:8096/mcp/saia-rag");
    expect(saiaRagMcpUrl()).toBe("http://127.0.0.1:8096/mcp/saia-rag/mcp");
    expect(saiaRagHealthUrl()).toBe("http://127.0.0.1:8096/mcp/saia-rag/health");
  });

  it("accepts the MCP URL itself as the setting", () => {
    vi.stubEnv("VITE_SAIA_RAG_ENDPOINT", "https://example.org/rag/mcp");

    expect(saiaRagBaseUrl()).toBe("https://example.org/rag");
    expect(saiaRagMcpUrl()).toBe("https://example.org/rag/mcp");
    expect(saiaRagHealthUrl()).toBe("https://example.org/rag/health");
  });
});

describe("isSaiaRagAvailable", () => {
  it("probes the deployment's health route with the caller's identity", async () => {
    vi.stubEnv("VITE_SAIA_RAG_ENDPOINT", "http://127.0.0.1:8096/mcp/saia-rag");
    vi.stubEnv("VITE_API_KEY", "local-dev-key");
    vi.stubEnv("VITE_FAKE_AUTH_HEADERS", JSON.stringify({ "x-auth-claim-uid": "alice" }));
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: "alive" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(isSaiaRagAvailable()).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledWith(
      "http://127.0.0.1:8096/mcp/saia-rag/health",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer local-dev-key", "x-auth-claim-uid": "alice" },
        cache: "no-store",
      }),
    );
  });

  it("requires the service's alive answer", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "starting" }), { status: 200 })),
    );

    await expect(isSaiaRagAvailable()).resolves.toBe(false);
  });

  it("treats a non-JSON answer as unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("<html>gateway</html>", { status: 200 })),
    );

    await expect(isSaiaRagAvailable()).resolves.toBe(false);
  });

  it("treats 404 (no route in front of the engine) as unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));

    await expect(isSaiaRagAvailable()).resolves.toBe(false);
  });

  it("treats 503 (no registered instance) as unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "No instance available for service 'saia-rag'." }), {
          status: 503,
        }),
      ),
    );

    await expect(isSaiaRagAvailable()).resolves.toBe(false);
  });

  it("treats a refused request as unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(isSaiaRagAvailable()).resolves.toBe(false);
  });

  it("still counts a slow hop as available, well past five seconds", async () => {
    // The registry can spend three of its 5 s connect timeouts on an instance's
    // tunnels before the request reaches a service that answers instantly, so a
    // five-second deadline reported a healthy service as absent (measured
    // 11.9-15.0 s on the local stack).
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () => resolve(new Response(JSON.stringify({ status: "alive" }), { status: 200 })),
              15_000,
            );
          }),
      ),
    );

    const pending = isSaiaRagAvailable();
    await vi.advanceTimersByTimeAsync(15_000);

    await expect(pending).resolves.toBe(true);
  });

  it("gives up on a hanging engine after the timeout", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );

    const pending = isSaiaRagAvailable({ timeoutMs: 50 });
    await vi.advanceTimersByTimeAsync(50);

    await expect(pending).resolves.toBe(false);
  });
});
