// A share link wires a new chat to one SAIA document collection.
//
// The link opens the chat's Arcana Tools list (`/chat?arcana-tools=<owner>/<name>`),
// the read-only tools this app runs itself, not the deprecated single Arcana id
// the server-side gateway used. `<owner>/<name>` is the "Arcana ID" people read
// in the manager and the form the saia-rag tools take; the older
// `<owner>__<name>` storage spelling is still read on the way in.
//
// The reference is not a grant: the service still checks the caller's role, so
// the owner has to share the collection with every recipient in the Arcana
// manager's Share tab.

export const ARCANA_SHARE_PARAM = "arcana_share";
/** The access-link parameter, `<owner>/<name>` (`?arcana-tools=alice/papers`). */
export const ARCANA_LINK_PARAM = "arcana-tools";
/**
 * The parameter the link used before it wrote Arcana Tools, still read so an
 * older link keeps working. It named the same collection.
 */
export const ARCANA_LEGACY_LINK_PARAM = "arcana";

/** The longest reference the service could hand out, with room to spare. */
const MAX_REF_LENGTH = 320;

export type ArcanaShareRef = {
  /** The reference form `<owner>/<name>`; this is what the tools take. */
  collection: string;
  /** The collection name without the owner prefix. */
  name: string;
  owner: string;
  /**
   * A short note the user writes for the agent, telling it what the collection
   * is good for. `list_arcanas` returns it so the model can pick a collection.
   */
  description?: string;
};

/** How long a binding description may get before it is clipped. */
const MAX_DESCRIPTION_LENGTH = 280;

const cleanText = (value: unknown, max: number): string => {
  if (typeof value !== "string") return "";
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

/** Read one stored binding object (`{collection, name?, description?}`). */
function refFromStored(value: unknown): ArcanaShareRef | null {
  if (!value || typeof value !== "object") return null;
  const stored = value as Record<string, unknown>;
  const ref = parseArcanaShareRef(stored.collection);
  if (!ref) return null;
  const name = cleanText(stored.name, 120) || ref.name;
  const description = cleanText(stored.description, MAX_DESCRIPTION_LENGTH);
  return description ? { ...ref, name, description } : { ...ref, name };
}

/**
 * Read a collection reference out of a link, a stored setting or an import.
 *
 * `alice/papers` is the form this app stores and both the link and the
 * saia-rag tools use. The older storage spelling `alice__papers` is still
 * accepted, because chats and settings written before the form changed carry
 * it, and it is normalised to the slash form here. `/` can appear in neither
 * part, and the service splits the legacy spelling at its first `__`, so an
 * owner that carries one itself could never be addressed back. Anything that
 * cannot be a reference (empty parts, a second slash, control characters,
 * over-long text) is refused rather than turned into a request.
 */
export function parseArcanaShareRef(raw: unknown): ArcanaShareRef | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || value.length > MAX_REF_LENGTH) return null;
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  if (value.includes("\\")) return null;
  let owner: string;
  let name: string;
  if (value.includes("/")) {
    const at = value.indexOf("/");
    owner = value.slice(0, at);
    name = value.slice(at + 1);
    if (name.includes("/")) return null;
  } else {
    const at = value.indexOf("__");
    if (at < 0) return null;
    owner = value.slice(0, at);
    name = value.slice(at + 2);
  }
  if (!owner || !name || owner.includes("__")) return null;
  return { collection: `${owner}/${name}`, name, owner };
}

/** The Arcana ID people read and type: `<owner>/<name>`. */
export function arcanaRefId(ref: ArcanaShareRef): string {
  return `${ref.owner}/${ref.name}`;
}

/**
 * The absolute link that opens a new chat on `collection`.
 *
 * The chat reads the collection through its Arcana Tools list, which is what
 * `?arcana-tools=` appends on load.
 */
export function buildArcanaShareLink(
  collection: unknown,
  origin: string = typeof window === "undefined" ? "" : window.location.origin,
): string {
  const ref = parseArcanaShareRef(collection);
  const base = String(origin || "").replace(/\/+$/, "");
  if (!ref || !base) return "";
  // No `model` parameter: the recipient keeps their own default model, and the
  // chat is a normal one apart from the collection it is bound to.
  const id = `${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.name)}`;
  return `${base}/chat?${ARCANA_LINK_PARAM}=${id}&enable_tools=true`;
}

