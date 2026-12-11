import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { removeLegacyArcanaSourcesUpgrade } from "../index";

const SCHEMA = {
  workspace_sources: "id, workspaceId, kind, [workspaceId+kind]",
  workspace_mounts: "id, workspaceId, sourceId, [workspaceId+path]",
};

const created = [];
let counter = 0;

const newDbName = () => {
  const name = `remove-legacy-arcana-${counter++}`;
  created.push(name);
  return name;
};

const seed = async (name) => {
  const db = new Dexie(name);
  db.version(1).stores(SCHEMA);
  await db.open();
  await db.table("workspace_sources").bulkAdd([
    { id: "arcana", workspaceId: "ws", kind: "arcana", label: "Arcana" },
    {
      id: "arcana-filesystem",
      workspaceId: "ws",
      kind: "arcana-filesystem",
      label: "Arcana filesystem",
    },
    { id: "rag", workspaceId: "ws", kind: "saia-rag", label: "RAG" },
    { id: "browser", workspaceId: "ws", kind: "browser", label: "Browser" },
  ]);
  await db.table("workspace_mounts").bulkAdd([
    { id: "m-arcana", workspaceId: "ws", sourceId: "arcana", path: "/a" },
    {
      id: "m-filesystem",
      workspaceId: "ws",
      sourceId: "arcana-filesystem",
      path: "/f",
    },
    { id: "m-rag", workspaceId: "ws", sourceId: "rag", path: "/r" },
  ]);
  return db;
};

describe("removeLegacyArcanaSourcesUpgrade", () => {
  beforeEach(() => {
    // fake-indexeddb is installed by the shared test setup.
  });

  afterEach(async () => {
    for (const name of created.splice(0)) await Dexie.delete(name);
  });

  it("removes the retired Arcana sources and their mounts, keeping the rest", async () => {
    const name = newDbName();
    const db = await seed(name);
    await db.transaction("rw", db.tables, (tx) =>
      removeLegacyArcanaSourcesUpgrade(tx),
    );

    expect(
      (await db.table("workspace_sources").toArray())
        .map((source) => source.id)
        .sort(),
    ).toEqual(["browser", "rag"]);
    expect(
      (await db.table("workspace_mounts").toArray()).map((mount) => mount.id),
    ).toEqual(["m-rag"]);
    db.close();
  });
});
