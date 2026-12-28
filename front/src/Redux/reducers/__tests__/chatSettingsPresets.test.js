import { describe, expect, it } from "vitest";
import reducer, {
  saveChatSettingsPreset,
  setDefaultChatSettings,
  setDefaultModel,
} from "../userSettingsReducer";

const base = reducer(undefined, { type: "@@INIT" });

describe("chat settings presets reducer", () => {
  it("stores the standard snapshot and keeps the default model in sync", () => {
    const model = { id: "m1", name: "Model" };
    const saved = reducer(
      base,
      setDefaultChatSettings({ systemPrompt: "Rules", settings: { model, temperature: 0.3 } }),
    );
    expect(saved.default_chat_settings.systemPrompt).toBe("Rules");
    expect(saved.model).toEqual(model);

    const changed = reducer(saved, setDefaultModel({ id: "m2", name: "Other" }));
    expect(changed.default_chat_settings.settings.model.id).toBe("m2");
  });

  it("creates the preset array for a rehydrated older profile", () => {
    const older = { ...base };
    delete older.chat_settings_presets;
    const saved = reducer(
      older,
      saveChatSettingsPreset({
        id: "new-id",
        name: "Fresh",
        systemPrompt: "Rules",
        settings: {},
      }),
    );
    expect(saved.chat_settings_presets).toEqual([
      expect.objectContaining({ id: "new-id", name: "Fresh" }),
    ]);
  });

  it("updates a named preset by id", () => {
    const first = reducer(
      base,
      saveChatSettingsPreset({ id: "p1", name: "Report", systemPrompt: "A", settings: {} }),
    );
    const second = reducer(
      first,
      saveChatSettingsPreset({ id: "p1", name: "Report v2", systemPrompt: "B", settings: {} }),
    );
    expect(second.chat_settings_presets).toHaveLength(1);
    expect(second.chat_settings_presets[0]).toMatchObject({
      name: "Report v2",
      systemPrompt: "B",
    });
  });
});
