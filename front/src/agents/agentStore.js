import { useSyncExternalStore } from "react";

import { serviceOpencodeUrl } from "../apis/agentService";
import { opencodeDefaults } from "../apis/opencodeAgents";
import { clearAgentDrafts } from "./agentDrafts";
import { clearAgentFormHistory } from "./agentFormHistory";
import { clearAgentPermissionPolicies } from "./agentPermissionPolicies";
import { clearAgentPromptHistories } from "./agentPromptHistory";
import { clearAgentShellHistory } from "./agentShellHistory";

const STORAGE_KEY = "chatai.agents";

// Patches that mirror runtime/session state are not modifications of the
// agent itself, so they must not move its timestamp.
const SESSION_ONLY_FIELDS = new Set([
  "sessionId",
  "sessionSummaries",
  "serviceStatus",
  "serviceExpiresAt",
]);

const canStore = () => typeof localStorage !== "undefined";

const withTimestamps = (agent, now = Date.now()) => {
  const createdAt =
    Number.isFinite(agent.createdAt) && agent.createdAt > 0
      ? agent.createdAt
      : now;
  return {
    ...agent,
    createdAt,
    updatedAt:
      Number.isFinite(agent.updatedAt) && agent.updatedAt > 0
        ? agent.updatedAt
        : createdAt,
  };
};

const hydrate = (agent) => {
  if (!agent || typeof agent !== "object") return agent;
  // Older rows that were switched from the agent service to a direct server
  // kept the service id (the store merges shallowly). A direct URL that is not
  // the service proxy means the row is really direct, so clear the identity:
  // otherwise every request still goes to `/agents/<id>` and the tunnel.
  const directUrl =
    typeof agent.serverUrl === "string" &&
    /^https?:\/\//i.test(agent.serverUrl) &&
    !/\/agents\/[^/]+\/opencode\/?$/i.test(agent.serverUrl);
  const repaired =
    agent.serviceAgentId && directUrl
      ? {
          ...agent,
          serviceAgentId: null,
          serviceManaged: false,
          projectId: null,
        }
      : agent;
  return {
    ...withTimestamps(repaired),
    // Default-password agents follow front.json; only custom passwords are stored locally.
    password:
      agent.passwordSource === "custom"
        ? agent.password
        : opencodeDefaults().password,
  };
};

const load = () => {
  if (!canStore()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    let backfilled = false;
    const hydrated = parsed.map((agent) => {
      const next = hydrate(agent);
      if (
        next !== agent &&
        (next.createdAt !== agent.createdAt ||
          next.updatedAt !== agent.updatedAt ||
          next.serviceAgentId !== agent.serviceAgentId)
      ) {
        backfilled = true;
      }
      return next;
    });
    if (backfilled) {
      // Existing agents predate the timestamps; keep the inferred values so
      // they do not change again on the next load.
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(hydrated));
      } catch {
        // Ignore quota and privacy-mode failures.
      }
    }
    return hydrated;
  } catch {
    return [];
  }
};

let agents = load();
const listeners = new Set();

const persist = () => {
  if (!canStore()) return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(
        agents.map((agent) => {
          if (agent.passwordSource === "custom") return agent;
          const { password, ...rest } = agent;
          return rest;
        }),
      ),
    );
  } catch {
    // Ignore quota and privacy-mode failures.
  }
};

const emit = () => {
  for (const listener of listeners) listener();
};

// localStorage is shared by every tab, but this module keeps its own copy. Without this
// listener a second tab never learns about an agent that the first tab added: the
// workspace page prunes links for every agent id it does not know, so it would delete
// that agent's `workspace_agents` / `workspace_agent_sessions` rows on its next render.
const onStorage = (event) => {
  // A cleared localStorage reports `key: null`; both mean "re-read the store".
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  agents = load();
  emit();
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", onStorage);
}

export const getAgents = () => agents;

export const getAgent = (id) => agents.find((agent) => agent.id === id);

export const subscribeAgents = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const addAgent = (agent) => {
  agents = [...agents, hydrate(withTimestamps(agent))];
  persist();
  emit();
};

export const updateAgent = (id, patch) => {
  const now = Date.now();
  const changesMetadata = Object.keys(patch ?? {}).some(
    (key) => !SESSION_ONLY_FIELDS.has(key),
  );
  agents = agents.map((agent) =>
    agent.id === id
      ? {
          ...agent,
          ...patch,
          ...(changesMetadata ? { updatedAt: now } : {}),
        }
      : agent,
  );
  persist();
  emit();
};

