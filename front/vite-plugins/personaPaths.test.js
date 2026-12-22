import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  courseJsonPaths,
  isPersonaMetadataPath,
  personaJsonPaths,
  walkPersonaFiles,
} from "./personaPaths.js";

const roots = [];

const scratch = (files) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "chat-ai-personas-"));
  roots.push(root);
  for (const rel of files) {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "{}");
  }
  return root;
};

afterEach(() => {
  for (const root of roots.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

describe("persona directory paths", () => {
  it("recognizes package metadata files at any depth", () => {
    expect(isPersonaMetadataPath("package.json")).toBe(true);
    expect(isPersonaMetadataPath("package-lock.json")).toBe(true);
    expect(isPersonaMetadataPath("npm-shrinkwrap.json")).toBe(true);
    expect(isPersonaMetadataPath("writing/package.json")).toBe(true);
    expect(isPersonaMetadataPath("assistant.json")).toBe(false);
    expect(isPersonaMetadataPath("writing/my-package.json")).toBe(false);
  });

  it("excludes package metadata from local persona and course walks", () => {
    const personas = scratch([
      "assistant.json",
      "package.json",
      "package-lock.json",
      "npm-shrinkwrap.json",
      "writing/editor.json",
      "writing/package.json",
      "_drafts/private.json",
      ".github/ci.json",
      "courses/c-programmierung.json",
      "courses/c-programmierung/skills.json",
      "assets/logo.png",
      "README.md",
    ]);

    expect(personaJsonPaths(personas)).toEqual([
      "assistant.json",
      "courses/c-programmierung.json",
      "writing/editor.json",
    ]);
    expect(walkPersonaFiles(personas).sort()).toEqual([
      "README.md",
      "assets/logo.png",
      "assistant.json",
      "courses/c-programmierung.json",
      "courses/c-programmierung/skills.json",
      "writing/editor.json",
    ]);

    const courses = scratch([
      "c-programmierung.json",
      "package.json",
      "_internal/hidden.json",
      "assets/logo.png",
    ]);
    expect(courseJsonPaths(courses)).toEqual(["c-programmierung.json"]);
  });
});
