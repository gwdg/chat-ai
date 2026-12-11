import { createHash } from "node:crypto";
import { createServer } from "node:http";

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  createMcpOAuthProvider,
  finishMcpOAuth,
  hasMcpOAuth,
  inspectMcpOAuth,
  mcpOAuthStatus,
  clearMcpOAuth,
  mcpOAuthRedirectUrl,
  startMcpOAuth,
} from "../mcpOAuth";

let server;
let base;
let challenge = "";

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "*");
}

function json(res, status, body) {
  cors(res);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => resolve(body));
  });
}

beforeAll(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url, base);

    if (url.pathname === "/.well-known/oauth-protected-resource/mcp") {
      return json(res, 200, {
        resource: `${base}/mcp`,
        authorization_servers: [base],
        scopes_supported: ["mcp"],
      });
    }
    if (url.pathname === "/.well-known/oauth-authorization-server") {
      return json(res, 200, {
        issuer: base,
        authorization_endpoint: `${base}/authorize`,
        token_endpoint: `${base}/token`,
        registration_endpoint: `${base}/register`,
        response_types_supported: ["code"],
        grant_types_supported: ["authorization_code", "refresh_token"],
        code_challenge_methods_supported: ["S256"],
        token_endpoint_auth_methods_supported: ["none"],
      });
    }
    if (url.pathname === "/register" && req.method === "POST") {
      return json(res, 201, {
        client_id: "test-client",
        redirect_uris: [mcpOAuthRedirectUrl()],
        token_endpoint_auth_method: "none",
      });
    }
    if (url.pathname === "/token" && req.method === "POST") {
      const params = new URLSearchParams(await readBody(req));
      const verifier = params.get("code_verifier") || "";
      const digest = createHash("sha256").update(verifier).digest("base64url");
      if (params.get("grant_type") !== "authorization_code" || digest !== challenge) {
        return json(res, 400, { error: "invalid_grant" });
      }
      return json(res, 200, {
        access_token: "test-access-token",
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: "test-refresh-token",
      });
    }

    if (url.pathname === "/mcp") {
      if (req.method === "GET") {
        cors(res);
        res.writeHead(405);
        res.end();
        return;
      }
      const body = JSON.parse((await readBody(req)) || "{}");
      if (!req.headers.authorization) {
        cors(res);
        res.writeHead(401, {
          "WWW-Authenticate": `Bearer resource_metadata="${base}/.well-known/oauth-protected-resource/mcp"`,
          "Content-Type": "application/json",
        });
        res.end("{}");
        return;
      }
      if (body.method === "initialize") {
        // Capture the PKCE challenge from the authorization URL in the test.
        return json(res, 200, {
          jsonrpc: "2.0",
          id: body.id,
          result: {
            protocolVersion: "2025-06-18",
            capabilities: { tools: {} },
            serverInfo: { name: "Test MCP", version: "1.0.0" },
          },
        });
      }
      if (body.method === "notifications/initialized") {
        cors(res);
        res.writeHead(202);
        res.end();
        return;
      }
      if (body.method === "tools/list") {
        return json(res, 200, {
          jsonrpc: "2.0",
          id: body.id,
          result: {
            tools: [{ name: "ping", description: "Ping", inputSchema: { type: "object" } }],
          },
        });
      }
      return json(res, 200, { jsonrpc: "2.0", id: body.id, result: {} });
    }

    cors(res);
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end("{}");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
  clearMcpOAuth(`${base}/mcp`);
  challenge = "";
});

describe("MCP OAuth flow", () => {
  it("registers, redirects, exchanges the code and reuses the token", async () => {
    const redirects = [];
    const started = await startMcpOAuth(
      { url: `${base}/mcp`, authMode: "oauth" },
      {
        onRedirect: (url) => {
          challenge = url.searchParams.get("code_challenge") || "";
          redirects.push(url);
        },
      },
    );

    expect(started.status).toBe("redirect");
    expect(redirects).toHaveLength(1);
    expect(redirects[0].searchParams.get("code_challenge_method")).toBe("S256");
    const state = redirects[0].searchParams.get("state");
    expect(state).toBeTruthy();

    const finished = await finishMcpOAuth(
      { url: `${base}/mcp`, authMode: "oauth" },
      { code: "test-code", state },
    );
    expect(finished.name).toBe("Test MCP");
    expect(finished.toolCount).toBe(1);
    expect(hasMcpOAuth(`${base}/mcp`)).toBe(true);
    expect(mcpOAuthStatus(`${base}/mcp`).connected).toBe(true);

    const again = await startMcpOAuth(
      { url: `${base}/mcp`, authMode: "oauth" },
      {
        onRedirect: () => {
          throw new Error("must not redirect with a stored token");
        },
      },
    );
    expect(again.status).toBe("connected");
  });

  it("reads the advertised OAuth provider without registering a client", async () => {
    const info = await inspectMcpOAuth({ url: `${base}/mcp` });
    expect(info).toMatchObject({
      issuer: base,
      registration: true,
      scopes: ["mcp"],
    });
  });

  it("rejects a callback whose state does not match", async () => {
    await expect(
      finishMcpOAuth(
        { url: `${base}/mcp`, authMode: "oauth" },
        { code: "test-code", state: "wrong" },
      ),
    ).rejects.toMatchObject({ code: "OAUTH_STATE_MISMATCH" });
  });

  it("stores client, state and verifier per server URL", () => {
    const provider = createMcpOAuthProvider(`${base}/mcp`);
    const state = provider.state();
    provider.saveCodeVerifier("verifier-value");
    provider.saveClientInformation({ client_id: "client-value" });
    provider.saveTokens({ access_token: "token-value", token_type: "Bearer" });

    expect(provider.codeVerifier()).toBe("verifier-value");
    expect(provider.clientInformation()).toEqual({ client_id: "client-value" });
    expect(provider.tokens()).toEqual({
      access_token: "token-value",
      token_type: "Bearer",
    });
    expect(state).toBeTruthy();
    expect(hasMcpOAuth(`${base}/mcp`)).toBe(true);

    provider.invalidateCredentials("tokens");
    expect(provider.tokens()).toBeUndefined();
    expect(provider.clientInformation()).toEqual({ client_id: "client-value" });

    clearMcpOAuth(`${base}/mcp`);
    expect(hasMcpOAuth(`${base}/mcp`)).toBe(false);
  });
});
