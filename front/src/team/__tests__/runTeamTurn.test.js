import { beforeEach, describe, expect, it, vi } from "vitest";

const { chatCompletions } = vi.hoisted(() => ({
  chatCompletions: vi.fn(),
}));

vi.mock("../../apis/chatCompletions", () => ({ chatCompletions }));

import { runParticipantTurn } from "../runTeamTurn";

const member = (slug, name) => ({
  id: slug,
  workspaceId: "w1",
  slug,
  name,
  prompt: `# ${name}\n\nReads the workspace.`,
  enabled: true,
});

const toolCall = (call) =>
  async function* () {
    yield {
      choices: [
        {
          delta: {
            tool_calls: [
              {
                index: 0,
                id: "call-1",
                function: {
                  name: call.name,
                  arguments: JSON.stringify(call.arguments),
                },
              },
            ],
          },
        },
      ],
    };
  };

const answer = (text) =>
  async function* () {
    yield { choices: [{ delta: { content: text } }] };
  };

const encoder = new TextEncoder();
const fakeVfs = {
  readdir: async (path) => {
    if (path === "/") return [{ name: "notes", dir: true }];
    if (path === "/notes")
      return [
        { name: "a.md", dir: false },
        { name: "skip.git", dir: false },
      ];
    throw new Error("not found");
  },
  readFile: async (path) => {
    if (path === "/notes/a.md") {
      return encoder.encode("Line one\nThe effect is large.\n");
    }
    throw new Error("not found");
  },
};

