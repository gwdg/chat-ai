import { beforeEach, describe, expect, it, vi } from "vitest";

const rootProvider = vi.hoisted(() => vi.fn());
vi.mock("../../workspace/workspaceRoot", () => ({
  createWorkspaceRootProvider: (...args) => rootProvider(...args),
}));

import { agentsPersonaTitle, agentsTitleBase, loadWorkspacePersonas } from "../workspacePersonas";

const streamText = (text) => {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
};

function provider(files) {
  return {
    connect: vi.fn(async () => {}),
    close: vi.fn(),
    list: vi.fn(async (path) => {
      const entries = new Map();
      for (const [file] of Object.entries(files)) {
        if (!file.startsWith(`${path}/`)) continue;
        const rest = file.slice(path.length + 1);
        const [head, ...tail] = rest.split("/");
        if (tail.length) {
          const dirPath = `${path}/${head}`;
          entries.set(dirPath, {
            path: dirPath,
            name: head,
            kind: "dir",
          });
        } else {
          entries.set(file, {
            path: file,
            name: head,
            kind: "file",
            size: files[file].length,
          });
        }
      }
      return { entries: [...entries.values()] };
    }),
    read: vi.fn(async (path) => streamText(files[path])),
    stat: vi.fn(async (path) => {
      if (files[path] === undefined) throw { code: "NOT_FOUND" };
      return { kind: "file", size: files[path].length };
    }),
  };
}

beforeEach(() => rootProvider.mockReset());

describe("workspace personas", () => {
  it("lists persona definitions and skips metadata and invalid JSON", async () => {
    rootProvider.mockReturnValue(
      provider({
        "/personas/report.json":
          '{"title":"Report writer","messages":[{"role":"system","content":"Draft it"}],"enable_tools":true,}',
        "/personas/package.json": '{"name":"personas"}',
        "/personas/notes.json": '{"title":"Not a persona"}',
        "/personas/team/editor.json":
          '{"title":"Editor","messages":[{"role":"system","content":"Edit"}]}',
      }),
    );

    const groups = await loadWorkspacePersonas([
      { id: "w1", name: "Library" },
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].workspaceName).toBe("Library");
    expect(groups[0].personas.map((persona) => persona.title)).toEqual([
      "Editor",
      "Report writer",
    ]);
    expect(groups[0].personas[0]).toMatchObject({
      workspaceId: "w1",
      workspaceName: "Library",
      source: "workspace",
      path: "/personas/team/editor.json",
    });
    expect(groups[0].personas[1].data.enable_tools).toBe(true);
  });

  it("offers a workspace AGENTS.md as a persona entry", async () => {
    rootProvider.mockReturnValue(
      provider({
        "/AGENTS.md": "# Project rules",
      }),
    );

    const groups = await loadWorkspacePersonas([
      { id: "w1", name: "Library" },
    ]);

    expect(groups[0].personas).toEqual([
      expect.objectContaining({
        title: "AGENTS.md",
        source: "workspace-agents",
        workspaceId: "w1",
        workspaceName: "Library",
      }),
    ]);
  });

  it("does not stack AGENTS.md in generated titles", () => {
    expect(agentsTitleBase("Report-AGENTS.md")).toBe("Report");
    expect(agentsTitleBase("Report – AGENTS.md")).toBe("Report");
    expect(agentsTitleBase("Report-AGENTS.md-AGENTS.md")).toBe("Report");
    expect(agentsPersonaTitle("Report-AGENTS.md", "Library")).toBe(
      "Report-AGENTS.md",
    );
    expect(agentsPersonaTitle("Report", "Library")).toBe("Report-AGENTS.md");
  });
});
