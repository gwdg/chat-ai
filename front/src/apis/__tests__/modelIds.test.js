import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getModelsData: vi.fn(async () => [{ id: "model-a" }, { id: "model-b" }]),
}));

vi.mock("../getModelsData", () => ({
  getModelsData: (...args) => mocks.getModelsData(...args),
}));

import { getModelIds, peekOfferedModel, pickOfferedModel, resetModelIdCache } from "../modelIds";

describe("getModelIds", () => {
  beforeEach(() => {
    resetModelIdCache();
    mocks.getModelsData.mockReset();
    mocks.getModelsData.mockResolvedValue([{ id: "model-a" }, { id: "model-b" }]);
  });

  it("answers the ids the deployment lists", async () => {
    const ids = await getModelIds();

    expect(ids?.has("model-a")).toBe(true);
    expect(ids?.has("model-b")).toBe(true);
    expect(ids?.has("model-c")).toBe(false);
  });

  it("shares the fetched list and skips rows without an id", async () => {
    mocks.getModelsData.mockResolvedValue([{ id: "model-a" }, { name: "no id" }]);

    await getModelIds();
    const ids = await getModelIds();

    expect(mocks.getModelsData).toHaveBeenCalledTimes(1);
    expect([...ids]).toEqual(["model-a"]);
  });

  // A refused or failed lookup says nothing about the deployment, so the next
  // caller asks again instead of treating the deployment as empty.
  it("answers null and caches nothing for a refused lookup", async () => {
    mocks.getModelsData.mockResolvedValue(new Response("", { status: 500 }));

    await expect(getModelIds()).resolves.toBeNull();

    mocks.getModelsData.mockResolvedValue([{ id: "model-a" }]);
    await expect(getModelIds()).resolves.toEqual(new Set(["model-a"]));
    expect(mocks.getModelsData).toHaveBeenCalledTimes(2);
  });

  it("does not cache a rejected lookup", async () => {
    mocks.getModelsData.mockRejectedValueOnce(new Error("offline"));

    await expect(getModelIds()).resolves.toBeNull();

    mocks.getModelsData.mockResolvedValue([{ id: "model-a" }]);
    await expect(getModelIds()).resolves.toEqual(new Set(["model-a"]));
  });

  it("picks the first pinned id this deployment offers, as the full row", async () => {
    mocks.getModelsData.mockResolvedValue([
      { id: "model-a", name: "A" },
      { id: "bridge/model-b", name: "B" },
    ]);

    await expect(
      pickOfferedModel(["model-b", "bridge/model-b"]),
    ).resolves.toEqual({ id: "bridge/model-b", name: "B" });
    await expect(pickOfferedModel(["missing"])).resolves.toBeNull();
  });

  it("peeks at the cache without fetching and only answers after a load", async () => {
    expect(peekOfferedModel(["model-a"])).toBeNull();

    await getModelIds();

    expect(peekOfferedModel(["missing", "model-b"])).toEqual({ id: "model-b" });
    expect(mocks.getModelsData).toHaveBeenCalledTimes(1);
  });
});
