import { describe, expect, it } from "vitest";

import {
  applyContainerSettings,
  applyContainerSystemPrompt,
  containerDefaults,
  hydrateDraft,
  mergeConversationSettings,
} from "../containerSettings";

describe("container settings inheritance", () => {
  it("merges nested tool maps instead of replacing them", () => {
    expect(
      mergeConversationSettings(
        { temperature: 0.5, tools: { web_search: false, mcp: false } },
        { temperature: 0.9, tools: { web_search: true } },
      ),
    ).toEqual({
      temperature: 0.9,
      tools: { web_search: true, mcp: false },
    });
  });

  it("lets the workspace settings win over the topic settings", () => {
    const result = containerDefaults({
      folder: {
        settings: { temperature: 0.2, top_p: 0.4 },
        systemPrompt: "Topic prompt",
      },
      workspace: {
        settings: { temperature: 0.8 },
        systemPrompt: "Workspace prompt",
      },
    });
    expect(result.settings).toEqual({ temperature: 0.8, top_p: 0.4 });
    expect(result.systemPrompt).toBe("Workspace prompt");
  });

  it("falls back to an old memoryGroupId when settings have no group", () => {
    expect(
      containerDefaults({
        folder: { memoryGroupId: "work" },
      }).settings,
    ).toEqual({ memory_group_override: "work" });
  });

  it("applies settings and system prompt to a fresh chat", () => {
    const messages = [
      {
        role: "system",
        content: [{ type: "text", text: "Default prompt" }],
      },
      { role: "user", content: [{ type: "text", text: "" }] },
    ];
    const settings = applyContainerSettings(
      { temperature: 0.5, tools: { mcp: false } },
      {
        workspace: {
          settings: { temperature: 0.3, tools: { mcp: true } },
          systemPrompt: "Custom prompt",
        },
      },
    );
    expect(settings).toEqual({
      temperature: 0.3,
      tools: { mcp: true },
    });
    const nextMessages = applyContainerSystemPrompt(messages, {
      workspace: { systemPrompt: "Custom prompt" },
    });
    expect(nextMessages[0].content[0].text).toBe("Custom prompt");
    // The original draft messages are left untouched.
    expect(messages[0].content[0].text).toBe("Default prompt");
  });

  it("hydrates a page draft with settings and system prompt", () => {
    const draft = hydrateDraft(
      {
        settings: { temperature: 0.5, tools: { web_search: false } },
        messages: [
          { role: "system", content: [{ type: "text", text: "Default" }] },
          { role: "user", content: [{ type: "text", text: "draft text" }] },
        ],
      },
      {
        folder: {
          settings: { temperature: 0.7, tools: { web_search: true } },
          systemPrompt: "Topic prompt",
        },
      },
    );
    expect(draft.settings).toEqual({
      temperature: 0.7,
      tools: { web_search: true },
    });
    expect(draft.messages[0].content[0].text).toBe("Topic prompt");
    expect(draft.messages[1].content[0].text).toBe("draft text");
  });
});
