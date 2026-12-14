import { saveTeamParticipant } from "../db/workspaceDb";
import { createWorkspaceRootProvider } from "../workspace/workspaceRoot";
import { streamOf } from "../workspace/bytes";
import { starterPromptPath, starterTeamFor } from "./starterTeam";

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
 * Adds the five starter members. The files are written in the interface language
 * they are created in; the runtime still enforces the workspace's answer language.
 */
export async function addStarterTeam(
  workspaceId: string,
  language: "en" | "de" = "en",
) {
  const root = createWorkspaceRootProvider(workspaceId);
  await root.connect().catch(() => {});
  try {
    for (const seed of starterTeamFor(language)) {
      const path = `/${starterPromptPath(seed.slug)}`;
      await root.write(path, streamOf(seed.prompt), { overwrite: true });
      await saveTeamParticipant({
        workspaceId,
        name: seed.name,
        prompt: seed.prompt,
        sourcePath: path,
        enabled: true,
      });
    }
  } finally {
    root.close?.();
  }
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

/** Accepts suggestion-modal candidates: writes each file and records the member. */
export async function addSuggestedTeam(
  workspaceId: string,
  candidates: { name: string; prompt: string }[],
) {
  const root = createWorkspaceRootProvider(workspaceId);
  await root.connect().catch(() => {});
  try {
    for (const candidate of candidates) {
      const slug = teamFileSlug(candidate.name);
      const path = `/agents/${slug}/AGENTS.md`;
      await root.write(path, streamOf(candidate.prompt), { overwrite: true });
      await saveTeamParticipant({
        workspaceId,
        name: candidate.name,
        prompt: candidate.prompt,
        sourcePath: path,
        enabled: true,
      });
    }
  } finally {
    root.close?.();
  }
}
