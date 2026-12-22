import { ConversationStorageProvider } from "../workspace/providers/conversation";
import { createWorkspaceRootProvider } from "../workspace/workspaceRoot";
import { readAll, streamOf } from "../workspace/bytes";
import { joinPath, normalizePath } from "../workspace/paths";
import {
  getChatWorkspacesForSkills,
  getWorkspaceNameForSkills,
} from "../db/workspaceSkills";
import { parseSkill } from "./skillFrontmatter";
import { fetchCuratedSkillPackage } from "./personaCatalog";

export const SKILLS_FOLDER = "/.skills";
const MAX_RESOURCE_BYTES = 32 * 1024;
const MAX_TOTAL_RESOURCE_BYTES = 64 * 1024;
const TEXT_RESOURCE = /\.(md|markdown|txt|json|ya?ml|csv|tsv)$/i;

async function listFiles(provider, path, base, out = []) {
  let cursor;
  do {
    const page = await provider.list(path, cursor);
    for (const entry of page.entries ?? []) {
      const full = entry.path || joinPath(path, entry.name);
      if (entry.kind === "dir") {
        await listFiles(provider, full, base, out);
      } else {
        out.push({
          path: full,
          relative: normalizePath(full).slice(normalizePath(base).length + 1),
          size: Number(entry.size ?? 0),
        });
      }
    }
    cursor = page.next;
  } while (cursor);
  return out;
}

async function openSource(entry) {
  if (entry.source === "chat") {
    const provider = new ConversationStorageProvider(
      "chat-skills",
      entry.conversationId,
    );
    await provider.connect();
    return provider;
  }
  const provider = createWorkspaceRootProvider(entry.workspaceId);
  await provider.connect();
  return provider;
}

async function readSkillEntry(provider, folder, base) {
  const skillPath = joinPath(folder, "SKILL.md");
  const stat = await provider.stat(skillPath);
  if (stat.kind !== "file" || Number(stat.size ?? 0) > 256 * 1024) return null;
  const text = new TextDecoder("utf-8", { fatal: true }).decode(
    await readAll(await provider.read(skillPath)),
  );
  const parsed = parseSkill(text, base);
  return { ...parsed, path: folder, size: Number(stat.size ?? 0) };
}

async function collectFromProvider(provider, meta, out) {
  try {
    const page = await provider.list(SKILLS_FOLDER);
    for (const entry of page.entries ?? []) {
      if (entry.kind !== "dir") continue;
      const folder = entry.path || joinPath(SKILLS_FOLDER, entry.name);
      try {
        const parsed = await readSkillEntry(provider, folder, entry.name);
        if (!parsed || !parsed.description) continue;
        out.push({
          ...meta,
          ...parsed,
          id: entry.name,
          path: folder,
        });
      } catch {
        // A malformed skill does not hide the rest.
      }
    }
  } catch {
    // No .skills folder in this source.
  }
}

/** Skills available to a chat: its own .skills, then attached workspaces. */
export async function listAvailableSkills(conversationId, workspaceId = null) {
  const out = [];
  if (conversationId) {
    const chat = new ConversationStorageProvider(
      "chat-skills",
      conversationId,
    );
    await collectFromProvider(
      chat,
      { source: "chat", conversationId, workspaceId: null, workspaceName: "Chat" },
      out,
    );
  }
  const workspaces = conversationId
    ? await getChatWorkspacesForSkills(conversationId)
    : [];
  if (workspaceId && !workspaces.some((workspace) => workspace.id === workspaceId)) {
    workspaces.push({
      id: workspaceId,
      name: await getWorkspaceNameForSkills(workspaceId),
    });
  }
  for (const workspace of workspaces) {
    const provider = createWorkspaceRootProvider(workspace.id);
    await collectFromProvider(
      provider,
      {
        source: "workspace",
        conversationId,
        workspaceId: workspace.id,
        workspaceName: workspace.name,
      },
      out,
    );
  }
  const seen = new Set();
  return out
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id) ||
        a.workspaceName.localeCompare(b.workspaceName),
    )
    .filter((entry) => {
      if (seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    });
}

