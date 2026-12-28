import { describe, expect, it, vi } from "vitest";

import {
  getPromptTrace,
  recordPromptTrace,
  subscribePromptTrace,
} from "../promptTrace";

describe("prompt trace", () => {
  it("keeps the last blocks of a chat, trimmed and without duplicates", () => {
    recordPromptTrace("c1", [
      { id: "base", labelKey: "prompt_trace.base", text: "  hello  " },
      { id: "blank", labelKey: "prompt_trace.date", text: "   " },
      { id: "base", labelKey: "prompt_trace.base", text: "again" },
    ]);

    const trace = getPromptTrace();
    expect(trace.conversationId).toBe("c1");
    expect(trace.blocks).toEqual([
      { id: "base", labelKey: "prompt_trace.base", text: "hello" },
    ]);
  });

  it("notifies subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribePromptTrace(listener);
    recordPromptTrace("c2", [
      { id: "base", labelKey: "prompt_trace.base", text: "x" },
    ]);
    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });

  it("ignores an empty conversation id", () => {
    recordPromptTrace("c3", [
      { id: "base", labelKey: "prompt_trace.base", text: "x" },
    ]);
    const before = getPromptTrace();
    recordPromptTrace("", [
      { id: "base", labelKey: "prompt_trace.base", text: "y" },
    ]);
    expect(getPromptTrace()).toBe(before);
  });
});
