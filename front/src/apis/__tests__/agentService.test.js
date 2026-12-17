import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createServiceAgent,
  deleteServiceAgent,
  listServiceAgents,
  serviceOpencodeUrl,
} from "../agentService";

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("agentService", () => {
  it("addresses the service on the app origin, so no service URL is needed", () => {
    expect(serviceOpencodeUrl("abc")).toBe("/agents/abc/opencode/v1");
    expect(serviceOpencodeUrl("a/b")).toBe("/agents/a%2Fb/opencode/v1");
  });

  it("creates an agent and returns the OpenCode proxy URL", async () => {
    const fetch = vi.fn(async () =>
      jsonResponse({
        id: "agent-1",
        status: "running",
        port: 9100,
        base_url: "http://127.0.0.1:9100",
      }),
    );
    vi.stubGlobal("fetch", fetch);

    const created = await createServiceAgent({ name: "Research" });

    expect(fetch).toHaveBeenCalledWith(
      "/engine/agents",
      expect.objectContaining({ method: "POST" }),
    );
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({
      name: "Research",
    });
    expect(created).toEqual({
      serviceAgentId: "agent-1",
      serverUrl: "/agents/agent-1/opencode/v1",
      serviceStatus: "running",
      apiVersion: "v1",
      projectId: "",
      workspaceRoot: "",
    });
  });

  it("retries a transient registry 502 while creating", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        if (calls === 1) {
          return jsonResponse(
            { detail: "All instances of service 'saia-agent' failed to respond" },
            502,
          );
        }
        return jsonResponse({ id: "agent-1", status: "running", api_version: "v2" });
      }),
    );

    const created = await createServiceAgent({ name: "Research" });

    expect(calls).toBe(2);
    expect(created.serviceAgentId).toBe("agent-1");
  });

  it("reports why the service could not start the agent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          id: "agent-1",
          status: "failed",
          last_error: "docker: command not found",
        }),
      ),
    );

    await expect(createServiceAgent()).rejects.toThrow("docker: command not found");
  });

  it("deletes the agent and treats an already-missing one as deleted", async () => {
    const fetch = vi.fn(async () => jsonResponse({ deleted: true }));
    vi.stubGlobal("fetch", fetch);
    await deleteServiceAgent("agent-1");
    expect(fetch).toHaveBeenCalledWith(
      "/engine/agents/agent-1",
      expect.objectContaining({ method: "DELETE" }),
    );

    fetch.mockResolvedValueOnce(
      jsonResponse({ detail: "no such agent" }, 404),
    );
    await expect(deleteServiceAgent("gone")).resolves.toBeUndefined();
  });

  it("surfaces a real deletion failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ detail: "backend unavailable" }, 502)),
    );
    await expect(deleteServiceAgent("agent-1")).rejects.toThrow(
      /502.*backend unavailable/,
    );
  });

  it("lists the agents the service owns", async () => {
    const fetch = vi.fn(async () =>
      jsonResponse([{ id: "svc-1", name: "Agent", status: "running" }]),
    );
    vi.stubGlobal("fetch", fetch);

    await expect(listServiceAgents()).resolves.toEqual([
      { id: "svc-1", name: "Agent", status: "running" },
    ]);
    expect(fetch).toHaveBeenCalledWith(
      "/engine/agents?include_stopped=true",
      expect.anything(),
    );
  });
});
