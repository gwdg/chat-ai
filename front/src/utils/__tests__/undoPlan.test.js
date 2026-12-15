import { describe, expect, it } from "vitest";

import { canUndo, planTeamUndo, planUndo } from "../undoPlan";

const user = (text) => ({ role: "user", content: [{ type: "text", text }] });
const assistant = (text) => ({
  role: "assistant",
  content: [{ type: "text", text }],
});
const team = (name, text = "team answer") => ({
  role: "assistant",
  content: [{ type: "text", text }],
  meta: { team: true, teamParticipant: { name, slug: name.toLowerCase() } },
});
const draft = () => user("");
const system = () => ({ role: "system", content: [{ type: "text", text: "sys" }] });
const agent = (text) => ({
  role: "assistant",
  content: [{ type: "text", text }],
  meta: { agent: [{ role: "assistant", content: [{ type: "text", text }] }] },
});

describe("planTeamUndo", () => {
  it("removes only the team reply that followed the chat model", () => {
    const messages = [user("hi"), assistant("hello"), team("Ada"), draft()];
    const plan = planTeamUndo(messages);

    expect(plan.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
    ]);
    expect(plan[1].content[0].text).toBe("hello");
    expect(plan[2].content[0].text).toBe("");
  });

  it("removes one reply per click after the chat model", () => {
    const messages = [
      user("hi"),
      assistant("hello"),
      team("Ada"),
      team("Timo"),
      draft(),
    ];
    const once = planTeamUndo(messages);
    expect(once.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "assistant",
      "user",
    ]);
    expect(once[3].content[0].text).toBe("");
    // The older team reply is still there; a second click removes it.
    const twice = planTeamUndo(once);
    expect(twice.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
    ]);
    expect(twice[2].content[0].text).toBe("");
  });

  it("restores the user's message when the team answered a direct mention", () => {
    const messages = [user("earlier"), assistant("old"), user("@Ada hi"), team("Ada"), draft()];
    const plan = planTeamUndo(messages);

    expect(plan).toHaveLength(3);
    expect(plan[2].role).toBe("user");
    expect(plan[2].content[0].text).toBe("@Ada hi");
    // No empty draft: the user message is the last one, so the composer gets it.
    expect(plan[plan.length - 1].content[0].text).toBe("@Ada hi");
  });

  it("removes one direct reply per click, restoring the message last", () => {
    const messages = [
      user("earlier"),
      assistant("old"),
      user("@Ada hi"),
      team("Ada"),
      team("Timo"),
      draft(),
    ];
    const once = planTeamUndo(messages);
    expect(once.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
      "assistant",
      "user",
    ]);
    expect(once[3].content[0].text).toBe("team answer");

    const twice = planTeamUndo(once);
    expect(twice[twice.length - 1].role).toBe("user");
    expect(twice[twice.length - 1].content[0].text).toBe("@Ada hi");
  });

  it("keeps the user draft when the team reply has no draft behind it", () => {
    const messages = [user("hi"), assistant("hello"), team("Ada")];
    const plan = planTeamUndo(messages);
    expect(plan[plan.length - 1].content[0].text).toBe("");
  });

  it("keeps a non-empty draft while removing one team reply", () => {
    const messages = [
      user("hi"),
      assistant("hello"),
      team("Ada"),
      user("next question"),
    ];
    const plan = planTeamUndo(messages);
    expect(plan.map((message) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
    ]);
    expect(plan.at(-1).content[0].text).toBe("next question");
  });

  it("ignores a conversation that does not end in a team reply", () => {
    expect(planTeamUndo([user("hi"), assistant("hello"), draft()])).toBeNull();
    expect(planTeamUndo([])).toBeNull();
  });
});


describe("planUndo and canUndo", () => {
  it("removes the LLM reply and keeps the previous user message as the draft", () => {
    const messages = [system(), user("hello"), assistant("hi"), draft()];
    const plan = planUndo(messages);
    expect(plan.map((message) => message.role)).toEqual(["system", "user"]);
    expect(plan[1].content[0].text).toBe("hello");
    expect(canUndo(messages)).toBe(true);
  });

  it("removes only the LLM reply when there is no trailing draft", () => {
    const messages = [system(), user("hello"), assistant("hi")];
    const plan = planUndo(messages);
    expect(plan.map((message) => message.role)).toEqual(["system", "user"]);
    expect(plan[1].content[0].text).toBe("hello");
    expect(canUndo(messages)).toBe(true);
  });

  it("handles an agent reply the same way", () => {
    const messages = [system(), user("make file"), agent("created"), draft()];
    const plan = planUndo(messages);
    expect(plan.map((message) => message.role)).toEqual(["system", "user"]);
    expect(plan[1].content[0].text).toBe("make file");
  });

  it("keeps draft attachments on the restored user message", () => {
    const messages = [
      system(),
      user("hello"),
      assistant("hi"),
      { role: "user", content: [{ type: "text", text: "" }, { type: "file", fileId: "f1" }] },
    ];
    const plan = planUndo(messages);
    expect(plan.at(-1).content).toEqual([
      { type: "text", text: "hello" },
      { type: "file", fileId: "f1" },
    ]);
  });

  it("undoes team replies one at a time, then restores the user prompt after the LLM reply", () => {
    let messages = [
      system(),
      user("hello"),
      assistant("hi"),
      team("Ada"),
      team("Timo"),
      draft(),
    ];
    messages = planUndo(messages);
    expect(messages.filter((m) => m.meta?.teamParticipant)).toHaveLength(1);
    messages = planUndo(messages);
    expect(messages.filter((m) => m.meta?.teamParticipant)).toHaveLength(0);
    expect(messages.map((m) => m.role)).toEqual([
      "system",
      "user",
      "assistant",
      "user",
    ]);
    expect(messages.at(-1).content[0].text).toBe("");

    messages = planUndo(messages);
    expect(messages.map((m) => m.role)).toEqual(["system", "user"]);
    expect(messages.at(-1).content[0].text).toBe("hello");
  });

  it("undoes a character reply-suggestion message like any team message", () => {
    const messages = [
      system(),
      user("hello"),
      assistant("hi"),
      {
        role: "assistant",
        content: [{ type: "text", text: "" }],
        meta: {
          team: true,
          teamSuggestion: true,
          teamParticipant: { name: "Writer", slug: "writer" },
          teamSuggestions: ["Check run 4"],
        },
      },
      draft(),
    ];
    const plan = planUndo(messages);
    expect(plan.map((message) => message.role)).toEqual([
      "system",
      "user",
      "assistant",
      "user",
    ]);
    expect(plan.at(-1).content[0].text).toBe("");
  });

  it("does not undo an empty conversation or a draft without a reply", () => {
    expect(planUndo([])).toBeNull();
    expect(planUndo([system(), user("hello")])).toBeNull();
    expect(canUndo([system(), user("hello")])).toBe(false);
  });
});
