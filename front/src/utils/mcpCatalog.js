// Public MCP server catalog.
//
// The list is maintained in gwdg/chat-ai-personas under `_mcp_catalog/`, one
// JSON file per authentication kind. It is fetched from raw.githubusercontent
// (CORS-enabled) and cached in sessionStorage for six hours, like the persona
// catalog. Nothing here contacts the advertised MCP servers; only GitHub.

const REPO_OWNER = "gwdg";
const REPO_NAME = "chat-ai-personas";
const REPO_BRANCH = "main";
const CATALOG_DIR = "_mcp_catalog";

const CATALOG_TTL_MS = 6 * 60 * 60 * 1000;
const STORAGE_KEY = "chatai:mcp-catalog:v1";

/** One file per authentication kind, in presentation order. */
export const MCP_CATALOG_FILES = [
  { file: "no-login.json", auth: "none" },
  { file: "api-key.json", auth: "api-key" },
  { file: "token.json", auth: "token" },
  { file: "oauth.json", auth: "oauth" },
];

export const MCP_CATALOG_AUTH_KINDS = ["none", "api-key", "token", "oauth"];
export const MCP_CATALOG_CATEGORIES = ["research", "teaching", "development"];

const AUTH_KINDS = new Set(MCP_CATALOG_AUTH_KINDS);
const CATEGORIES = new Set(MCP_CATALOG_CATEGORIES);

export const MCP_CATALOG_SOURCE_URL = `https://github.com/${REPO_OWNER}/${REPO_NAME}/tree/${REPO_BRANCH}/${CATALOG_DIR}`;

let catalogCache = null;
let catalogPromise = null;

export function getMcpCatalogFileUrl(file, { cacheBust = false } = {}) {
  const suffix = cacheBust ? `?v=${Date.now()}` : "";
  return `https://raw.githubusercontent.com/${REPO_OWNER}/${REPO_NAME}/${REPO_BRANCH}/${CATALOG_DIR}/${file}${suffix}`;
}

/** Strict HTTPS check for catalog data; an MCP URL must not carry credentials. */
export function catalogHttpsUrl(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return "";
    if (url.username || url.password) return "";
    return url.toString();
  } catch {
    return "";
  }
}

/** Identity used for "is this server already configured". */
export function catalogUrlKey(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  try {
    return new URL(raw).toString();
  } catch {
    return raw;
  }
}

const text = (value) => (typeof value === "string" ? value.trim() : "");

function localized(value) {
  if (typeof value === "string") {
    return { en: value.trim(), de: "" };
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  const en = text(value.en);
  const de = text(value.de);
  if (!en && !de) return null;
  return { en: en || de, de: de || en };
}

/** The description in the current UI language, with English as fallback. */
export function getCatalogDescription(entry, language) {
  const value = entry?.description;
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  return text(
    language?.startsWith("de") ? value.de || value.en : value.en || value.de,
  );
}

export function getCatalogNote(entry, field, language) {
  const value = entry?.[field];
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object") return "";
  return text(
    language?.startsWith("de") ? value.de || value.en : value.en || value.de,
  );
}

function normalizeEntry(raw, { auth, file }) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const id = text(raw.id);
  const name = text(raw.name);
  const url = catalogHttpsUrl(raw.url);
  const description = localized(raw.description);
  const categories = Array.isArray(raw.categories)
    ? [...new Set(raw.categories.filter((category) => CATEGORIES.has(category)))]
    : [];
  if (!id || !name || !url || !description || categories.length === 0) return null;

  const authNote = localized(raw.authNote);
  const authHint = localized(raw.authHint);
  const authUrl = catalogHttpsUrl(raw.authUrl);
  const authValuePrefix = text(raw.authValuePrefix);
  const homepage = catalogHttpsUrl(raw.homepage);

  if ((auth === "api-key" || auth === "token") && (!authHint || !authUrl)) {
    return null;
  }
  if ((auth === "api-key" || auth === "token") && !authValuePrefix) {
    return null;
  }

  return {
    id,
    name,
    url,
    description,
    categories,
    auth,
    file,
    ...(homepage ? { homepage } : {}),
    ...(authNote ? { authNote } : {}),
    ...(authHint ? { authHint } : {}),
    ...(authUrl ? { authUrl } : {}),
    ...(authValuePrefix ? { authValuePrefix } : {}),
    ...(text(raw.verified) ? { verified: text(raw.verified) } : {}),
  };
}

