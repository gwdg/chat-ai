import { describe, expect, it } from "vitest";

import {
  buildSettingsSearchEntries,
  filterSettingsEntries,
  isHiddenAtLevel,
} from "../settingsSearchIndex";

const labels = {
  "user_settings.chat_preferences.typst.label": "Render Typst blocks",
  "user_settings.chat_preferences.typst.description":
    "Draw fenced Typst code as a document.",
  "user_settings.default_model.title": "Default model",
  "user_settings.default_model.description": "The model a new chat starts with.",
};

const resolveText = (key) => labels[key] ?? key;

describe("settings search index", () => {
  it("lists options that the experience level hides", () => {
    const entries = buildSettingsSearchEntries();
    const typst = entries.find((entry) => entry.id === "render-typst");

    expect(typst).toMatchObject({
      tab: "chat",
      anchor: "render-typst",
      minLevel: "intermediate",
    });
    expect(isHiddenAtLevel(typst, "beginner")).toBe(true);
    expect(isHiddenAtLevel(typst, "intermediate")).toBe(false);
  });

  it("matches the label and the description of an option", () => {
    const entries = buildSettingsSearchEntries();

    expect(
      filterSettingsEntries(entries, resolveText, "typst").map(
        (entry) => entry.id,
      ),
    ).toEqual(["render-typst"]);
    expect(
      filterSettingsEntries(entries, resolveText, "new chat starts").map(
        (entry) => entry.id,
      ),
    ).toEqual(["default-model"]);
    expect(filterSettingsEntries(entries, resolveText, "nothing")).toEqual([]);
    expect(filterSettingsEntries(entries, resolveText, "   ")).toEqual([]);
  });

  it("marks the Experience switches as locked below Advanced", () => {
    const entries = buildSettingsSearchEntries();
    const managed = entries.filter((entry) => entry.locked === true);

    // Those rows are only listed when the deployment offers the Experience tab.
    for (const entry of managed) {
      expect(entry.tab).toBe("advanced");
      expect(entry.minLevel).toBe("advanced");
    }
  });
});
