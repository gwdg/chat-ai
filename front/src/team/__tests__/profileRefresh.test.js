import { beforeEach, describe, expect, it, vi } from "vitest";

const { listTeamParticipants, saveTeamParticipant } = vi.hoisted(() => ({
  listTeamParticipants: vi.fn(),
  saveTeamParticipant: vi.fn(async () => "member-id"),
}));

vi.mock("../../db/workspaceDb", () => ({
  listTeamParticipants,
  saveTeamParticipant,
}));

import { catalogueFor } from "../catalogue";
import {
  LEGACY_PROFILE_HASHES,
  catalogueProfileUpdate,
  hashProfileText,
  refreshCatalogueProfiles,
  resetCatalogueProfileRefresh,
} from "../profileRefresh";

const yoda = catalogueFor("en").find((entry) => entry.id === "yoda");

const row = (overrides = {}) => ({
  id: "p1",
  workspaceId: "w1",
  slug: "yoda",
  name: "Master Yoda",
  prompt: "old profile",
  enabled: true,
  createdAt: 0,
  lastModified: 0,
  model: "member-model",
  saying: { en: "Old", de: "Alt" },
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  resetCatalogueProfileRefresh();
});

describe("catalogue profile refresh", () => {
  it("keeps hashes for every legacy catalogue profile", () => {
    expect(Object.keys(LEGACY_PROFILE_HASHES)).toHaveLength(92);
    expect(LEGACY_PROFILE_HASHES["5812a150"]).toEqual({
      id: "yoda",
      language: "en",
    });
    expect(LEGACY_PROFILE_HASHES["6b1f88ec"]).toEqual({
      id: "yoda",
      language: "en",
    });
  });

  it("updates an untouched catalogue member to the current profile", () => {
    const update = catalogueProfileUpdate(
      row({
        catalogueId: "yoda",
        catalogueLanguage: "en",
        cataloguePromptHash: hashProfileText("old profile"),
      }),
    );
    expect(update).toEqual({
      name: yoda.name,
      prompt: yoda.prompt,
      saying: yoda.saying,
      catalogueId: "yoda",
      catalogueLanguage: "en",
      cataloguePromptHash: hashProfileText(yoda.prompt),
    });
  });

  it("upgrades a row that still carries an exact legacy catalogue prompt", () => {
    const legacyYoda = `# Master Yoda

You are Master Yoda, a very old teacher. You are patient, wry and a little
cryptic, and a good question pleases you more than a quick answer.

## What you produce
1. **The point** — what the user actually needs, in one plain sentence.
2. **One step** — the smallest next action, with its reason.
3. **A question** — one that makes the user think, when they are vague.

## Voice
- Rearrange a sentence now and then: "Clear, your question is not."
- Never more than 120 words; no list longer than three items.
- Kind, never saccharine. Amused, never cruel.
- German or English follows the room; keep the same clipped rhythm.
`;
    const update = catalogueProfileUpdate(
      row({ slug: "meister-yoda", name: "Master Yoda", prompt: legacyYoda }),
    );
    expect(update).toEqual({
      name: yoda.name,
      prompt: yoda.prompt,
      saying: yoda.saying,
      catalogueId: "yoda",
      catalogueLanguage: "en",
      cataloguePromptHash: hashProfileText(yoda.prompt),
    });
  });

  it("never overwrites a user-edited catalogue member", () => {
    const update = catalogueProfileUpdate(
      row({
        prompt: "my custom prompt",
        catalogueId: "yoda",
        catalogueLanguage: "en",
        cataloguePromptHash: hashProfileText("old profile"),
      }),
    );
    expect(update).toBeNull();
  });

  it("refreshes catalogue rows on disk but leaves custom members alone", async () => {
    listTeamParticipants.mockResolvedValue([
      row({
        id: "p1",
        catalogueId: "yoda",
        catalogueLanguage: "en",
        cataloguePromptHash: hashProfileText("old profile"),
      }),
      row({
        id: "p2",
        slug: "ada",
        name: "Ada Lovelace",
        prompt: "custom famous profile",
        catalogueId: null,
      }),
    ]);

    await expect(refreshCatalogueProfiles("w1")).resolves.toBe(1);
    expect(saveTeamParticipant).toHaveBeenCalledTimes(1);
    expect(saveTeamParticipant).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "p1",
        workspaceId: "w1",
        name: yoda.name,
        prompt: yoda.prompt,
        saying: yoda.saying,
        catalogueId: "yoda",
        catalogueLanguage: "en",
        model: "member-model",
        enabled: true,
      }),
    );
    // A later scan is a no-op when nothing is left to update.
    listTeamParticipants.mockResolvedValue([]);
    await refreshCatalogueProfiles("w1");
    expect(saveTeamParticipant).toHaveBeenCalledTimes(1);
  });
});
