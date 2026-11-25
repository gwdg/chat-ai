import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createProjectFolder,
  moveProjectEntry,
  uploadProjectFile,
} from "../projectFiles";

const ok = () => ({ ok: true, text: async () => "{}" });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("projectFiles", () => {
  it("keeps the project on the query for write operations", async () => {
    const fetch = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetch);

    await uploadProjectFile("project-1", "a.txt", "eA==", true);
    await createProjectFolder("project-1", "dir");
    await moveProjectEntry("project-1", "a.txt", "dir/a.txt");

    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      "/fs/upload?project=project-1",
      "/fs/mkdir?project=project-1",
      "/fs/move?project=project-1",
    ]);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      path: "a.txt",
      content: "eA==",
      overwrite: true,
    });
  });
});
