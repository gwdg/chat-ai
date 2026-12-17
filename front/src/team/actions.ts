import {
  DuplicateTeamMemberError,
  deleteTeamParticipant,
  listTeamParticipants,
  saveTeamParticipant,
} from "../db/workspaceDb";
import type { TeamParticipantRow } from "../db/dbTypes";
import type { TeamCatalogEntry } from "./catalogue";
import { profileSayingFor } from "./sayings";
import { hashProfileText } from "./profileRefresh";
import { createWorkspaceRootProvider } from "../workspace/workspaceRoot";
import { streamOf } from "../workspace/bytes";

/** Writes a text file into a workspace; a saved team artifact lands under `design/`. */
export async function writeWorkspaceText(
  workspaceId: string,
  path: string,
  text: string,
) {
  const root = createWorkspaceRootProvider(workspaceId);
  await root.connect().catch(() => {});
  try {
    await root.write(path, streamOf(text), { overwrite: true });
  } finally {
    root.close?.();
  }
}

/**
 * Adds a member from a prompt. The prompt lives in the participant row, not as an
 * `agents/` file in the workspace: the team is the app's data, and a folder of
 * role files next to the user's own work was confusing.
 */
export async function addTeamMemberFromPrompt(
  workspaceId: string,
  name: string,
  prompt: string,
) {
  return saveTeamParticipant({
    workspaceId,
    name,
    prompt,
    enabled: true,
  });
}

/** Accepts suggestion-modal candidates; a role the team already has is skipped. */
export async function addSuggestedTeam(
  workspaceId: string,
  candidates: { name: string; prompt: string }[],
): Promise<{ added: number; skipped: number }> {
  const existing = await listTeamParticipants(workspaceId);
  const names = new Set(
    existing.map((member) => member.name.trim().toLowerCase()),
  );
  const missing = candidates.filter(
    (candidate) => !names.has(candidate.name.trim().toLowerCase()),
  );
  if (!missing.length) {
    return { added: 0, skipped: candidates.length };
  }

  let added = 0;
  for (const candidate of missing) {
    try {
      await saveTeamParticipant({
        workspaceId,
        name: candidate.name,
        prompt: candidate.prompt,
        saying: profileSayingFor("", candidate.name),
        enabled: true,
      });
      added += 1;
    } catch (reason) {
      // One colliding role must not abort the rest of the batch.
      if (reason?.code !== "DUPLICATE_MEMBER") throw reason;
    }
  }
  return { added, skipped: candidates.length - added };
}

/**
 * Adds the catalogue entries the user picked. A name the team already has is
 * skipped, and one refused entry never aborts the batch.
 */
export async function addCatalogueEntries(
  workspaceId: string,
  entries: TeamCatalogEntry[],
  language: "en" | "de" = "en",
): Promise<{ added: number; skipped: number }> {
  const existing = await listTeamParticipants(workspaceId);
  const keys = new Set(
    existing.flatMap((member) => [
      member.slug,
      String(member.name || "")
        .trim()
        .toLowerCase(),
    ]),
  );
  const missing = entries.filter(
    (entry) =>
      !keys.has(entry.id) && !keys.has(entry.name.trim().toLowerCase()),
  );
  if (!missing.length) return { added: 0, skipped: entries.length };

  let added = 0;
  for (const entry of missing) {
    try {
      await saveTeamParticipant({
        workspaceId,
        name: entry.name,
        prompt: entry.prompt,
        saying: entry.saying,
        catalogueId: entry.id,
        catalogueLanguage: language,
        cataloguePromptHash: hashProfileText(entry.prompt),
        enabled: true,
      });
      added += 1;
    } catch (reason) {
      if (reason?.code !== "DUPLICATE_MEMBER") throw reason;
    }
  }
  return { added, skipped: entries.length - added };
}

/** Removes a member. Its prompt is part of the row, so nothing else is deleted. */
export async function removeTeamMember(member: TeamParticipantRow): Promise<void> {
  await deleteTeamParticipant(member.id);
}
