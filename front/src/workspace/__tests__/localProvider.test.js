import { beforeEach, describe, expect, it, vi } from "vitest";

const getSourceHandle = vi.fn();

vi.mock("../../db/workspaceDb", () => ({
  getSourceHandle: (...args) => getSourceHandle(...args),
}));

import { LocalProvider } from "../providers/local";

const handleWith = (grantedMode) => ({
  name: "project",
  queryPermission: vi.fn(async ({ mode }) => (mode === grantedMode ? "granted" : "prompt")),
  requestPermission: vi.fn(async ({ mode }) => (mode === grantedMode ? "granted" : "denied")),
});

describe("LocalProvider permissions", () => {
  beforeEach(() => {
    getSourceHandle.mockReset();
  });

  it("asks for write access by default", async () => {
    const handle = handleWith("readwrite");
    getSourceHandle.mockResolvedValue(handle);

    const provider = new LocalProvider("source-1", "source-1");
    await provider.connect();

    expect(provider.status).toBe("connected");
    expect(handle.queryPermission).toHaveBeenCalledWith({ mode: "readwrite" });
  });

  it("connects a read-only source with read permission only", async () => {
    const handle = handleWith("read");
    getSourceHandle.mockResolvedValue(handle);

    const provider = new LocalProvider("source-1", "source-1", true);
    await provider.connect();

    expect(provider.status).toBe("connected");
    expect(handle.queryPermission).toHaveBeenCalledWith({ mode: "read" });
  });

  it("requests read permission when access is re-granted for a read-only source", async () => {
    const handle = handleWith("read");
    getSourceHandle.mockResolvedValue(handle);

    const provider = new LocalProvider("source-1", "source-1", true);
    await provider.requestAccess();

    expect(handle.requestPermission).toHaveBeenCalledWith({ mode: "read" });
    expect(provider.status).toBe("connected");
  });

  it("asks the browser again when a stored grant is only in the prompt state", async () => {
    const handle = {
      name: "project",
      queryPermission: vi.fn(async () => "prompt"),
      requestPermission: vi.fn(async () => "granted"),
    };
    getSourceHandle.mockResolvedValue(handle);

    const provider = new LocalProvider("source-1", "source-1");
    await provider.connect();

    expect(handle.queryPermission).toHaveBeenCalledWith({
      mode: "readwrite",
    });
    expect(handle.requestPermission).toHaveBeenCalledWith({
      mode: "readwrite",
    });
    expect(provider.status).toBe("connected");
  });

  it("stays in needs-permission when the prompt cannot be shown", async () => {
    const handle = {
      name: "project",
      queryPermission: vi.fn(async () => "prompt"),
      requestPermission: vi.fn(async () => {
        throw new Error("Must be handling a user gesture");
      }),
    };
    getSourceHandle.mockResolvedValue(handle);

    const provider = new LocalProvider("source-1", "source-1");
    await expect(provider.connect()).rejects.toMatchObject({
      code: "PERMISSION_DENIED",
    });
    expect(provider.status).toBe("needs-permission");
  });

  it("maps a refused requestPermission call to needs-permission", async () => {
    const handle = {
      name: "project",
      queryPermission: vi.fn(async () => "prompt"),
      requestPermission: vi.fn(async () => {
        throw new Error("Must be handling a user gesture");
      }),
    };
    getSourceHandle.mockResolvedValue(handle);

    const provider = new LocalProvider("source-1", "source-1");
    await expect(provider.requestAccess()).rejects.toMatchObject({
      code: "PERMISSION_DENIED",
    });
    expect(provider.status).toBe("needs-permission");
  });
});
