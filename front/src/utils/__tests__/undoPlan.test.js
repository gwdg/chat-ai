import { describe, expect, it } from "vitest";

import { planTeamUndo } from "../undoPlan";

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

  it("ignores a conversation that does not end in a team reply", () => {
    expect(planTeamUndo([user("hi"), assistant("hello"), draft()])).toBeNull();
    expect(planTeamUndo([])).toBeNull();
  });
});