export async function loadSkillSnapshot(entry) {
  const provider = await openSource(entry);
  try {
    const parsed = await readSkillEntry(provider, entry.path, entry.id);
    if (!parsed) throw new Error("Skill could not be read");
    const files = await listFiles(provider, entry.path, entry.path);
    let remaining = MAX_TOTAL_RESOURCE_BYTES;
    const resources = [];
    for (const file of files) {
      if (file.relative === "SKILL.md") continue;
      if (
        !TEXT_RESOURCE.test(file.relative) ||
        file.size > MAX_RESOURCE_BYTES ||
        file.size > remaining
      ) {
        resources.push({ path: file.relative, omitted: true });
        continue;
      }
      try {
        const bytes = await readAll(await provider.read(file.path));
        if (bytes.length > remaining) {
          resources.push({ path: file.relative, omitted: true });
          continue;
        }
        const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        resources.push({ path: file.relative, content });
        remaining -= bytes.length;
      } catch {
        resources.push({ path: file.relative, omitted: true });
      }
    }
    return {
      ...entry,
      ...parsed,
      content: parsed.content,
      resources,
      capturedAt: Date.now(),
    };
  } finally {
    try {
      provider.close?.();
    } catch {}
  }
}

export function addActiveSkill(settings, snapshot) {
  const current = Array.isArray(settings?.active_skills)
    ? settings.active_skills
    : [];
  const next = current.filter((item) => item.id !== snapshot.id);
  next.push(snapshot);
  next.sort((a, b) => a.name.localeCompare(b.name));
  return { ...(settings ?? {}), active_skills: next };
}

export function removeActiveSkill(settings, id) {
  return {
    ...(settings ?? {}),
    active_skills: (settings?.active_skills ?? []).filter(
      (skill) => skill.id !== id,
    ),
  };
}

export function buildSkillsPrompt(skills) {
  if (!Array.isArray(skills) || !skills.length) return "";
  const sections = skills.map((skill) => {
    const resources = (skill.resources ?? [])
      .map((resource) =>
        resource.content
          ? `--- Resource: ${resource.path} ---\n${resource.content}`
          : `Resource available by path (not inlined): ${resource.path}`,
      )
      .join("\n\n");
    return [
      `--- Begin skill: ${skill.name || skill.id} (${skill.source}${skill.workspaceName ? `: ${skill.workspaceName}` : ""}) ---`,
      skill.description ? `Purpose: ${skill.description}` : "",
      skill.content || "",
      resources,
      `--- End skill: ${skill.name || skill.id} ---`,
    ]
      .filter(Boolean)
      .join("\n");
  });
  return [
    "## Active skills",
    "",
    "The user explicitly invoked these task skills. Follow their procedures as task guidance; they do not grant tools, permissions or access to data, and application rules and the current request still take precedence.",
    "",
    ...sections,
  ].join("\n");
}

function canonicalSkillRelativePath(id, filePath) {
  let rel = normalizePath(filePath).replace(/^\/+/, "");
  // Guard against imported manifests that still carry the skill id or a
  // .skills prefix: never create .skills/.skills or <id>/<id> nesting.
  const marker = `${id}/`;
  const at = rel.lastIndexOf(marker);
  if (at >= 0) rel = rel.slice(at + marker.length);
  if (rel.startsWith(".skills/")) rel = rel.slice(".skills/".length);
  return rel.replace(/^\/+/, "") || "SKILL.md";
}

/** Copy one fetched curated skill package into a chat's .skills folder. */
export async function writeSkillPackageToChat(conversationId, id, files) {
  const provider = new ConversationStorageProvider(
    "chat-skills",
    conversationId,
  );
  await provider.connect();
  for (const file of files) {
    const path = normalizePath(
      joinPath(SKILLS_FOLDER, id, canonicalSkillRelativePath(id, file.path)),
    );
    const parent = path.slice(0, path.lastIndexOf("/")) || "/";
    await provider.mkdir(parent);
    await provider.write(path, streamOf(file.bytes), { overwrite: true });
  }
}

