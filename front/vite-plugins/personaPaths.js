import fs from "node:fs";
import path from "node:path";

const PERSONA_IGNORED_DIRS = new Set([".git", ".github", "node_modules"]);
const COURSE_ASSET_PATTERN = /^courses\/[^/]+\/.+\.json$/i;
const PERSONA_METADATA_PATTERN =
  /(?:^|\/)(?:package(?:-lock)?|npm-shrinkwrap)\.json$/i;

/** Package-manager metadata is not a persona definition. */
export const isPersonaMetadataPath = (relPath) =>
  PERSONA_METADATA_PATTERN.test(String(relPath || ""));

export const walkPersonaFiles = (directory, base = directory) =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (
      PERSONA_IGNORED_DIRS.has(entry.name) ||
      entry.name.startsWith("_")
    ) {
      return [];
    }
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) return walkPersonaFiles(full, base);
    const rel = path.relative(base, full).split(path.sep).join("/");
    return isPersonaMetadataPath(rel) ? [] : [rel];
  });

/** Persona JSON files, using the same rules as the catalog's web branch. */
export const personaJsonPaths = (directory) =>
  walkPersonaFiles(directory)
    .filter((rel) => /\.json$/i.test(rel) && !COURSE_ASSET_PATTERN.test(rel))
    .sort((a, b) => a.localeCompare(b));

/**
 * Course JSON files. A course repository keeps one definition per course at
 * its root (`<course-id>.json`); the JSON files below `<course-id>/` are the
 * course's datasets and are loaded by the course, not listed as courses.
 */
export const courseJsonPaths = (directory) =>
  walkPersonaFiles(directory)
    .filter((rel) => /^[^/]+\.json$/i.test(rel))
    .sort((a, b) => a.localeCompare(b));
