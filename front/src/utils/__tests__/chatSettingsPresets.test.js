import { afterEach, describe, expect, it } from "vitest";
import { setCurrentBrand } from "../../config/brands";
import {
  applyChatSettingsSnapshot,
  findPresetByName,
  resolveChatSettingsSaveTarget,
  snapshotChatSettings,
  validateChatSettingsSnapshot,
} from "../chatSettingsPresets";

describe("chat settings presets", () => {
  it("captures and restores system prompt and all chat settings", () => {
    const chat = {
      id: "c1",
      messages: [
        { role: "system", content: [{ type: "text", text: "Be exact" }] },
        { role: "user", content: [{ type: "text", text: "Hello" }] },
      ],
      settings: {
        model: { id: "m1", name: "Model" },
        temperature: 0.2,
        top_p: 0.8,
        tools: { web_search: true },
        memory_mode_override: 2,
      },
    };

    const snapshot = snapshotChatSettings(chat);
    expect(snapshot.systemPrompt).toBe("Be exact");
    expect(snapshot.settings.temperature).toBe(0.2);

    const loaded = applyChatSettingsSnapshot(
      { ...chat, settings: { ...chat.settings, temperature: 1, top_p: 0.1 } },
      snapshot,
    );
    expect(loaded.settings.temperature).toBe(0.2);
    expect(loaded.settings.top_p).toBe(0.8);
    expect(loaded.settings).toEqual(snapshot.settings);
    expect(loaded.messages[0].content[0].text).toBe("Be exact");
    expect(loaded.messages[1]).toBe(chat.messages[1]);
  });

  it("finds named presets case-insensitively", () => {
    const presets = [{ id: "p1", name: "Daily Report" }];
    expect(findPresetByName(presets, "daily report")?.id).toBe("p1");
    expect(findPresetByName(presets, "Other")).toBeNull();
  });
});

describe("resolveChatSettingsSaveTarget", () => {
  const presets = [
    { id: "p1", name: "Report" },
    { id: "p2", name: "Letters" },
  ];
  const base = { standardLabel: "Standard", presets };

  it("targets the standard whenever its name is entered", () => {
    expect(
      resolveChatSettingsSaveTarget({
        ...base,
        name: "standard",
        currentId: "p1",
        currentName: "Report",
      }),
    ).toMatchObject({ kind: "standard", name: "Standard" });
  });

  it("updates the current preset when its name stays the same", () => {
    expect(
      resolveChatSettingsSaveTarget({
        ...base,
        name: "Report",
        currentId: "p1",
        currentName: "Report",
      }),
    ).toMatchObject({ kind: "preset", id: "p1", overwrite: false });
  });

  it("creates a new preset for a new name and confirms an existing one", () => {
    expect(
      resolveChatSettingsSaveTarget({
        ...base,
        name: "New",
        currentId: "p1",
        currentName: "Report",
      }),
    ).toMatchObject({ kind: "preset", id: null, overwrite: false });
    expect(
      resolveChatSettingsSaveTarget({
        ...base,
        name: "Letters",
        currentId: "p1",
        currentName: "Report",
      }),
    ).toMatchObject({ kind: "preset", id: "p2", overwrite: true });
  });
});

describe("validateChatSettingsSnapshot", () => {
  afterEach(() => setCurrentBrand(null));

  it("resets locked brand settings and external tools on application", () => {
    setCurrentBrand({
      id: "restricted",
      restrictions: {
        locks: { chat_settings: true },
        external: { web_search: false, mcp: false },
        models: { allowed: ["ok-model"] },
      },
    });
    const validated = validateChatSettingsSnapshot(
      {
        systemPrompt: "Brand override",
        settings: {
          model: { id: "forbidden-model", name: "Forbidden" },
          temperature: 1.9,
          tools: { web_search: true, mcp: true },
          enable_web_search: true,
          mcp_local_server_ids: ["server"],
        },
      },
      { model: { id: "ok-model", name: "Allowed" } },
    );
    expect(validated.systemPrompt).not.toBe("Brand override");
    expect(validated.settings.temperature).not.toBe(1.9);
    expect(validated.settings.tools.web_search).toBe(false);
    expect(validated.settings.tools.mcp).toBe(false);
    expect(validated.settings.enable_web_search).toBe(false);
    expect(validated.settings.mcp_local_server_ids).toEqual([]);
    expect(validated.settings.model.id).toBe("ok-model");
  });
});