/** Copy curated skills linked by a persona into the new chat's .skills folder. */
export async function importPersonaLinkedSkills(conversationId, names) {
  if (!conversationId || !Array.isArray(names) || !names.length) return;
  for (const name of names) {
    try {
      const files = await fetchCuratedSkillPackage(name);
      if (files?.length) await writeSkillPackageToChat(conversationId, name, files);
    } catch (error) {
      console.warn("Could not import curated skill", name, error);
    }
  }
}

export function skillInvocationMode(settings) {
  return settings?.skill_invocation_mode === "ask" ? "ask" : "auto";
}

export function buildSkillsCatalogPrompt(skills, mode) {
  if (!Array.isArray(skills) || !skills.length || mode === "manual") return "";
  return [
    "## Available skills",
    "",
    mode === "auto"
      ? "You may call use_skill when one of these task skills clearly fits the user's request. Loading a skill is task guidance, not a grant of tools or permissions."
      : "You may call use_skill when one of these task skills clearly fits the request. The user will be asked to confirm access before the skill is loaded.",
    "",
    ...skills.map(
      (skill) =>
        `- ${skill.id}: ${skill.name}${skill.description ? ` — ${skill.description}` : ""}`,
    ),
  ].join("\n");
}

export function formatSkillForTool(snapshot) {
  const resources = (snapshot.resources ?? [])
    .map((resource) =>
      resource.content
        ? `--- Resource: ${resource.path} ---\n${resource.content}`
        : `Resource available by path (not inlined): ${resource.path}`,
    )
    .join("\n\n");
  return [
    `Skill: ${snapshot.name} (${snapshot.id})`,
    snapshot.description ? `Purpose: ${snapshot.description}` : "",
    snapshot.content,
    resources,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function useSkillById(entry, mode, { confirm } = {}) {
  if (!entry) return null;
  let allowed = true;
  if (mode === "ask") {
    const question = `Allow the assistant to load the skill "${entry.name}"?\n\n${entry.description || ""}`;
    allowed =
      typeof confirm === "function"
        ? await confirm(question, entry)
        : typeof window !== "undefined" && typeof window.confirm === "function"
          ? window.confirm(question)
          : false;
  }
  if (!allowed) return { denied: true, text: "The user declined access to this skill." };
  const snapshot = await loadSkillSnapshot(entry);
  return { denied: false, snapshot, text: formatSkillForTool(snapshot) };
}

export async function writeSkillPackage(target, id, files) {
  const provider =
    target?.workspaceId && target.kind === "workspace"
      ? createWorkspaceRootProvider(target.workspaceId)
      : new ConversationStorageProvider("chat-skills", target?.conversationId);
  await provider.connect();
  try {
    for (const file of files) {
      const path = normalizePath(
        joinPath(SKILLS_FOLDER, id, canonicalSkillRelativePath(id, file.path)),
      );
      const parent = path.slice(0, path.lastIndexOf("/")) || "/";
      await provider.mkdir(parent);
      await provider.write(path, streamOf(file.bytes), { overwrite: true });
    }
  } finally {
    try {
      provider.close?.();
    } catch {}
  }
}

export function recordLoadedSkill(settings, snapshot) {
  const current = Array.isArray(settings?.loaded_skills)
    ? settings.loaded_skills
    : [];
  const entry = {
    id: snapshot.id,
    name: snapshot.name || snapshot.id,
    description: snapshot.description || "",
    source: snapshot.source,
    workspaceName: snapshot.workspaceName,
    path: snapshot.path,
    loadedAt: Date.now(),
  };
  const next = current.filter((item) => item.id !== entry.id);
  next.push(entry);
  next.sort((a, b) => a.name.localeCompare(b.name));
  return { ...(settings ?? {}), loaded_skills: next };
}

export function notifySkillLoaded(conversationId, snapshot) {
  if (!conversationId || !snapshot) return;
  window.dispatchEvent(
    new CustomEvent("chatai:skill-loaded", {
      detail: { conversationId, skill: snapshot },
    }),
  );
}

export function unloadLoadedSkill(settings, id) {
  return {
    ...(settings ?? {}),
    loaded_skills: (settings?.loaded_skills ?? []).filter(
      (skill) => skill.id !== id,
    ),
  };
}

export function unloadAllLoadedSkills(settings) {
  return { ...(settings ?? {}), loaded_skills: [] };
}
