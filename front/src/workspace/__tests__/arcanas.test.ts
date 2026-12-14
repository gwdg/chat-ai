import { describe, expect, it } from "vitest";

import {
  arcanaFailureReason,
  arcanaPagePath,
  classifyArcanaFiles,
  findArcanaCollection,
} from "../arcanas";
import type { RagCollection, RagFile } from "../providers/saiaRag";

const file = (status: string): RagFile => ({
  name: "notes.md",
  status,
  chunks: 0,
  tags: [],
  markdown: false,
});

// The sidebar shows one dot per collection, so this classification is the
// whole signal: it has to agree with what the manager's file rows say.
describe("classifyArcanaFiles", () => {
  it("treats a collection with nothing to index as current", () => {
    expect(classifyArcanaFiles([])).toBe("current");
  });

  it("is current when every file is indexed", () => {
    expect(classifyArcanaFiles([file("indexed"), file("indexed")])).toBe(
      "current",
    );
  });

  it("accepts the splitter's success wording, not just 'indexed'", () => {
    // The service stores what `_index_chunks` produced ("Success"), and
    // `list_files` reads an empty status as "indexed".
    expect(
      classifyArcanaFiles([file("Success"), file("indexed"), file("")]),
    ).toBe("current");
    expect(classifyArcanaFiles([file("Success"), file("stored")])).toBe(
      "partial",
    );
  });

  it("is pending when no file is indexed", () => {
    expect(classifyArcanaFiles([file("stored"), file("stored")])).toBe(
      "pending",
    );
  });

  it("counts a failed file as not indexed", () => {
    expect(classifyArcanaFiles([file("Failed: no text")])).toBe("pending");
    expect(
      classifyArcanaFiles([file("indexed"), file("Failed: no text")]),
    ).toBe("partial");
  });

  it("is partial while some files are still waiting", () => {
    expect(classifyArcanaFiles([file("indexed"), file("stored")])).toBe(
      "partial",
    );
  });
});

describe("arcanaFailureReason", () => {
  it("returns the service's explanation without the Failed prefix", () => {
    expect(
      arcanaFailureReason(
        "Failed: conversion: Unexpected status code 404 from http://localhost:10000/public/v1/documents/convert",
      ),
    ).toBe(
      "conversion: Unexpected status code 404 from http://localhost:10000/public/v1/documents/convert",
    );
    expect(arcanaFailureReason("Failed: unsupported format")).toBe(
      "unsupported format",
    );
  });

  it("returns nothing for a file that is pending or indexed", () => {
    expect(arcanaFailureReason("stored")).toBeNull();
    expect(arcanaFailureReason("indexed")).toBeNull();
    expect(arcanaFailureReason("Success")).toBeNull();
    expect(arcanaFailureReason("")).toBeNull();
  });
});

// The collection page is a path segment, so it has to survive a reload. A
// percent-encoded slash (`%2F`) does not: Apache's default `AllowEncodedSlashes
// off` answers such a URL with a bare 404 before the app is reached, which is
// why the link uses the storage spelling and the resolver reads both.
describe("collection page segment", () => {
  const collection = (overrides: Partial<RagCollection>): RagCollection => ({
    name: "papers",
    collection: "alice/papers",
    owner: "alice",
    role: "owner",
    can_write: true,
    can_manage: true,
    shared: false,
    public: false,
    description: "",
    ...overrides,
  });

  const rows = [
    collection({}),
    collection({
      name: "recipes",
      collection: "bob/recipes",
      owner: "bob",
      role: "reader",
      can_write: false,
      can_manage: false,
      shared: true,
    }),
  ];

  it("writes the reference with `__`, never with an encoded slash", () => {
    expect(arcanaPagePath(rows[0])).toBe("/arcana/alice__papers");
    expect(arcanaPagePath(rows[1], { tab: "share" })).toBe(
      "/arcana/bob__recipes?tab=share",
    );
    expect(arcanaPagePath(rows[1], { upload: true })).toBe(
      "/arcana/bob__recipes?upload=1",
    );
  });

  it("resolves the storage spelling and the old encoded slash", () => {
    expect(findArcanaCollection(rows, "alice__papers")).toBe(rows[0]);
    expect(findArcanaCollection(rows, "alice%2Fpapers")).toBe(rows[0]);
    expect(findArcanaCollection(rows, "bob__recipes")).toBe(rows[1]);
    expect(findArcanaCollection(rows, "nobody__papers")).toBeUndefined();
  });

  it("falls back to the display name of a row without a usable reference", () => {
    // `arcanaPagePath` uses this spelling only when the reference does not
    // parse, so the resolver has to read it back.
    const display = collection({
      name: "Paper pile",
      collection: "papers",
      owner: "carol",
    });
    expect(findArcanaCollection([display], "Paper%20pile")).toBe(display);
  });

  it("keeps a collection name that itself carries `__`", () => {
    const own = collection({
      name: "my__notes",
      collection: "alice/my__notes",
    });
    expect(arcanaPagePath(own)).toBe("/arcana/alice__my__notes");
    expect(findArcanaCollection([own], "alice__my__notes")).toBe(own);
  });
});
