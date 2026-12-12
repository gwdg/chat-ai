import { arcanaDisplayName, arcanasProvider } from "../workspace/arcanas";
import { arcanaShareRefsFromPersona } from "./arcanaShareLink";

const text = (value) => String(value ?? "").trim();

/** Every Arcana a course persona links, deduplicated by collection. */
export function courseArcanaRefs(course) {
  const persona = course?.persona;
  const refs = [
    ...arcanaShareRefsFromPersona(persona?.arcana),
    ...arcanaShareRefsFromPersona(persona?.arcana_shares),
    ...arcanaShareRefsFromPersona(persona?.arcana_share),
  ];
  const seen = new Set();
  return refs.filter((ref) => {
    if (seen.has(ref.collection)) return false;
    seen.add(ref.collection);
    return true;
  });
}

/**
 * The tags a skill can be matched against. The topic key is the primary tag
 * (the C course tags its slides by topic); an optional `tags` list on the skill
 * adds finer links, and the concept words are a last fallback.
 */
export function skillMaterialTags(skill) {
  const tags = new Set();
  const add = (value) => {
    const normalized = text(value)
      .toLowerCase()
      .replace(/[^a-z0-9äöüß]+/gi, "-")
      .replace(/^-+|-+$/g, "");
    if (normalized) tags.add(normalized);
  };
  add(skill?.topicKey);
  for (const tag of skill?.tags || []) add(tag);
  for (const word of text(skill?.concept).split(/[^\p{L}\p{N}]+/u)) {
    if (word.length >= 4) add(word);
  }
  return [...tags];
}

/** True when a file's tags point at the skill's topic/concept. */
export function materialMatchesSkill(file, skill) {
  const wanted = new Set(skillMaterialTags(skill));
  if (!wanted.size) return false;
  for (const tag of file?.tags || []) {
    const normalized = text(tag)
      .toLowerCase()
      .replace(/[^a-z0-9äöüß]+/gi, "-")
      .replace(/^-+|-+$/g, "");
    if (!normalized) continue;
    if (wanted.has(normalized)) return true;
    for (const value of wanted) {
      if (normalized.includes(value) || value.includes(normalized)) return true;
    }
  }
  return false;
}

/**
 * Flat list of the course's material files, with their collection and tags.
 * A missing collection is skipped; the caller shows its own empty state.
 */
export async function loadCourseMaterialFiles(course) {
  const refs = courseArcanaRefs(course);
  if (!refs.length) return [];
  const provider = arcanasProvider();
  const collections = await provider.listCollections();
  const files = [];
  for (const ref of refs) {
    const collection = collections.find(
      (row) => row.collection === ref.collection,
    );
    if (!collection) continue;
    try {
      const rows = await provider.listFiles(arcanaDisplayName(collection), {
        includeTags: true,
      });
      for (const file of rows) {
        files.push({
          ...file,
          collection: ref.collection,
          collectionName: collection.name || ref.name || ref.collection,
        });
      }
    } catch {
      // One unavailable collection must not hide the others.
    }
  }
  return files;
}