describe("runParticipantTurn", () => {
  beforeEach(() => {
    chatCompletions.mockReset();
  });

  it("lets a member search the workspace and answer from the hit", async () => {
    chatCompletions
      .mockImplementationOnce(
        toolCall({
          name: "search_files",
          arguments: { query: "effect", path: "/notes", max_results: 5 },
        }),
      )
      .mockImplementationOnce(answer("The effect is on line 2 of /notes/a.md."));

    const participant = member("analyst", "Analyst");
    const seen = [];
    const result = await runParticipantTurn({
      participant,
      team: [participant, member("writer", "Writer")],
      messages: [
        { role: "user", content: [{ type: "text", text: "Where is the effect?" }] },
      ],
      model: "m1",
      vfs: fakeVfs,
      onText: (text) => seen.push(text),
    });

    expect(result.text).toBe("The effect is on line 2 of /notes/a.md.");
    expect(result.passed).toBe(false);
    expect(seen.at(-1)).toBe(result.text);

    const firstPayload = chatCompletions.mock.calls[0][0];
    expect(
      firstPayload.settings.function_tools.map((tool) => tool.function.name),
    ).toContain("search_files");

    const secondPayload = chatCompletions.mock.calls[1][0];
    const toolResult = secondPayload.messages.at(-1);
    expect(toolResult).toMatchObject({ role: "tool", tool_call_id: "call-1" });
    expect(toolResult.content).toContain("/notes/a.md:2:");
    expect(toolResult.content).toContain("The effect is large.");
  });

  it("executes the chat toolset tools and falls back to the team helpers", async () => {
    chatCompletions
      .mockImplementationOnce(
        toolCall({
          name: "write",
          arguments: { path: "/reports/weekly.md", content: "# Report" },
        }),
      )
      .mockImplementationOnce(answer("Wrote /reports/weekly.md."));
    const participant = member("writer", "Writer");
    const execute = vi.fn(async () => "Wrote /reports/weekly.md");
    const definitions = [
      {
        type: "function",
        function: {
          name: "write",
          description: "Write a file",
          parameters: { type: "object", properties: {} },
        },
      },
      {
        type: "function",
        function: {
          name: "read_file",
          description: "Read a file",
          parameters: { type: "object", properties: {} },
        },
      },
    ];
    const result = await runParticipantTurn({
      participant,
      team: [participant],
      messages: [{ role: "user", content: [{ type: "text", text: "Write the report." }] }],
      model: "m1",
      vfs: fakeVfs,
      toolset: {
        definitions,
        handles: (name) => name === "write",
        execute,
      },
    });

    expect(execute).toHaveBeenCalledWith("write", {
      path: "/reports/weekly.md",
      content: "# Report",
    });
    expect(result.text).toBe("Wrote /reports/weekly.md.");
    const firstPayload = chatCompletions.mock.calls[0][0];
    expect(firstPayload.settings.function_tools).toEqual(definitions);
    expect(firstPayload.messages[0].content).toContain("# Writer");
    expect(firstPayload.messages[0].content).not.toContain(
      "Other members in this room",
    );
  });

  it("streams thinking blocks and tool steps through onUpdate", async () => {
    chatCompletions
      .mockImplementationOnce(async function* () {
        yield {
          choices: [
            { delta: { reasoning: "Need to inspect the notes. " } },
          ],
        };
        yield {
          choices: [{ delta: { content: "Let me read it. " } }],
        };
        yield {
          choices: [
            {
              delta: {
                tool_calls: [
                  {
                    index: 0,
                    id: "call-1",
                    function: {
                      name: "search_files",
                      arguments: JSON.stringify({
                        query: "effect",
                        path: "/notes",
                        max_results: 5,
                      }),
                    },
                  },
                ],
              },
            },
          ],
        };
      })
      .mockImplementationOnce(async function* () {
        yield { choices: [{ delta: { reasoning: "Found the line." } }] };
        yield { choices: [{ delta: { content: "The answer is on line 2." } }] };
      });

    const updates = [];
    const participant = member("analyst", "Analyst");
    const result = await runParticipantTurn({
      participant,
      team: [participant],
      messages: [
        { role: "user", content: [{ type: "text", text: "Where is the effect?" }] },
      ],
      model: "m1",
      vfs: fakeVfs,
      onUpdate: (update) => updates.push(update),
    });

    expect(result.text).toBe("Let me read it. The answer is on line 2.");
    expect(result.agentMessages).toHaveLength(3);
    expect(result.agentMessages[0].content.map((block) => block.type)).toEqual([
      "thinking",
      "text",
      "toolCall",
    ]);
    expect(result.agentMessages[0].content[0].thinking).toContain(
      "Need to inspect the notes.",
    );
    expect(result.agentMessages[0].content[2].name).toBe("search_files");
    expect(result.agentMessages[1].role).toBe("toolResult");
    expect(result.agentMessages[1].content[0].text).toContain(
      "/notes/a.md:2:",
    );
    expect(result.agentMessages[2].content.map((block) => block.type)).toEqual([
      "thinking",
      "text",
    ]);

    expect(
      updates.some((update) =>
        update.agentMessages.some((message) =>
          (message.content ?? []).some(
            (block) =>
              block.type === "thinking" &&
              block.thinking.includes("Need to inspect the notes."),
          ),
        ),
      ),
    ).toBe(true);
    expect(
      updates.some((update) =>
        update.agentMessages.some((message) =>
          (message.content ?? []).some(
            (block) =>
              block.type === "toolCall" && block.name === "search_files",
          ),
        ),
      ),
    ).toBe(true);
    expect(
      updates.some((update) =>
        update.agentMessages.some(
          (message) =>
            message.role === "toolResult" &&
            message.content[0].text.includes("/notes/a.md:2:"),
        ),
      ),
    ).toBe(true);
  });

  it("treats PASS as silence and refuses path traversal", async () => {
    chatCompletions
      .mockImplementationOnce(
        toolCall({
          name: "read_file",
          arguments: { path: "/notes/../../secret" },
        }),
      )
      .mockImplementationOnce(answer("PASS"));

    const participant = member("reviewer", "Reviewer");
    const result = await runParticipantTurn({
      participant,
      team: [participant],
      messages: [{ role: "user", content: [{ type: "text", text: "Check it." }] }],
      model: "m1",
      vfs: fakeVfs,
    });

    expect(result.passed).toBe(true);
    const secondPayload = chatCompletions.mock.calls[1][0];
    expect(secondPayload.messages.at(-1).content).toContain(
      "Paths may not leave the workspace.",
    );
  });

  it("stops after a tool call instead of starting another model round", async () => {
    chatCompletions.mockImplementationOnce(
      toolCall({
        name: "write",
        arguments: { path: "/reports/weekly.md", content: "# Report" },
      }),
    );
    const controller = new AbortController();
    const execute = vi.fn(async (...args) => {
      // The Stop button aborts the round signal while a tool is running.
      controller.abort();
      return "Wrote /reports/weekly.md";
    });
    const result = await runParticipantTurn({
      participant: member("writer", "Writer"),
      team: [member("writer", "Writer")],
      messages: [{ role: "user", content: [{ type: "text", text: "Write it." }] }],
      model: "m1",
      vfs: fakeVfs,
      signal: controller.signal,
      toolset: {
        definitions: [],
        handles: (name) => name === "write",
        execute,
      },
    });

    expect(chatCompletions).toHaveBeenCalledTimes(1);
    expect(execute.mock.calls[0][2]).toBe(controller.signal);
    expect(result.cancelled).toBe(true);
  });
});
