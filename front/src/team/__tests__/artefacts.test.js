import { describe, expect, it } from "vitest";

import { extractArtefact } from "../artefacts";

const message = (text) => ({
  role: "assistant",
  content: [{ type: "text", text }],
  meta: { teamParticipant: { name: "Designer", slug: "designer" } },
});

describe("team artefacts", () => {
  it("prefers a document or diagram fence over the prose", () => {
    expect(
      extractArtefact(
        message(
          "Here it is.\n\n```html\n<!doctype html><h1>Run 3</h1>\n```\n\nDone.",
        ),
      ),
    ).toEqual({
      content: "<!doctype html><h1>Run 3</h1>",
      extension: "html",
    });

    expect(
      extractArtefact(message("A flow.\n```mermaid\nflowchart LR\nA-->B\n```")),
    ).toEqual({ content: "flowchart LR\nA-->B", extension: "mmd" });

    expect(
      extractArtefact(message("```graphviz\ndigraph { a -> b }\n```")),
    ).toEqual({ content: "digraph { a -> b }", extension: "dot" });
  });

  it("falls back to the whole message as Markdown", () => {
    const text = "## Result\n\n- one\n- two";
    expect(extractArtefact(message(text))).toEqual({
      content: text,
      extension: "md",
    });
  });

  it("ignores an empty fence", () => {
    expect(
      extractArtefact(message("```html\n\n```\nProse only")),
    ).toEqual({ content: "```html\n\n```\nProse only", extension: "md" });
  });
});
