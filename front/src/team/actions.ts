import {
  DuplicateTeamMemberError,
  deleteTeamParticipant,
  listTeamParticipants,
  saveTeamParticipant,
} from "../db/workspaceDb";
import type { TeamParticipantRow } from "../db/dbTypes";
import type { TeamCatalogEntry } from "./catalogue";
import { createWorkspaceRootProvider } from "../workspace/workspaceRoot";
import { streamOf } from "../workspace/bytes";

const teamFileSlug = (name) =>
  String(name || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "member";

/** Writes one member's AGENTS.md into the workspace. */
export async function writeTeamMemberFile(
  workspaceId: string,
  path: string,
  prompt: string,
) {
  const root = createWorkspaceRootProvider(workspaceId);
  await root.connect().catch(() => {});
  try {
    await root.write(path, streamOf(prompt), { overwrite: true });
  } finally {
    root.close?.();
  }
}

/**
 * Writes a participant's AGENTS.md into the workspace and records the row. The
 * file is the source of truth: the runner re-reads it on every round, so editing
 * it changes the behaviour without re-importing the member.
 */
export async function addTeamMemberFromPrompt(
  workspaceId: string,
  name: string,
  prompt: string,
) {
  // Refuse a second member with the same name before the file is touched, so a
  // duplicate does not overwrite the role that is already there.
  const existing = await listTeamParticipants(workspaceId);
  const normalized = name.trim().toLowerCase();
  if (existing.some((member) => member.name.trim().toLowerCase() === normalized)) {
    throw new DuplicateTeamMemberError();
  }
  const root = createWorkspaceRootProvider(workspaceId);
  await root.connect().catch(() => {});
  const slug = teamFileSlug(name);
  const path = `/agents/${slug}/AGENTS.md`;
  try {
    await root.write(path, streamOf(prompt), { overwrite: true });
  } finally {
    root.close?.();
  }
  return saveTeamParticipant({
    workspaceId,
    name,
    prompt,
    sourcePath: path,
    enabled: true,
  });
}

/**
 * The `agents/<name>/AGENTS.md` files a workspace already contains. Walks the
 * root provider directly: a team file is a plain workspace path, not a mount.
 */
export async function listTeamFiles(workspaceId: string): Promise<string[]> {
  const provider = createWorkspaceRootProvider(workspaceId);
  await provider.connect().catch(() => {});
  const found: string[] = [];
  const walk = async (path: string, depth: number) => {
    if (found.length >= 100 || depth > 3) return;
    let entries: { name: string; kind: string }[] = [];
    try {
      entries = (await provider.list(path)).entries.map((entry) => ({
        name: entry.name,
        kind: entry.kind,
      }));
    } catch {
      return;
    }
    for (const entry of entries) {
      const child = path === "/" ? `/${entry.name}` : `${path}/${entry.name}`;
      if (entry.kind === "dir") {
        if (entry.name === ".git" || entry.name === "node_modules") continue;
        await walk(child, depth + 1);
        continue;
      }
      if (/^agents\/[^/]+\/AGENTS\.md$/i.test(child.slice(1))) found.push(child);
    }
  };
  try {
    await walk("/", 0);
    return found.sort();
  } catch {
    return [];
  } finally {
    provider.close?.();
  }
}

/**
 * Accepts suggestion-modal candidates: writes each file and records the member.
 * A candidate whose role is already in the team is skipped, so accepting the same
 * suggestion twice does not duplicate members or overwrite their files.
 */
export async function addSuggestedTeam(
  workspaceId: string,
  candidates: { name: string; prompt: string }[],
): Promise<{ added: number; skipped: number }> {
  const existing = await listTeamParticipants(workspaceId);
  const names = new Set(existing.map((member) => member.name.trim().toLowerCase()));
  const paths = new Set(
    existing.map((member) => member.sourcePath).filter(Boolean),
  );
  const missing = candidates.filter((candidate) => {
    const path = `/agents/${teamFileSlug(candidate.name)}/AGENTS.md`;
    return (
      !names.has(candidate.name.trim().toLowerCase()) && !paths.has(path)
    );
  });
  if (!missing.length) {
    return { added: 0, skipped: candidates.length };
  }

  const root = createWorkspaceRootProvider(workspaceId);
  await root.connect().catch(() => {});
  let added = 0;
  try {
    for (const candidate of missing) {
      const slug = teamFileSlug(candidate.name);
      const path = `/agents/${slug}/AGENTS.md`;
      try {
        await root.write(path, streamOf(candidate.prompt), { overwrite: true });
        await saveTeamParticipant({
          workspaceId,
          name: candidate.name,
          prompt: candidate.prompt,
          sourcePath: path,
          enabled: true,
        });
        added += 1;
      } catch (reason) {
        if (reason?.code !== "DUPLICATE_MEMBER") throw reason;
      }
    }
  } finally {
    root.close?.();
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

  const root = createWorkspaceRootProvider(workspaceId);
  await root.connect().catch(() => {});
  let added = 0;
  try {
    for (const entry of missing) {
      const path = `/agents/${entry.id}/AGENTS.md`;
      try {
        await root.write(path, streamOf(entry.prompt), { overwrite: true });
        await saveTeamParticipant({
          workspaceId,
          name: entry.name,
          prompt: entry.prompt,
          sourcePath: path,
          enabled: true,
        });
        added += 1;
      } catch (reason) {
        if (reason?.code !== "DUPLICATE_MEMBER") throw reason;
      }
    }
  } finally {
    root.close?.();
  }
  return { added, skipped: entries.length - added };
}

/**
 * Removes a member and its `AGENTS.md`. The file is deleted only when no other
 * member points at it, so a shared role file survives; the row goes in every case.
 */
export async function removeTeamMember(member: TeamParticipantRow): Promise<void> {
  await deleteTeamParticipant(member.id);
  if (!member.sourcePath) return;
  const siblings = await listTeamParticipants(member.workspaceId);
  if (siblings.some((row) => row.sourcePath === member.sourcePath)) return;
  const root = createWorkspaceRootProvider(member.workspaceId);
  await root.connect().catch(() => {});
  try {
    await root.remove(member.sourcePath, { recursive: false });
  } catch {
    // The row is already gone; a missing file must not fail the removal.
  } finally {
    root.close?.();
  }
}
