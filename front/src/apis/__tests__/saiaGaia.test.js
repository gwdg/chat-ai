import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  listTools: vi.fn(),
  callTool: vi.fn(),
}));

vi.mock("@modelcontextprotocol/sdk/client/index.js", () => ({
  Client: class {
    async connect() {}
    async listTools() {
      return mocks.listTools();
    }
    async callTool(args) {
      return mocks.callTool(args);
    }
  },
}));
vi.mock("@modelcontextprotocol/sdk/client/streamableHttp.js", () => ({
  StreamableHTTPClientTransport: class {},
}));

const result = (payload) => ({
  content: [{ type: "text", text: JSON.stringify(payload) }],
});

const load = async () => {
  vi.resetModules();
  return import("../saiaGaia");
};

beforeEach(() => {
  mocks.listTools.mockReset();
  mocks.callTool.mockReset();
  mocks.listTools.mockResolvedValue({
    tools: [
      { name: "get_course_knowledge_trace" },
      { name: "get_my_knowledge_trace" },
    ],
  });
});

describe("saia-gaia knowledge trace client", () => {
  it("calls the advertised learner and course tools", async () => {
    mocks.callTool.mockImplementation(async ({ name }) =>
      result({ scope: name === "get_my_knowledge_trace" ? "learner" : "course" }),
    );
    const api = await load();

    await api.getCourseKnowledgeTrace("c", { includeCurves: true });
    await api.getMyKnowledgeTrace("c", { includeCurves: false });

    expect(mocks.callTool).toHaveBeenNthCalledWith(1, {
      name: "get_course_knowledge_trace",
      arguments: { course: "c", include_curves: true },
    });
    expect(mocks.callTool).toHaveBeenNthCalledWith(2, {
      name: "get_my_knowledge_trace",
      arguments: { course: "c", include_curves: false },
    });
  });

  it("caches the trace for a minute and lets a caller force a fresh read", async () => {
    mocks.callTool.mockResolvedValue(result({ course: "c" }));
    const api = await load();

    await api.getCourseKnowledgeTrace("c");
    await api.getCourseKnowledgeTrace("c");
    expect(mocks.callTool).toHaveBeenCalledTimes(1);

    await api.getCourseKnowledgeTrace("c", { fresh: true });
    expect(mocks.callTool).toHaveBeenCalledTimes(2);
  });

  it("invalidates a course when an attempt is recorded", async () => {
    mocks.callTool.mockImplementation(async ({ name }) => {
      if (name === "record_quiz_feedback") return result({ ok: true });
      return result({ course: "c" });
    });
    const api = await load();

    await api.getCourseKnowledgeTrace("c");
    await api.recordQuizFeedback({
      courseId: "c",
      questionId: "q",
      correct: true,
      clientAttemptId: "a",
    });
    await api.getCourseKnowledgeTrace("c");

    expect(
      mocks.callTool.mock.calls.filter(
        ([call]) => call.name === "get_course_knowledge_trace",
      ),
    ).toHaveLength(2);
  });

  it("reports a tool the service does not advertise", async () => {
    mocks.listTools.mockResolvedValue({ tools: [{ name: "get_course_profile" }] });
    const api = await load();

    await expect(api.getMyKnowledgeTrace("c")).rejects.toMatchObject({
      code: "TOOL_UNAVAILABLE",
    });
  });
});
