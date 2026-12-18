import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
}));

vi.mock("../../apis/openaiClient", () => ({
  createBackendClient: () => ({ chat: { completions: { create: mocks.create } } }),
}));

import {
  markAnswerVerdicts,
  normalizeVerdicts,
  quoteInExcerpt,
  splitAnswerSentences,
  verifyAnswer,
} from "../answerVerification";

beforeEach(() => {
  mocks.create.mockReset();
});

describe("splitAnswerSentences", () => {
  it("keeps offsets and skips code blocks", () => {
    const text = "Erster Satz. Zweiter Satz!\n\n```c\nint x = 1;\n```\n\nLetzter Satz.";
    const sentences = splitAnswerSentences(text);
    expect(sentences.map((s) => s.text)).toEqual([
      "Erster Satz.",
      "Zweiter Satz!",
      "Letzter Satz.",
    ]);
    const first = sentences[0];
    expect(text.slice(first.start, first.end)).toBe("Erster Satz.");
  });

  it("does not split at abbreviations", () => {
    const sentences = splitAnswerSentences("Das ist z. B. ein Satz. Und noch einer.");
    expect(sentences.map((s) => s.text)).toEqual([
      "Das ist z. B. ein Satz.",
      "Und noch einer.",
    ]);
  });
});

describe("normalizeVerdicts", () => {
  const sentences = [{ text: "Der Median ist robust.", start: 0, end: 22 }];
  const excerpts = ["Der Median ist robust gegenüber Ausreißern."];

  it("keeps a quoted verdict when the quote is in the excerpt", () => {
    const verdicts = normalizeVerdicts(
      JSON.stringify({
        verdicts: [
          {
            id: 1,
            label: "partial",
            source: 1,
            quote: "robust gegenüber Ausreißern",
          },
        ],
      }),
      sentences,
      excerpts,
    );
    expect(verdicts).toEqual([
      {
        start: 0,
        end: 22,
        label: "partial",
        source: 1,
        quote: "robust gegenüber Ausreißern",
      },
    ]);
  });

  it("voids an invented quote to unsupported", () => {
    expect(quoteInExcerpt(1, "nicht im Text", excerpts)).toBe(false);
    const verdicts = normalizeVerdicts(
      {
        verdicts: [
          { id: 1, label: "entailed", source: 1, quote: "erfunden" },
        ],
      },
      sentences,
      excerpts,
    );
    expect(verdicts[0]).toMatchObject({
      label: "unsupported",
      source: null,
      quote: null,
    });
  });
});

describe("markAnswerVerdicts", () => {
  it("inserts markers only after flagged sentences, back to front", () => {
    const markdown = "Eins. Zwei. Drei.";
    const marked = markAnswerVerdicts(markdown, [
      { start: 0, end: 5, label: "entailed" },
      { start: 6, end: 11, label: "unsupported" },
      { start: 12, end: 17, label: "contradicted" },
    ]);
    expect(marked).toContain("Eins. Zwei.[⟦1⟧](#chatai-verdict:1) Drei.");
    expect(marked).toContain("Drei.[⟦2⟧](#chatai-verdict:2)");
    expect(marked).not.toContain("verdict:0");
  });
});

describe("verifyAnswer", () => {
  it("asks the judge against the cited excerpts and returns verdicts", async () => {
    mocks.create.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              verdicts: [
                {
                  id: 1,
                  label: "entailed",
                  source: 1,
                  quote: "Der Median ist robust",
                },
              ],
            }),
          },
        },
      ],
    });
    const result = await verifyAnswer({
      answer: "Der Median ist robust.",
      documents: [
        {
          collection: "a/b",
          filename: "stats.pdf",
          page: 2,
          pages: 1,
          excerpt: "Der Median ist robust gegenüber Ausreißern.",
        },
      ],
      model: "judge-model",
    });

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      label: "entailed",
      source: 1,
      quote: "Der Median ist robust",
    });
    const call = mocks.create.mock.calls[0][0];
    expect(call).toMatchObject({ model: "judge-model", temperature: 0, stream: false });
    expect(call.messages[1].content).toContain("[1]: Der Median ist robust");
    expect(call.messages[1].content).toContain("1. Der Median ist robust.");
  });

  it("returns null without documents or sentences", async () => {
    await expect(
      verifyAnswer({ answer: "Hallo.", documents: [], model: "judge-model" }),
    ).resolves.toBeNull();
    await expect(
      verifyAnswer({
        answer: "",
        documents: [{ excerpt: "Text" }],
        model: "judge-model",
      }),
    ).resolves.toBeNull();
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
