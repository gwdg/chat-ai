import { catalogueFor, type TeamCatalogEntry } from "./catalogue";
import {
  listTeamParticipants,
  saveTeamParticipant,
} from "../db/workspaceDb";
import type { TeamParticipantRow } from "../db/dbTypes";

/** FNV-1a 32-bit hash, stable across sessions for the stored prompt. */
export function hashProfileText(text: string): string {
  let hash = 2166136261;
  const value = String(text ?? "");
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/**
 * Hashes of catalogue prompts shipped before rows carried catalogue metadata
 * (the original prompts and the first enriched revision). Rows still holding
 * one of these exact texts are safe to update automatically; custom prompts
 * never match and are left alone.
 */
export const LEGACY_PROFILE_HASHES: Record<
  string,
  { id: string; language: "en" | "de" }
> = {
  "007771a9": { id: "curie", language: "en" },
  "021b9843": { id: "writer", language: "en" },
  "04afeb01": { id: "analyst", language: "en" },
  "08c484a9": { id: "visualizer", language: "en" },
  "0e370c7a": { id: "tutor", language: "en" },
  "108dee52": { id: "sun-tzu", language: "en" },
  "177e881c": { id: "curie", language: "de" },
  "2c9f672a": { id: "clara", language: "en" },
  "327f4849": { id: "ada", language: "de" },
  "359b5ea3": { id: "gerald", language: "de" },
  "35f3d05a": { id: "yusuf", language: "en" },
  "38a7ee20": { id: "analyst", language: "de" },
  "3f68dddc": { id: "sherlock", language: "en" },
  "41b58b42": { id: "reviewer", language: "en" },
  "43c4fb39": { id: "emre", language: "de" },
  "45620293": { id: "note-taker", language: "en" },
  "49641b3c": { id: "tutor", language: "de" },
  "4ad94975": { id: "lena", language: "de" },
  "4b32327a": { id: "writer", language: "de" },
  "4bfc499a": { id: "designer", language: "de" },
  "4bfdf9b7": { id: "ada", language: "en" },
  "4f2578ef": { id: "sun-tzu", language: "de" },
  "5380c750": { id: "marco", language: "de" },
  "56271256": { id: "marco", language: "en" },
  "563c7030": { id: "emre", language: "en" },
  "5812a150": { id: "yoda", language: "en" },
  "5be06508": { id: "lena", language: "en" },
  "5c310744": { id: "timo", language: "en" },
  "5dacda2b": { id: "designer", language: "en" },
  "7b72c594": { id: "reviewer", language: "de" },
  "7cc82b29": { id: "timo", language: "de" },
  "807fa79c": { id: "yusuf", language: "de" },
  "8669f17f": { id: "sherlock", language: "de" },
  "8b187b86": { id: "synthesizer", language: "en" },
  "912ff7c3": { id: "aylin", language: "de" },
  "9b1124f3": { id: "visualizer", language: "de" },
  "a4d4d4ba": { id: "yoda", language: "de" },
  "c477c7d7": { id: "librarian", language: "en" },
  "c65204d5": { id: "mira", language: "en" },
  "caf03f50": { id: "synthesizer", language: "de" },
  "d0ca2fdf": { id: "gerald", language: "en" },
  "d1d5b35c": { id: "clara", language: "de" },
  "e8a0215d": { id: "librarian", language: "de" },
  "eb3a05e9": { id: "mira", language: "de" },
  "f629ee73": { id: "aylin", language: "en" },
  "f8200aae": { id: "note-taker", language: "de" },
  "085695e7": { id: "visualizer", language: "de" },
  "0cb92307": { id: "lena", language: "de" },
  "0d76b2a7": { id: "marco", language: "de" },
  "0da2d1b7": { id: "mira", language: "de" },
  "0ddcec5c": { id: "aylin", language: "de" },
  "12155a33": { id: "lena", language: "en" },
  "200af9eb": { id: "curie", language: "en" },
  "34bec807": { id: "note-taker", language: "en" },
  "3aecc4f3": { id: "sun-tzu", language: "en" },
  "3c803f0a": { id: "writer", language: "de" },
  "432ce7de": { id: "sherlock", language: "de" },
  "47629947": { id: "yusuf", language: "de" },
  "57aa8aa2": { id: "curie", language: "de" },
  "5ac12eb9": { id: "librarian", language: "en" },
  "5bf984a6": { id: "emre", language: "en" },
  "614c97d4": { id: "gerald", language: "de" },
  "620f30d8": { id: "emre", language: "de" },
  "6378cd43": { id: "aylin", language: "en" },
  "6b1f88ec": { id: "yoda", language: "en" },
  "70e26aa5": { id: "reviewer", language: "en" },
  "8036846c": { id: "tutor", language: "en" },
  "854680cc": { id: "yoda", language: "de" },
  "8c8bd3e3": { id: "designer", language: "en" },
  "945c5024": { id: "writer", language: "en" },
  "98e569fa": { id: "ada", language: "en" },
  "9cd30c6b": { id: "clara", language: "de" },
  "9fcbc25d": { id: "ada", language: "de" },
  "a2af11e7": { id: "timo", language: "en" },
  "a777559d": { id: "synthesizer", language: "de" },
  "a80b2d80": { id: "gerald", language: "en" },
  "afb56f05": { id: "sun-tzu", language: "de" },
  "b21e0226": { id: "designer", language: "de" },
  "b5862b59": { id: "analyst", language: "de" },
  "b80d1c25": { id: "yusuf", language: "en" },
  "b94177da": { id: "reviewer", language: "de" },
  "bd5accd3": { id: "analyst", language: "en" },
  "d07b7f5f": { id: "tutor", language: "de" },
  "de456a24": { id: "mira", language: "en" },
  "e148000b": { id: "note-taker", language: "de" },
  "e59f3cee": { id: "clara", language: "en" },
  "ec43bb89": { id: "timo", language: "de" },
  "ec6c22a0": { id: "librarian", language: "de" },
  "f27e3783": { id: "synthesizer", language: "en" },
  "f2a6a5bd": { id: "visualizer", language: "en" },
  "f6d2c901": { id: "marco", language: "en" },
  "fedefb3d": { id: "sherlock", language: "en" },
};

export type CatalogueProfileUpdate = {
  name: string;
  prompt: string;
  saying: TeamCatalogEntry["saying"];
  catalogueId: string;
  catalogueLanguage: "en" | "de";
  cataloguePromptHash: string;
};

function entryFor(id: string, language: "en" | "de") {
  const catalogue = catalogueFor(language);
  return (
    catalogue.find((entry) => entry.id === id) ||
    catalogueFor(language === "en" ? "de" : "en").find(
      (entry) => entry.id === id,
    )
  );
}

/**
 * Returns the new catalogue profile for a row that is still untouched, or null
 * for user-edited/custom/famous members.
 */
export function catalogueProfileUpdate(
  participant: TeamParticipantRow,
): CatalogueProfileUpdate | null {
  const currentHash = hashProfileText(participant.prompt);
  let targetId =
    typeof participant.catalogueId === "string"
      ? participant.catalogueId
      : null;
  let targetLanguage: "en" | "de" =
    participant.catalogueLanguage === "de" ? "de" : "en";

  if (targetId) {
    // Once the user edits a catalogue member the stored hash no longer matches
    // the prompt; do not overwrite their edit.
    if (
      participant.cataloguePromptHash &&
      participant.cataloguePromptHash !== currentHash
    ) {
      return null;
    }
  } else {
    const legacy = LEGACY_PROFILE_HASHES[currentHash];
    if (!legacy) return null;
    targetId = legacy.id;
    targetLanguage = legacy.language;
  }

  const entry = entryFor(targetId, targetLanguage);
  if (!entry) return null;
  const nextHash = hashProfileText(entry.prompt);
  if (nextHash === currentHash && entry.name === participant.name) return null;
  return {
    name: entry.name,
    prompt: entry.prompt,
    saying: entry.saying,
    catalogueId: entry.id,
    catalogueLanguage: targetLanguage,
    cataloguePromptHash: nextHash,
  };
}

const refreshingWorkspaces = new Map<string, Promise<number>>();

/** Brings untouched catalogue members in a workspace up to the current profiles. */
export async function refreshCatalogueProfiles(
  workspaceId: string,
): Promise<number> {
  if (!workspaceId) return 0;
  const active = refreshingWorkspaces.get(workspaceId);
  if (active) return active;
  const run = (async () => {
    const rows = await listTeamParticipants(workspaceId);
    let changed = 0;
    for (const participant of rows) {
      const update = catalogueProfileUpdate(participant);
      if (!update) continue;
      await saveTeamParticipant({
        id: participant.id,
        workspaceId: participant.workspaceId,
        name: update.name,
        prompt: update.prompt,
        saying: update.saying,
        model: participant.model ?? null,
        enabled: participant.enabled,
        catalogueId: update.catalogueId,
        catalogueLanguage: update.catalogueLanguage,
        cataloguePromptHash: update.cataloguePromptHash,
      });
      changed += 1;
    }
    return changed;
  })();
  refreshingWorkspaces.set(workspaceId, run);
  try {
    return await run;
  } finally {
    refreshingWorkspaces.delete(workspaceId);
  }
}

/** Test helper: forget in-flight refreshes. */
export function resetCatalogueProfileRefresh(): void {
  refreshingWorkspaces.clear();
}
