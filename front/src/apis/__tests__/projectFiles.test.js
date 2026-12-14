import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createProjectFolder,
  listProjectFiles,
  moveProjectEntry,
  uploadProjectFile,
} from "../projectFiles";

const ok = () => ({ ok: true, text: async () => "{}" });

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("projectFiles", () => {
  it("uploads in bounded chunks", async () => {
    const fetch = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetch);
    const file = new File(["hello"], "a.txt");

    await uploadProjectFile("project-1", "a.txt", file, true);

    expect(fetch.mock.calls.map(([url]) => url.split("?")[0])).toEqual([
      "/fs/upload/start",
      "/fs/upload/chunk",
      "/fs/upload/finish",
    ]);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({
      path: "a.txt",
      overwrite: true,
    });
    const chunkQuery = new URLSearchParams(fetch.mock.calls[1][0].split("?")[1]);
    expect(chunkQuery.get("project")).toBe("project-1");
    expect(chunkQuery.get("path")).toBe("a.txt");
    expect(chunkQuery.get("offset")).toBe("0");
  });

  it("keeps projects on the query for folder and move operations", async () => {
    const fetch = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetch);

    await createProjectFolder("project-1", "dir");
    await moveProjectEntry("project-1", "a.txt", "dir/a.txt");

    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      "/fs/mkdir?project=project-1",
      "/fs/move?project=project-1",
    ]);
  });

  it("retries transient list failures", async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        text: async () => '{"detail":"No instance available"}',
      })
      .mockResolvedValueOnce({ ok: true, text: async () => '{"entries":[]}' });
    vi.stubGlobal("fetch", fetch);

    const pending = listProjectFiles("project-1");
    await Promise.resolve();
    await vi.advanceTimersByTimeAsync(400);

    await expect(pending).resolves.toEqual({ entries: [] });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
