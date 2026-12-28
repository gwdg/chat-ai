const PERSONA_REPO_OWNER = "gwdg";
const PERSONA_REPO_NAME = "chat-ai-personas";
const PERSONA_REPO_BRANCH = "main";

const CATALOG_TTL_MS = 6 * 60 * 60 * 1000;
const CATALOG_STORAGE_KEY = "chatai:persona-catalog:v1";

/**
 * A deployment can serve the persona library from a directory instead of the
 * GitHub repository. `vite.config.js` copies it into the bundle (and serves it
 * in development) and supplies the file list, so nothing leaves the deployment.
 */
const localPersonaBase = () =>
  String(import.meta.env.VITE_PERSONA_BASE_PATH || "").trim();

const localPersonaPaths = () => {
  const raw = import.meta.env.VITE_PERSONA_PATHS;
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(parsed)
      ? parsed.filter((entry) => typeof entry === "string" && entry)
      : [];
  } catch {
    return [];
  }
};

/** True when the deployment config names a local persona directory. */
export const isLocalPersonaSource = () => Boolean(localPersonaBase());


export const PERSONA_REPO = {
  owner: PERSONA_REPO_OWNER,
  name: PERSONA_REPO_NAME,
  branch: PERSONA_REPO_BRANCH,
};

export const PERSONA_MARKER_PATTERN =
  /\[\[PERSONA:([a-zA-Z0-9_./-]+\.json)\]\]/i;

export const PERSONA_LINK_PATTERN =
  /\(\/persona\/([a-zA-Z0-9_./-]+\.json)\)/i;

let catalogCache = null;
let catalogPromise = null;
const personaCache = new Map();

