import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  catalogHttpsUrl,
  getCatalogDescription,
  isCatalogEntryAdded,
  loadMcpServerCatalog,
  parseCatalogFile,
  resetMcpCatalogCache,
} from "../mcpCatalog";

const server = (id, url, categories = ["research"]) => ({
  id,
  name: id,
  url,
  description: { en: `${id} in English`, de: `${id} auf Deutsch` },
  categories,
});

const catalogFile = (auth, servers) => ({
  version: 1,
  auth,
  updated: "2026-12-06",
  servers,
});

const FILES = {
  "no-login.json": catalogFile("none", [
    server("wolfram", "https://agenttools.wolfram.com/mcp", [
      "research",
      "teaching",
    ]),
    server("deepwiki", "https://mcp.deepwiki.com/mcp"),
  ]),
  "api-key.json": catalogFile("api-key", [
    {
      ...server("alpha", "https://mcp.alphavantage.co/mcp"),
      authHint: { en: "Get a key", de: "Key erstellen" },
      authUrl: "https://www.alphavantage.co/support/#api-key",
      authValuePrefix: "Bearer ",
    },
  ]),
  "token.json": catalogFile("token", [
    {
      ...server("github", "https://api.githubcopilot.com/mcp/"),
      authHint: { en: "Get a token", de: "Token erstellen" },
      authUrl: "https://github.com/settings/tokens",
      authValuePrefix: "Bearer ",
    },
  ]),
  "oauth.json": catalogFile("oauth", [
    server("notion", "https://mcp.notion.com/mcp", ["teaching"]),
  ]),
};

function mockFetch(files = FILES) {
  return vi.fn(async (url) => {
    const name = String(url).split("/").pop().split("?")[0];
    const data = files[name];
    if (data === undefined) {
      return new Response("", { status: 404 });
    }
    if (data instanceof Error) throw data;
    if (data.status) return new Response("", { status: data.status });
    return new Response(JSON.stringify(data), { status: 200 });
  });
}

beforeEach(() => {
  resetMcpCatalogCache();
  sessionStorage.clear();
});

describe("mcpCatalog parsing", () => {
  it("keeps valid entries and assigns the file's auth kind", () => {
    const result = parseCatalogFile(FILES["no-login.json"], {
      auth: "none",
      file: "no-login.json",
    });
    expect(result.errors).toEqual([]);
    expect(result.servers).toHaveLength(2);
    expect(result.servers[0]).toMatchObject({
      id: "wolfram",
      auth: "none",
      file: "no-login.json",
    });
  });

  it("drops entries with an insecure URL, no description or no category", () => {
    const data = catalogFile("none", [
      server("plain", "http://example.org/mcp"),
      { id: "nodesc", name: "No description", url: "https://example.org/mcp" },
      { ...server("nocat", "https://example.org/other"), categories: [] },
      server("okay", "https://example.org/okay"),
    ]);
    const result = parseCatalogFile(data, { auth: "none", file: "x.json" });
    expect(result.servers.map((entry) => entry.id)).toEqual(["okay"]);
    expect(result.errors).toHaveLength(3);
  });

  it("requires the auth metadata for api-key and token entries", () => {
    const data = catalogFile("api-key", [
      server("missing-hint", "https://example.org/mcp"),
    ]);
    const result = parseCatalogFile(data, {
      auth: "api-key",
      file: "api-key.json",
    });
    expect(result.servers).toEqual([]);
    expect(result.errors).toHaveLength(1);
  });

  it("rejects a file whose auth kind does not match", () => {
    const result = parseCatalogFile(FILES["token.json"], {
      auth: "oauth",
      file: "oauth.json",
    });
    expect(result.servers).toEqual([]);
    expect(result.errors).toHaveLength(1);
  });

  it("only accepts absolute https URLs without credentials", () => {
    expect(catalogHttpsUrl("https://example.org/mcp")).toBe(
      "https://example.org/mcp",
    );
    expect(catalogHttpsUrl("http://example.org/mcp")).toBe("");
    expect(catalogHttpsUrl("https://user:pass@example.org/mcp")).toBe("");
    expect(catalogHttpsUrl("not a url")).toBe("");
  });

  it("picks the description for the UI language", () => {
    const entry = server("wolfram", "https://example.org/mcp");
    expect(getCatalogDescription(entry, "de")).toBe("wolfram auf Deutsch");
    expect(getCatalogDescription(entry, "en")).toBe("wolfram in English");
    expect(getCatalogDescription(entry, "fr")).toBe("wolfram in English");
  });
});

