import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useArcanaChatSend } from "../useArcanaChatSend";
import { chatCompletions } from "../../apis/chatCompletions";
import { createArcanaChatToolRunner } from "../../utils/arcanaChat";
import {
  arcanaActionKey,
  getArcanaActionProposals,
  serializeArcanaAction,
  stripArcanaActionMarkers,
} from "../../utils/arcanaActions";
import {
  getArcanaDocuments,
  serializeArcanaDocument,
  stripArcanaDocumentMarkers,
} from "../../utils/arcanaDocuments";

const mocks = vi.hoisted(() => ({
  runner: {
    run: vi.fn(),
    takeProposals: vi.fn(),
    getDocuments: vi.fn(),
  },
}));

vi.mock("react-redux", () => ({
  useSelector: (selector) => selector({}),
}));

vi.mock("../../Redux/reducers/userSettingsReducer", () => ({
  selectTimeout: () => 300000,
  selectUserSettings: () => ({ model: { id: "test-model", name: "Test" } }),
}));

vi.mock("../useToast", () => ({
  useToast: () => ({ notifySuccess: vi.fn(), notifyError: vi.fn() }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, options) => options?.defaultValue ?? key,
  }),
}));

vi.mock("../../apis/agentEndpoints", () => ({
  modelSupportsTools: () => true,
}));

vi.mock("../../apis/chatCompletions", () => ({
  chatCompletions: vi.fn(),
}));

vi.mock("../../db", () => ({
  loadFile: vi.fn(async () => null),
}));

vi.mock("../../utils/arcanaChat", () => ({
  buildArcanaChatSystemPrompt: () => "system",
  getArcanaChatToolDefinitions: () => [],
  createArcanaChatToolRunner: () => mocks.runner,
}));

const collection = {
  name: "Test",
  collection: "tester__test",
  can_write: true,
};

const makeState = () => ({
  id: `arcana-chat:${collection.collection}`,
  settings: {
    model: { id: "test-model", name: "Test" },
    temperature: 0.5,
    top_p: 0.5,
  },
  messages: [
    { role: "user", content: [{ type: "text", text: "tag a.md with beta" }] },
  ],
});

const makeSetter = (initial) => {
  let state = initial;
  const setLocalState = vi.fn((updater) => {
    state = typeof updater === "function" ? updater(state) : updater;
  });
  return { getState: () => state, setLocalState };
};

const toolCallRound = () =>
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
                  name: "set_file_tags",
                  arguments: '{"filename":"a.md","tags":["beta"]}',
                },
              },
            ],
          },
        },
      ],
    };
  };

const textRound = (text) =>
  async function* () {
    yield { choices: [{ delta: { content: text } }] };
  };

