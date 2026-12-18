import { describe, expect, it, vi } from "vitest";

import {
  importLocalFolderFiles,
  localFolderName,
} from "../importLocalFolder";
import type { FileProvider } from "../providers/types";
import { WorkspaceError } from "../providers/types";

const fileAt = (path: string, text = path) => {
  const file = new File([text], path.split("/").pop() || "file", {
    type: "text/plain",
  });
  Object.defineProperty(file, "webkitRelativePath", { value: path });
  return file;
};

const readStream = async (stream: ReadableStream<Uint8Array>) => {
  const reader = stream.getReader();
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value?.length ?? 0;
  }
  return total;
};

function providerWith(existing: string[] = []) {
  const paths = new Set(existing);
  const mkdir = vi.fn(async (path: string) => {
    paths.add(path);
  });
  const write = vi.fn(async (path: string, stream: ReadableStream<Uint8Array>) => {
    await readStream(stream);
    paths.add(path);
    return { sourceId: "root", path, name: path, kind: "file" as const };
  });
  const provider = {
    sourceId: "root",
    kind: "browser",
    capabilities: {},
    status: "connected",
    connect: vi.fn(async () => {}),
    list: vi.fn(async () => ({ entries: [] })),
    stat: vi.fn(async (path: string) => {
      if (paths.has(path)) {
        return { sourceId: "root", path, name: path, kind: "dir" };
      }
      throw new WorkspaceError("NOT_FOUND", path);
    }),
    mkdir,
    write,
  } as unknown as FileProvider;
  return { provider, mkdir, write, paths };
}

describe("importLocalFolder", () => {
  it("takes the selected folder name from the relative paths", () => {
    expect(localFolderName([fileAt("Project/sub/a.txt")])).toBe("Project");
    expect(localFolderName([new File(["x"], "loose.txt")])).toBe("loose.txt");
  });

  it("copies the folder tree into browser storage and reports progress", async () => {
    const { provider, mkdir, write } = providerWith();
    const progress = vi.fn();
    const files = [
      fileAt("Project/a.txt", "a"),
      fileAt("Project/sub/b.txt", "bb"),
      fileAt("Project/sub/c.txt", "ccc"),
    ];

    const result = await importLocalFolderFiles("ws-1", files, {
      provider,
      onProgress: progress,
    });

    expect(result).toMatchObject({
      name: "Project",
      path: "/Project",
      imported: 3,
      failed: 0,
      errors: [],
    });
    expect(mkdir.mock.calls.map(([path]) => path)).toEqual([
      "/Project",
      "/Project/sub",
    ]);
    expect(write.mock.calls.map(([path]) => path)).toEqual([
      "/Project/a.txt",
      "/Project/sub/b.txt",
      "/Project/sub/c.txt",
    ]);
    expect(progress.mock.calls).toEqual([
      [1, 3],
      [2, 3],
      [3, 3],
    ]);
  });

  it("suffixes a folder name that already exists in the workspace", async () => {
    const { provider } = providerWith(["/Project"]);

    const result = await importLocalFolderFiles(
      "ws-1",
      [fileAt("Project/a.txt")],
      { provider },
    );

    expect(result.path).toBe("/Project (2)");
  });

  it("keeps the valid files when one path is invalid", async () => {
    const { provider, write } = providerWith();
    const files = [
      fileAt("Project/../escape.txt"),
      fileAt("Project/ok.txt"),
    ];

    const result = await importLocalFolderFiles("ws-1", files, { provider });

    expect(result).toMatchObject({ imported: 1, failed: 1 });
    expect(result.errors[0]).toMatch(/Invalid path/);
    expect(write).toHaveBeenCalledTimes(1);
  });

  it("fails the import when none of the files could be copied", async () => {
    const { provider } = providerWith();

    await expect(
      importLocalFolderFiles(
        "ws-1",
        [fileAt("Project/../escape.txt")],
        { provider },
      ),
    ).rejects.toThrow(/Invalid path/);
  });
});