describe("loadMcpServerCatalog", () => {
  it("merges the four files and caches the result", async () => {
    const fetchMock = mockFetch();
    const first = await loadMcpServerCatalog({ fetchImpl: fetchMock });

    expect(first.servers.map((entry) => entry.id)).toEqual([
      "wolfram",
      "deepwiki",
      "alpha",
      "github",
      "notion",
    ]);
    expect(first.partial).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(4);

    const second = await loadMcpServerCatalog({ fetchImpl: fetchMock });
    expect(second.servers).toHaveLength(5);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("bypasses the cache on an explicit reload", async () => {
    const fetchMock = mockFetch();
    await loadMcpServerCatalog({ fetchImpl: fetchMock });
    await loadMcpServerCatalog({ fetchImpl: fetchMock, force: true });
    expect(fetchMock).toHaveBeenCalledTimes(8);
  });

  it("keeps the other files when one request fails", async () => {
    const files = {
      ...FILES,
      "token.json": { status: 500 },
    };
    const fetchMock = mockFetch(files);
    const result = await loadMcpServerCatalog({ fetchImpl: fetchMock });

    expect(result.partial).toBe(true);
    expect(result.servers.map((entry) => entry.id)).not.toContain("github");
    expect(result.servers).toHaveLength(4);
    expect(result.errors[0]).toContain("token.json");
  });

  it("treats a missing file as empty rather than as an error", async () => {
    const files = { ...FILES };
    delete files["api-key.json"];
    const fetchMock = mockFetch(files);
    const result = await loadMcpServerCatalog({ fetchImpl: fetchMock });

    expect(result.servers.map((entry) => entry.id)).not.toContain("alpha");
    expect(result.partial).toBe(false);
  });

  it("does not cache an empty catalog", async () => {
    const empty = mockFetch({});
    const first = await loadMcpServerCatalog({ fetchImpl: empty });
    expect(first.servers).toEqual([]);

    const fetchMock = mockFetch();
    const second = await loadMcpServerCatalog({ fetchImpl: fetchMock });
    expect(second.servers).toHaveLength(5);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("rejects when nothing could be read and nothing is cached", async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error("offline");
    });
    await expect(
      loadMcpServerCatalog({ fetchImpl: fetchMock }),
    ).rejects.toThrow("offline");
  });

  it("falls back to the cached list when a reload fails", async () => {
    const fetchMock = mockFetch();
    await loadMcpServerCatalog({ fetchImpl: fetchMock });

    const offline = vi.fn(async () => {
      throw new Error("offline");
    });
    const result = await loadMcpServerCatalog({
      fetchImpl: offline,
      force: true,
    });
    expect(result.stale).toBe(true);
    expect(result.servers).toHaveLength(5);
    expect(result.partial).toBe(true);
  });

  it("deduplicates the same URL across files", async () => {
    const files = {
      ...FILES,
      "no-login.json": catalogFile("none", [
        server("wolfram", "https://agenttools.wolfram.com/mcp"),
      ]),
      "api-key.json": catalogFile("api-key", [
        {
          ...server("wolfram-copy", "https://agenttools.wolfram.com/mcp"),
          authHint: { en: "Get a key", de: "Key erstellen" },
          authUrl: "https://example.org/key",
          authValuePrefix: "Bearer ",
        },
      ]),
    };
    const fetchMock = mockFetch(files);
    const result = await loadMcpServerCatalog({ fetchImpl: fetchMock });
    expect(result.servers.map((entry) => entry.id)).toEqual([
      "wolfram",
      "github",
      "notion",
    ]);
  });
});

describe("isCatalogEntryAdded", () => {
  it("matches by URL, not by name", () => {
    const entry = server("wolfram", "https://agenttools.wolfram.com/mcp");
    expect(
      isCatalogEntryAdded(
        [{ url: "https://agenttools.wolfram.com/mcp" }],
        entry,
      ),
    ).toBe(true);
    expect(
      isCatalogEntryAdded([{ url: "https://example.org/mcp" }], entry),
    ).toBe(false);
    expect(isCatalogEntryAdded([], entry)).toBe(false);
  });
});