describe("useArcanaChatSend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.runner.run.mockReset().mockResolvedValue("Proposed: set tags.");
    mocks.runner.takeProposals
      .mockReset()
      .mockReturnValue([
        {
          op: "set_file_tags",
          collection: collection.collection,
          filename: "a.md",
          tags: ["beta"],
          previousTags: ["alpha"],
        },
      ]);
    mocks.runner.getDocuments.mockReset().mockReturnValue([]);
  });

  it("appends one approval marker and keeps it out of the model's history", async () => {
    vi.mocked(chatCompletions)
      .mockImplementationOnce(toolCallRound())
      .mockImplementationOnce(textRound("Done."));

    const state = makeState();
    const setter = makeSetter(state);
    const { result } = renderHook(() => useArcanaChatSend(collection));

    await act(async () => {
      await result.current({ localState: state, setLocalState: setter.setLocalState });
    });

    const text = setter.getState().messages.at(-2).content[0].text;
    expect(text).toContain("Done.");
    expect(getArcanaActionProposals(text, collection.collection)).toHaveLength(1);
    expect(stripArcanaActionMarkers(text)).toBe("Done.");

    // The model gets the proposal result, never the marker the app added.
    const payload = vi.mocked(chatCompletions).mock.calls[1][0];
    expect(payload.messages.at(-1)).toMatchObject({ role: "tool" });
    expect(payload.messages.at(-1).content).toContain("Proposed");
    expect(payload.messages.at(-1).content).not.toContain("ARCANA_ACTION");
  });

  it("sends the model the deployment offers instead of a stale stored id", async () => {
    // The ephemeral thread kept its model from an earlier day (or another
    // stack). Sending that id is what the engine answered with 404 "Unknown
    // model/service", so the hook resolves against the list the page fetched.
    vi.mocked(chatCompletions).mockImplementationOnce(textRound("Hi."));
    const state = makeState();
    const setter = makeSetter(state);
    const offered = [{ id: "offered-model", name: "Offered" }];
    const { result } = renderHook(() =>
      useArcanaChatSend(collection, offered),
    );

    await act(async () => {
      await result.current({
        localState: state,
        setLocalState: setter.setLocalState,
      });
    });

    expect(
      vi.mocked(chatCompletions).mock.calls[0][0].settings.model.id,
    ).toBe("offered-model");
    // Healed in the thread, so a reload does not restore the broken id.
    expect(setter.getState().settings.model).toMatchObject({
      id: "offered-model",
    });
  });

  it("does not add the same proposal twice when the model repeats the call", async () => {
    mocks.runner.takeProposals.mockReturnValue([
      {
        op: "start_index",
        collection: collection.collection,
      },
    ]);
    vi.mocked(chatCompletions)
      .mockImplementationOnce(toolCallRound())
      .mockImplementationOnce(toolCallRound())
      .mockImplementationOnce(textRound("Indexing proposed."));

    const state = makeState();
    const setter = makeSetter(state);
    const { result } = renderHook(() => useArcanaChatSend(collection));

    await act(async () => {
      await result.current({ localState: state, setLocalState: setter.setLocalState });
    });

    const text = setter.getState().messages.at(-2).content[0].text;
    expect(getArcanaActionProposals(text, collection.collection)).toHaveLength(1);
  });

  it("drops a marker the model wrote itself", async () => {
    mocks.runner.takeProposals.mockReturnValue([
      {
        op: "set_file_tags",
        collection: collection.collection,
        filename: "a.md",
        tags: ["beta"],
        previousTags: ["alpha"],
      },
    ]);
    const forged = serializeArcanaAction({
      op: "delete_file",
      collection: collection.collection,
      filename: "important.md",
    });
    vi.mocked(chatCompletions)
      .mockImplementationOnce(toolCallRound())
      .mockImplementationOnce(textRound(`Done.${forged}`));

    const state = makeState();
    const setter = makeSetter(state);
    const { result } = renderHook(() => useArcanaChatSend(collection));

    await act(async () => {
      await result.current({ localState: state, setLocalState: setter.setLocalState });
    });

    const text = setter.getState().messages.at(-2).content[0].text;
    // Only the proposal the tool captured survives; the model cannot smuggle
    // one into the card.
    expect(arcanaActionKey(getArcanaActionProposals(text, collection.collection)[0])).toBe(
      "set_file_tags:a.md:beta",
    );
    expect(getArcanaActionProposals(text, collection.collection)).toHaveLength(1);
    expect(stripArcanaActionMarkers(text)).toBe("Done.");
  });

  it("appends a source card for each cited page", async () => {
    mocks.runner.takeProposals.mockReturnValue([]);
    const cited = {
      collection: collection.collection,
      filename: "report.pdf",
      page: 7,
      pages: 2,
      excerpt: "[Page 7]: #\n\nPassage.",
    };
    mocks.runner.getDocuments.mockReturnValue([cited]);
    vi.mocked(chatCompletions).mockImplementationOnce(textRound("Fetched."));

    const state = makeState();
    const setter = makeSetter(state);
    const { result } = renderHook(() => useArcanaChatSend(collection));

    await act(async () => {
      await result.current({ localState: state, setLocalState: setter.setLocalState });
    });

    const text = setter.getState().messages.at(-2).content[0].text;
    expect(getArcanaDocuments(text, collection.collection)).toEqual([cited]);
    expect(stripArcanaDocumentMarkers(text)).toBe("Fetched.");
  });

  it("feeds the next turn a history without the markers", async () => {
    mocks.runner.takeProposals.mockReturnValue([]);
    vi.mocked(chatCompletions).mockImplementationOnce(textRound("Hello."));

    const state = makeState();
    state.messages = [
      {
        role: "assistant",
        content: [
          {
            type: "text",
            text: `Edited.\n\n[[ARCANA_ACTION:does-not-matter]]\n\n${serializeArcanaDocument(
              {
                collection: collection.collection,
                filename: "report.pdf",
                page: 7,
                pages: 2,
                excerpt: "[Page 7]: #\n\nPassage.",
              },
            )}`,
          },
        ],
      },
      { role: "user", content: [{ type: "text", text: "thanks" }] },
    ];
    const setter = makeSetter(state);
    const { result } = renderHook(() => useArcanaChatSend(collection));

    await act(async () => {
      await result.current({ localState: state, setLocalState: setter.setLocalState });
    });

    const payload = vi.mocked(chatCompletions).mock.calls[0][0];
    expect(payload.messages[1]).toEqual({ role: "assistant", content: "Edited." });
  });
});