function readStoredCatalog() {
  try {
    const raw = sessionStorage.getItem(CATALOG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.personas)) return null;
    if (!parsed.timestamp || Date.now() - parsed.timestamp > CATALOG_TTL_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function storeCatalog(personas) {
  try {
    sessionStorage.setItem(
      CATALOG_STORAGE_KEY,
      JSON.stringify({ timestamp: Date.now(), personas }),
    );
  } catch {
    // Session storage can be unavailable (private mode, strict CSP).
  }
}

function titleFromPath(path) {
  const filename = String(path || "").split("/").pop() || "";
  return filename.replace(/\.json$/i, "").replace(/[-_]+/g, " ");
}

export function parsePersonaText(rawText) {
  const cleaned = String(rawText || "").replace(/,(\s*[}$])/g, "$1");
  return JSON.parse(cleaned);
}

export function getPersonaDownloadUrl(path) {
  const segments = String(path || "").split("/");
  if (
    segments.length === 0 ||
    segments.some(
      (segment) => !segment || segment === "." || segment === "..",
    )
  ) {
    throw new Error("Invalid persona path");
  }

  const encodedPath = segments.map((segment) => encodeURIComponent(segment));
  const base = localPersonaBase();
  if (base) {
    return `${base.replace(/\/+$/, "")}/${encodedPath.join("/")}`;
  }
  return `https://raw.githubusercontent.com/${PERSONA_REPO_OWNER}/${PERSONA_REPO_NAME}/${PERSONA_REPO_BRANCH}/${encodedPath.join("/")}`;
}

const isUnderscoreSegment = (value) => String(value || "").startsWith("_");

const COURSE_ASSET_PATTERN = /^courses\/[^/]+\/.+\.json$/i;

/**
 * JSON files below `courses/<id>/` belong to a course (skills, quiz), not to
 * the persona library. Only `courses/<id>.json` is a persona.
 */
export function isCourseAssetPath(path) {
  return COURSE_ASSET_PATTERN.test(String(path || ""));
}

/**
 * Whether a persona-library folder is hidden. Folders whose name starts with an
 * underscore are reserved for tests, drafts, and other non-persona content.
 */
export function isIgnoredPersonaFolder(name) {
  return isUnderscoreSegment(name);
}

/**
 * Whether a persona path lies inside a hidden folder, e.g. `_tests/foo.json` or
 * `writing/_drafts/foo.json`.
 */
// Project metadata files at the persona repository's root are not personas.
// Only root-level names are excluded: a nested package.json may belong to a
// category or course with its own content.
const PERSONA_METADATA_PATTERN =
  /^(?:package(?:-lock)?\.json|npm-shrinkwrap\.json|tsconfig(?:\.[^.]+)*\.json|jsconfig\.json)$/i;

export function isPersonaMetadataFileName(name) {
  return PERSONA_METADATA_PATTERN.test(String(name || ""));
}

export function isPersonaMetadataPath(path) {
  const normalized = String(path || "").replace(/^\/+/, "");
  return !normalized.includes("/") && isPersonaMetadataFileName(normalized);
}

export function isIgnoredPersonaPath(path) {
  return String(path || "")
    .split("/")
    .slice(0, -1)
    .some(isUnderscoreSegment);
}

export function personaEntryFromData(
  path,
  data,
  url = getPersonaDownloadUrl(path),
) {
  const course =
    data?.course && typeof data.course === "object"
      ? {
          id: String(data.course.id || titleFromPath(path)).trim(),
          title:
            String(data.course.title || data?.title || "").trim() ||
            titleFromPath(path),
        }
      : null;
  return {
    id: path,
    path,
    title: String(data?.title || "").trim() || titleFromPath(path),
    description: String(data?.subtitle || data?.description || "").trim(),
    category: path.includes("/") ? path.split("/").slice(0, -1).join("/") : "",
    url,
    course: course?.id ? course : null,
  };
}

export async function fetchPersona(path) {
  const url = getPersonaDownloadUrl(path);
  const response = await fetch(url, { cache: "force-cache" });
  if (!response.ok) {
    throw new Error(`Failed to load persona: ${response.status}`);
  }
  const data = parsePersonaText(await response.text());
  const entry = personaEntryFromData(path, data, url);
  personaCache.set(path, entry);
  return { entry, data };
}

export function getCachedPersona(path) {
  return personaCache.get(path) || null;
}

export async function loadPersona(path) {
  const cached = getCachedPersona(path);
  if (cached) return cached;
  const { entry } = await fetchPersona(path);
  return entry;
}

export async function loadPersonaCatalog({ force = false } = {}) {
  const local = isLocalPersonaSource();
  if (!force) {
    if (catalogCache && Date.now() - catalogCache.timestamp < CATALOG_TTL_MS) {
      return catalogCache.personas;
    }
    // The session copy belongs to the web catalog; a local directory is read
    // from the bundle and must not be replaced by a stale GitHub result.
    if (!local) {
      const stored = readStoredCatalog();
      if (stored) {
        catalogCache = stored;
        for (const persona of stored.personas) {
          personaCache.set(persona.path, persona);
        }
        return stored.personas;
      }
    }
  }

  if (catalogPromise) return catalogPromise;

  catalogPromise = (async () => {
    let paths = local ? localPersonaPaths() : null;
    if (!paths) {
      const treeResponse = await fetch(
        `https://api.github.com/repos/${PERSONA_REPO_OWNER}/${PERSONA_REPO_NAME}/git/trees/${PERSONA_REPO_BRANCH}?recursive=1`,
        { headers: { Accept: "application/vnd.github+json" } },
      );
      if (!treeResponse.ok) {
        throw new Error(`Failed to load persona catalog: ${treeResponse.status}`);
      }

      const tree = await treeResponse.json();
      paths = (tree?.tree || [])
        .filter(
          (item) =>
            item?.type === "blob" &&
            /\.json$/i.test(item.path || "") &&
            !String(item.path).startsWith(".github/") &&
            !isCourseAssetPath(item.path) &&
            !isIgnoredPersonaPath(item.path) &&
            !isPersonaMetadataPath(item.path),
        )
        .map((item) => item.path);
    }

    const personas = await Promise.all(
      paths.map(async (path) => {
        try {
          return await loadPersona(path);
        } catch {
          return personaEntryFromData(path, null);
        }
      }),
    );

    personas.sort((a, b) => a.title.localeCompare(b.title));

    catalogCache = { timestamp: Date.now(), personas };
    for (const persona of personas) {
      personaCache.set(persona.path, persona);
    }
    if (!local) storeCatalog(personas);
    return personas;
  })();

  try {
    return await catalogPromise;
  } finally {
    catalogPromise = null;
  }
}

export function hasPersonaStartLink(text) {
  return PERSONA_LINK_PATTERN.test(String(text || ""));
}

export function getPersonaMarkers(text) {
  const value = String(text || "");
  const pattern = new RegExp(PERSONA_MARKER_PATTERN.source, "gi");
  const markers = [];
  let match;
  while ((match = pattern.exec(value)) !== null) {
    if (!markers.includes(match[1])) markers.push(match[1]);
  }
  return markers;
}

export function stripPersonaMarkers(text) {
  return String(text || "")
    .replace(/\[\[PERSONA:[a-zA-Z0-9_./-]+\.json\]\]/gi, "")
    .replace(/\[\[PERSONA:?[a-zA-Z0-9_./-]*\]*$/i, "")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
}