/**
 * Every collection this chat can read, deduplicated by storage name.
 *
 * `settings.arcana_shares` is the list the chat owns, the user edits, and an
 * access link appends to; `settings.arcana_share` is the single binding an
 * older link writes and is still accepted, so a chat linked before the list
 * existed keeps working. A description on either representation survives the
 * merge.
 */
export function arcanaSharesFromSettings(
  settings: any,
): ArcanaShareRef[] {
  const shares: ArcanaShareRef[] = [];
  const byCollection = new Map<string, ArcanaShareRef>();
  const add = (ref: ArcanaShareRef | null) => {
    if (!ref) return;
    const existing = byCollection.get(ref.collection);
    if (existing) {
      if (!existing.description && ref.description) {
        existing.description = ref.description;
      }
      return;
    }
    byCollection.set(ref.collection, ref);
    shares.push(ref);
  };
  const stored = settings?.arcana_shares;
  if (Array.isArray(stored)) {
    for (const value of stored) add(refFromStored(value));
  }
  add(refFromStored(settings?.arcana_share));
  // The old single `settings.arcana.id` is not a read binding: it belongs to the
  // server-side gateway, which runs its own tools. Turning it into app-side
  // Arcana Tools made `search_arcana` fail against collections the gateway owns.
  return shares;
}

/** The first collection binding of a conversation, or `null` when it has none. */
export function arcanaShareFromSettings(settings: any): ArcanaShareRef | null {
  return arcanaSharesFromSettings(settings)[0] ?? null;
}

/**
 * The collection references a persona names in its `arcana` field.
 *
 * A persona is a normal chat with a knowledge base, so its `arcana` block is
 * the same binding a share link writes, not the retired single `arcana.id` the
 * server-side gateway reads. The accepted shapes are the ones a persona author
 * is likely to write: a reference string, `{id}` (the older persona format),
 * `{collection}`, `{owner,name}`, or an array of those under `arcana` (also as
 * `shares`, `collections` or `arcanas`). Anything that cannot be a collection
 * reference is ignored rather than turned into a request.
 */
export function arcanaShareRefsFromPersona(arcana: unknown): ArcanaShareRef[] {
  const looseRef = (value: unknown): ArcanaShareRef | null => {
    if (typeof value === "string") return parseArcanaShareRef(value);
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return null;
    }
    const stored = value as Record<string, unknown>;
    const reference =
      stored.collection ??
      stored.id ??
      (typeof stored.owner === "string" && typeof stored.name === "string"
        ? `${stored.owner}/${stored.name}`
        : undefined);
    const ref = parseArcanaShareRef(reference);
    if (!ref) return null;
    const name = cleanText(stored.name, 120) || ref.name;
    const description = cleanText(stored.description, MAX_DESCRIPTION_LENGTH);
    return description ? { ...ref, name, description } : { ...ref, name };
  };

  const source =
    arcana && typeof arcana === "object" && !Array.isArray(arcana)
      ? ((arcana as Record<string, unknown>).shares ??
        (arcana as Record<string, unknown>).collections ??
        (arcana as Record<string, unknown>).arcanas ??
        arcana)
      : arcana;
  const values = Array.isArray(source) ? source : [source];
  const seen = new Set<string>();
  const refs: ArcanaShareRef[] = [];
  for (const value of values) {
    const ref = looseRef(value);
    if (!ref || seen.has(ref.collection)) continue;
    seen.add(ref.collection);
    refs.push(ref);
  }
  return refs;
}

/**
 * The `/arcana/:collection` path segment for a collection reference.
 *
 * The reference's `/` is written as the storage separator `__`, never as the
 * percent-encoded `%2F`. Apache keeps `AllowEncodedSlashes off` by default and
 * answers every URL that carries an encoded slash with a bare 404, so a reload
 * of `/arcana/alice%2Fpapers` never reached the app; `alice__papers` does.
 * The route still reads the encoded form, so links from before the change work.
 */
export function arcanaPageSegment(collection: unknown): string {
  const ref = parseArcanaShareRef(collection);
  return ref ? encodeURIComponent(`${ref.owner}__${ref.name}`) : "";
}

/**
 * The in-app page of one collection binding.
 *
 * The route accepts both the readable `owner/name` reference and the older
 * `owner__name` spelling, so the link does not need the provider's collection
 * list.
 */
export function arcanaPageHref(collection: unknown): string {
  const segment = arcanaPageSegment(collection);
  return segment ? `/arcana/${segment}` : "";
}