/**
 * Apply an agent that came from the account copy (encrypted sync).
 *
 * Unlike `updateAgent` this does not move `updatedAt`: adopting a remote agent
 * is not a local modification. Bumping it would make the next `list()` produce a
 * different payload than the one just pulled, so every pull would look like a
 * fresh local edit and be pushed back forever. Device-only fields (the active
 * `sessionId`) are kept from the local entry, because the record never carries
 * them.
 */
export const applyAgentFromSync = (agent) => {
  if (!agent?.id) return;
  const next = hydrate(withTimestamps(agent));
  const existing = agents.find((entry) => entry.id === next.id);
  agents = existing
    ? agents.map((entry) =>
        entry.id === next.id ? { ...entry, ...next } : entry,
      )
    : [...agents, next];
  persist();
  emit();
};

// A deliberately stopped service agent must not return through reconciliation;
// `failed` does, because the service revives it on the next request.
const HIDDEN_SERVICE_STATUSES = new Set(["stopped", "terminated"]);

/**
 * Add the service's agents that this browser does not know yet.
 *
 * The service owns the container and the row, but the sidebar's list is local
 * metadata (sessions, pinning, workspace links), so an agent created from
 * another browser would otherwise never appear. Matching is by `serviceAgentId`
 * and by id, and a new entry uses the service id as its local id, so two
 * browsers converge on one row instead of importing the same agent twice.
 *
 * Existing entries keep their session, name and pinning; the service-owned
 * status and Slurm expiry are refreshed from the row.
 *
 * Returns the number of rows added.
 */
export const mergeServiceAgents = (rows) => {
  if (!Array.isArray(rows)) return 0;
  const added = [];
  const updates = new Map();
  const existing = new Map();
  for (const agent of agents) {
    existing.set(agent.id, agent);
    if (agent.serviceAgentId) existing.set(agent.serviceAgentId, agent);
  }
  for (const row of rows) {
    if (!row?.id) continue;
    const current = existing.get(row.id);
    if (current) {
      const serviceExpiresAt = row.slurm_expires_at || null;
      if (
        current.serviceStatus !== row.status ||
        (current.serviceExpiresAt ?? null) !== serviceExpiresAt
      ) {
        updates.set(current.id, {
          serviceStatus: row.status,
          serviceExpiresAt,
        });
      }
      continue;
    }
    if (HIDDEN_SERVICE_STATUSES.has(row.status)) continue;
    existing.set(row.id, { id: row.id });
    added.push(
      hydrate({
        id: row.id,
        name: row.name || "OpenCode agent",
        serviceAgentId: row.id,
        serviceManaged: true,
        serviceStatus: row.status,
        serviceExpiresAt: row.slurm_expires_at || null,
        serverUrl: serviceOpencodeUrl(row.id),
        projectId: row.project_id || undefined,
        local: true,
        passwordSource: "service",
        password: "",
        createdAt: Date.parse(row.created_at) || undefined,
        updatedAt: Date.parse(row.updated_at) || undefined,
      }),
    );
  }
  if (!added.length && !updates.size) return 0;
  agents = [
    ...agents.map((agent) => (updates.has(agent.id) ? { ...agent, ...updates.get(agent.id) } : agent)),
    ...added,
  ];
  persist();
  emit();
  return added.length;
};

/** Pin or unpin an agent; it moves between the pinned section and the agent list. */
export const setAgentPinned = (id, pinned) => {
  updateAgent(id, { pinned });
};

export const removeAgent = (id) => {
  agents = agents.filter((agent) => agent.id !== id);
  clearAgentDrafts(id);
  clearAgentFormHistory(id);
  clearAgentPermissionPolicies(id);
  clearAgentPromptHistories(id);
  clearAgentShellHistory(id);
  // Imported lazily: the DB module pulls in the workspace/agent layer. The workspace
  // links go with the agent here rather than waiting for a workspace page to prune
  // them, so removing an agent on any page detaches its sessions immediately.
  void import("../db/agentSessionCache")
    .then(({ removeAgentSessionCacheForAgent }) =>
      removeAgentSessionCacheForAgent(id),
    )
    .catch(() => {});
  void import("../db/workspaceDb")
    .then(({ removeWorkspaceAgentLinks }) => removeWorkspaceAgentLinks(id))
    .catch(() => {});
  persist();
  emit();
};

export function useAgents() {
  return useSyncExternalStore(subscribeAgents, getAgents, getAgents);
}

export function useAgent(id) {
  return useAgents().find((agent) => agent.id === id);
}