export function parseCatalogFile(data, { auth, file }) {
  const servers = [];
  const errors = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { servers, errors: [`${file}: not a JSON object`] };
  }
  if (!AUTH_KINDS.has(auth)) {
    return { servers, errors: [`${file}: unknown auth kind "${auth}"`] };
  }
  if (data.version !== 1 || data.auth !== auth) {
    return { servers, errors: [`${file}: unexpected version or auth kind`] };
  }
  if (!Array.isArray(data.servers)) {
    return { servers, errors: [`${file}: servers is not an array`] };
  }

  for (const raw of data.servers) {
    const entry = normalizeEntry(raw, { auth, file });
    if (entry) servers.push(entry);
    else errors.push(`${file}: skipped an invalid server entry`);
  }
  return { servers, errors };
}

function readStoredCatalog() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.servers)) return null;
    // An empty catalog is not a useful cache entry: it is also what a
    // deployment looked like before the files were published, and hiding it for
    // six hours made the section impossible to recover without closing the tab.
    if (parsed.servers.length === 0) return null;
    if (!parsed.timestamp || Date.now() - parsed.timestamp > CATALOG_TTL_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function storeCatalog(servers, partial) {
  try {
    if (servers.length === 0) {
      sessionStorage.removeItem(STORAGE_KEY);
      return;
    }
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ timestamp: Date.now(), servers, partial }),
    );
  } catch {
    // Session storage can be unavailable (private mode, strict CSP).
  }
}

function mergeServers(files) {
  const seenUrls = new Set();
  const seenIds = new Set();
  const servers = [];
  for (const file of files) {
    for (const entry of file.servers) {
      const urlKey = catalogUrlKey(entry.url);
      if (!urlKey || seenUrls.has(urlKey) || seenIds.has(entry.id)) continue;
      seenUrls.add(urlKey);
      seenIds.add(entry.id);
      servers.push(entry);
    }
  }
  return servers;
}

async function fetchCatalog(fetchImpl) {
  const results = await Promise.allSettled(
    MCP_CATALOG_FILES.map(async (spec) => {
      const response = await fetchImpl(getMcpCatalogFileUrl(spec.file), {
        cache: "no-store",
      });
      if (response.status === 404) return { ...spec, servers: [], errors: [] };
      if (!response.ok) {
        throw new Error(`${spec.file}: HTTP ${response.status}`);
      }
      const data = await response.json();
      return { ...spec, ...parseCatalogFile(data, spec) };
    }),
  );

  const files = [];
  const errors = [];
  for (const result of results) {
    if (result.status === "fulfilled") {
      files.push(result.value);
      errors.push(...result.value.errors);
    } else {
      errors.push(String(result.reason?.message || result.reason));
    }
  }

  const servers = mergeServers(files);
  if (servers.length === 0 && errors.length > 0) {
    throw new Error(errors[0]);
  }
  return { servers, errors };
}

/**
 * Loads the catalog from GitHub. Rejects only when nothing could be read and no
 * entry is available; a partial failure still returns the entries that loaded.
 */
export async function loadMcpServerCatalog({
  force = false,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!force) {
    if (
      catalogCache?.servers?.length &&
      Date.now() - catalogCache.timestamp < CATALOG_TTL_MS
    ) {
      return { ...catalogCache, errors: [], stale: false };
    }
    const stored = readStoredCatalog();
    if (stored?.servers?.length) {
      catalogCache = stored;
      return { ...stored, errors: [], stale: false };
    }
  }

  if (catalogPromise) return catalogPromise;

  catalogPromise = (async () => {
    try {
      const { servers, errors } = await fetchCatalog(fetchImpl);
      catalogCache =
        servers.length > 0
          ? { timestamp: Date.now(), servers, partial: errors.length > 0 }
          : null;
      storeCatalog(servers, errors.length > 0);
      return { servers, errors, partial: errors.length > 0, stale: false };
    } catch (error) {
      // A stale answer is better than hiding the whole section.
      const stored = catalogCache || readStoredCatalog();
      if (stored?.servers?.length) {
        return {
          servers: stored.servers,
          errors: [String(error?.message || error)],
          partial: true,
          stale: true,
        };
      }
      throw error;
    }
  })();

  try {
    return await catalogPromise;
  } finally {
    catalogPromise = null;
  }
}

/** Whether a configured server already uses this catalog entry's URL. */
export function isCatalogEntryAdded(servers, entry) {
  const urlKey = catalogUrlKey(entry?.url);
  if (!urlKey) return false;
  return (servers || []).some(
    (server) => catalogUrlKey(server?.url) === urlKey,
  );
}

/** Test helper: drops module and session state. */
export function resetMcpCatalogCache() {
  catalogCache = null;
  catalogPromise = null;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
