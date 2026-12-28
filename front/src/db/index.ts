import Dexie, { Table } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useState } from 'react'
import {v4 as uuidv4} from 'uuid';
import { deleteAllWorkspaces, deleteWorkspace } from '../agent/workspace'
import i18n from '../i18n'
import { isArcanasEnabled } from '../utils/modules'
import { notifyConversationMoved } from '../utils/conversationEvents'
import { defaultCapabilities } from '../workspace/capabilities'
import { SHARED_BROWSER_STORAGE_ID, workspaceBrowserStorageId } from '../workspace/browserStorage'
import { chatStorageSourceId } from '../workspace/chatStorage'
import { collapseDuplicateWorkspaceNodes } from './workspaceTreeDedupe'

import type { 
  ConversationRow, 
  MessageRow, 
  ContentItemRow, 
  FileMetaRow, 
  FileDataRow, 
  HydratedMessage,
  ConversationSettings,
  MessageInput,
  MessageRole,
  ContentItemInput,
  FolderRow,
  FeedbackRow,
  PersonaInfo,
  WorkspaceRow,
  WorkspaceSourceRow,
  WorkspaceHandleRow,
  TransferJobRow,
  WorkspaceMountRow,
  WorkspaceChatRow,
  WorkspaceAgentRow,
  WorkspaceAgentSessionRow,
  TeamParticipantRow,
  AgentSessionRow,
  AgentSessionMessageRow,
  WorkspaceNodeRow,
  WorkspaceBlobRow,
  WorkspaceFileReferenceRow,
  SyncMetaRow,
  SyncRecordRow,
  ConversationInstructionsRow
} from "./dbTypes"

// ---------- Dexie DB ----------

export class AppDB extends Dexie {
  conversations!: Table<ConversationRow, string>
  messages!: Table<MessageRow, string>
  content_items!: Table<ContentItemRow, string>
  files_meta!: Table<FileMetaRow, string>
  files_data!: Table<FileDataRow, string>
  folders!: Table<FolderRow, string>
  workspaces!: Table<WorkspaceRow, string>
  workspace_sources!: Table<WorkspaceSourceRow, string>
  workspace_handles!: Table<WorkspaceHandleRow, string>
  workspace_transfers!: Table<TransferJobRow, string>
  workspace_mounts!: Table<WorkspaceMountRow, string>
  workspace_chats!: Table<WorkspaceChatRow, string>
  workspace_agents!: Table<WorkspaceAgentRow, string>
  workspace_agent_sessions!: Table<WorkspaceAgentSessionRow, string>
  workspace_participants!: Table<TeamParticipantRow, string>
  agent_sessions!: Table<AgentSessionRow, string>
  agent_session_messages!: Table<AgentSessionMessageRow, string>
  workspace_nodes!: Table<WorkspaceNodeRow, string>
  workspace_blobs!: Table<WorkspaceBlobRow, string>
  workspace_file_references!: Table<WorkspaceFileReferenceRow, string>
  sync_meta!: Table<SyncMetaRow, string>
  sync_records!: Table<SyncRecordRow, [string, string]>
  conversation_instructions!: Table<ConversationInstructionsRow, string>

  constructor() {
    super('app-conversations-db')
    // Indexes:
    // - conversations: order by lastModified quickly; search by title if needed
    // - messages: fast range queries by conversation + idx
    // - files_meta: link to conversation/message; fast lookup per conversation
    // - files_data: keyed by id
    this.version(2).stores({
      conversations: 'id, lastModified, createdAt, title',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
    })

    this.version(3).stores({
      conversations: 'id, lastModified, createdAt, title, folderId, [folderId+lastModified]',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
      folders: 'id, name, createdAt'
    }).upgrade(async tx => {
      await tx.table('conversations').toCollection().modify((conv: any) => {
        if (typeof conv.folderId === 'undefined') {
          conv.folderId = null;
        }
      });
    });

    this.version(4).stores({
      conversations: 'id, lastModified, createdAt, title, folderId, [folderId+lastModified]',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
      folders: 'id, name, createdAt'
    }).upgrade(async tx => {
      await tx.table('conversations').toCollection().modify((conv: any) => {
        if (typeof conv.hasFirstPrompt === 'undefined') {
          conv.hasFirstPrompt = true;
        }
      });
    });

    this.version(5).stores({
      conversations: 'id, lastModified, createdAt, title, folderId, [folderId+lastModified]',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
      folders: 'id, name, createdAt'
    }).upgrade(async tx => {
      await tx.table('conversations').toCollection().modify((conv: any) => {
        if (typeof conv.lastOpenedAt === 'undefined') {
          conv.lastOpenedAt = conv.lastModified ?? conv.createdAt ?? Date.now();
        }
      });
    });

    this.version(6).stores({
      conversations: 'id, lastModified, createdAt, title, folderId, [folderId+lastModified]',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
      folders: 'id, name, createdAt',
      workspaces: 'id, lastModified, name',
      workspace_sources: 'id, workspaceId, kind, [workspaceId+kind]',
      workspace_handles: 'sourceId',
      workspace_transfers: 'id, workspaceId, status, createdAt'
    });

    this.version(7).stores({
      conversations: 'id, lastModified, createdAt, title, folderId, [folderId+lastModified]',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
      folders: 'id, name, createdAt',
      workspaces: 'id, lastModified, name',
      workspace_sources: 'id, workspaceId, kind, [workspaceId+kind]',
      workspace_handles: 'sourceId',
      workspace_transfers: 'id, workspaceId, status, createdAt',
      workspace_mounts: 'id, workspaceId, sourceId, [workspaceId+path]',
      workspace_chats: 'id, workspaceId, conversationId, [workspaceId+conversationId]'
    });

    this.version(8).stores({
      conversations: 'id, lastModified, createdAt, title, folderId, [folderId+lastModified]',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
      folders: 'id, name, createdAt',
      workspaces: 'id, lastModified, name',
      workspace_sources: 'id, workspaceId, kind, [workspaceId+kind]',
      workspace_handles: 'sourceId',
      workspace_transfers: 'id, workspaceId, status, createdAt',
      workspace_mounts: 'id, workspaceId, sourceId, [workspaceId+path]',
      workspace_chats: 'id, workspaceId, conversationId, [workspaceId+conversationId]',
      workspace_nodes: 'id, sourceId, path, [sourceId+path], [sourceId+parentPath]',
      workspace_blobs: 'id, sourceId'
    });

    this.version(9).stores({
      conversations: 'id, lastModified, createdAt, title, folderId, [folderId+lastModified]',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
      folders: 'id, name, createdAt',
      workspaces: 'id, lastModified, name',
      workspace_sources: 'id, workspaceId, kind, [workspaceId+kind]',
      workspace_handles: 'sourceId',
      workspace_transfers: 'id, workspaceId, status, createdAt',
      workspace_mounts: 'id, workspaceId, sourceId, [workspaceId+path]',
      workspace_chats: 'id, workspaceId, conversationId, [workspaceId+conversationId]',
      workspace_nodes: 'id, sourceId, path, [sourceId+path], [sourceId+parentPath]',
      workspace_blobs: 'id, sourceId',
      workspace_file_references: 'id, conversationId, workspaceId, sourceId, nodeId'
    });

    this.version(10).stores({
      conversations: 'id, lastModified, createdAt, title, folderId, [folderId+lastModified]',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
      folders: 'id, name, createdAt',
      workspaces: 'id, lastModified, name',
      workspace_sources: 'id, workspaceId, kind, [workspaceId+kind]',
      workspace_handles: 'sourceId',
      workspace_transfers: 'id, workspaceId, status, createdAt',
      workspace_mounts: 'id, workspaceId, sourceId, [workspaceId+path]',
      workspace_chats: 'id, workspaceId, conversationId, [workspaceId+conversationId]',
      workspace_nodes: 'id, sourceId, path, [sourceId+path], [sourceId+parentPath]',
      workspace_blobs: 'id, sourceId',
      workspace_file_references: 'id, conversationId, workspaceId, sourceId, nodeId'
    }).upgrade(async (tx) => {
      if (!isArcanasEnabled()) return;
      const workspaces = await tx.table('workspaces').toArray();
      const sources = tx.table('workspace_sources');
      for (const workspace of workspaces) {
        const existing = await sources
          .where('[workspaceId+kind]')
          .equals([workspace.id, 'arcana-filesystem'])
          .first();
        if (existing) continue;
        const now = Date.now();
        await sources.add({
          id: uuidv4(),
          workspaceId: workspace.id,
          kind: 'arcana-filesystem',
          label: i18n.t('workspace.kind_arcana-filesystem'),
          config: {},
          capabilities: defaultCapabilities('arcana-filesystem'),
          readOnly: false,
          status: 'offline',
          createdAt: now,
          lastModified: now,
        });
      }
    });

    this.version(11).stores({
      conversations: 'id, lastModified, createdAt, title, folderId, [folderId+lastModified]',
      messages: 'id, conversationId, [conversationId+idx], idx, createdAt',
      content_items: 'id, messageId, [messageId+idx], idx, type',
      files_meta: 'id, conversationId, type, size, name',
      files_data: 'id',
      folders: 'id, name, createdAt',
      workspaces: 'id, lastModified, name',
      workspace_sources: 'id, workspaceId, kind, [workspaceId+kind]',
      workspace_handles: 'sourceId',
      workspace_transfers: 'id, workspaceId, status, createdAt',
      workspace_mounts: 'id, workspaceId, sourceId, [workspaceId+path]',
      workspace_chats: 'id, workspaceId, conversationId, [workspaceId+conversationId]',
      workspace_nodes: 'id, sourceId, path, [sourceId+path], [sourceId+parentPath]',
      workspace_blobs: 'id, sourceId',
      workspace_file_references: 'id, conversationId, workspaceId, sourceId, nodeId'
    }).upgrade(async (tx) => {
      const now = Date.now();
      const workspaces = await tx.table('workspaces').toArray();
      const sources = tx.table('workspace_sources');
      for (const workspace of workspaces) {
        const existing = await sources
          .where('[workspaceId+kind]')
          .equals([workspace.id, 'browser'])
          .first();
        if (existing) continue;
        await sources.add({
          id: uuidv4(),
          workspaceId: workspace.id,
          kind: 'browser',
          label: i18n.t('workspace.source_browser_label'),
          config: { storage: 'indexeddb' },
          capabilities: defaultCapabilities('browser'),
          readOnly: false,
          status: 'offline',
          createdAt: now,
          lastModified: now,
        });
      }

      // Every browser source and every workspace root now uses one shared IndexedDB tree.
      const allSources = await sources.toArray();
      const browserSourceIds = new Set(
        allSources
          .filter((source: any) => source.kind === 'browser')
          .map((source: any) => source.id),
      );
      const nodesTable = tx.table('workspace_nodes');
      const blobsTable = tx.table('workspace_blobs');
      const refsTable = tx.table('workspace_file_references');
      const nodes = await nodesTable.toArray();
      const candidates = nodes.filter(
        (node: any) =>
          node.sourceId !== SHARED_BROWSER_STORAGE_ID &&
          (browserSourceIds.has(node.sourceId) ||
            String(node.sourceId).startsWith('workspace-root:')),
      );
      if (!candidates.length) return;

      const keepByPath = new Map<string, any>();
      const dropToKeep = new Map<string, string>();
      for (const node of candidates) {
        const kept = keepByPath.get(node.path);
        if (!kept) keepByPath.set(node.path, node);
        else dropToKeep.set(node.id, kept.id);
      }
      const keepIds = new Set(
        [...keepByPath.values()].map((node: any) => node.id),
      );
      const dropIds = candidates
        .filter((node: any) => !keepIds.has(node.id))
        .map((node: any) => node.id);

      await refsTable.toCollection().modify((reference: any) => {
        if (dropToKeep.has(reference.nodeId)) {
          reference.nodeId = dropToKeep.get(reference.nodeId);
        }
        if (keepIds.has(reference.nodeId)) {
          reference.sourceId = SHARED_BROWSER_STORAGE_ID;
        }
      });

      if (dropIds.length) {
        await nodesTable.bulkDelete(dropIds);
        await blobsTable.bulkDelete(dropIds);
      }
      for (const node of keepByPath.values()) {
        await nodesTable.update(node.id, {
          sourceId: SHARED_BROWSER_STORAGE_ID,
        });
      }
      const blobs = await blobsTable.toArray();
      for (const blob of blobs) {
        if (keepIds.has(blob.id)) {
          await blobsTable.update(blob.id, {
            sourceId: SHARED_BROWSER_STORAGE_ID,
          });
        }
      }
    });

    this.version(12).stores({
      workspace_agents: 'id, workspaceId, agentId, [workspaceId+agentId]',
    });

    this.version(13).stores({
      workspace_agent_sessions:
        'id, workspaceId, agentId, sessionId, [workspaceId+agentId], [workspaceId+agentId+sessionId]',
    });

    this.version(14).stores({
      agent_sessions: 'id, agentId, sessionId, [agentId+sessionId]',
      agent_session_messages:
        'id, agentId, sessionId, [agentId+sessionId], [agentId+sessionId+position]',
    });

    // `arcana_v2` / `remote_file_access` were renamed to `arcana_tools`. Chats
    // store their tool toggles inline, so old rows are rewritten once here.
    this.version(15).stores({}).upgrade(async (tx) => {
      const conversations = tx.table('conversations');
      await conversations.toCollection().modify((conversation) => {
        migrateLegacyToolKeys(conversation?.settings);
      });
    });

    // v11 merged every browser source and workspace root into one shared tree.
    // Each workspace gets its own tree now: copy what the shared tree holds into
    // every workspace, so no workspace loses the files it could already see,
    // point that workspace's file references at its copy, then drop the shared
    // rows. Provenance was lost in v11, so the copy is the safest isolation.
    this.version(16).stores({}).upgrade(isolateWorkspaceBrowserStorage);

    // A migration must never change a consent flag. No stored row can tell the old opt-in
    // default from an explicit opt-out, so v17 leaves `settings.tools.browser_storage` and
    // every other row value exactly as it is. The version stays registered so PR builds that
    // already opened as v17 do not hit a downgrade error.
    this.version(17).stores({}).upgrade(preserveStorageConsent);

    // Encrypted sync bookkeeping: the vault header cache, the per-device id and
    // the last remote revision each local record agreed on. None of it is
    // exported and none of it holds key material — only `{rev, hash}` pairs.
    this.version(18).stores({
      sync_meta: 'key',
      sync_records: '[namespace+id], namespace',
    });

    // A synced workspace used to write its tree under a derived id instead of
    // reusing the row already at that path, so one file was listed twice. Keep
    // one row per path (the one that holds the bytes), point chat references at
    // it and drop the extra blobs. New duplicates are prevented by
    // `applyWorkspaceBundle`.
    this.version(19).stores({}).upgrade(collapseDuplicateWorkspaceNodesUpgrade);

    // `back` no longer proxies the legacy Arcana REST API, so the `arcana` and
    // `arcana-filesystem` drives cannot be read. Their files lived in the old
    // service, never in this database; only the source rows and their mounts are
    // left over, and a source without a provider would break the workspace page.
    this.version(20).stores({}).upgrade(removeLegacyArcanaSourcesUpgrade);

    // The /AGENTS.md snapshot a chat captured when it started. It is separate
    // from the conversation row so capturing it never competes with autosave or
    // bumps lastModified.
    this.version(21).stores({
      conversation_instructions: 'conversationId',
    });

    // AI team members of a workspace (the right panel's "Team" tab). The rows are
    // workspace-scoped, never indexed by conversation: a participant answers in
    // every chat attached to its workspace.
    this.version(22).stores({
      workspace_participants:
        'id, workspaceId, slug, [workspaceId+slug], [workspaceId+enabled]',
    });

    // The team's prompts used to live as `agents/<slug>/AGENTS.md` files inside the
    // workspace, which put app data next to the user's own work. Adopt the file text
    // into the row, clear the path, and remove the role file the app owned (only the
    // exact `agents/<slug>/AGENTS.md` of that member; anything else stays).
    this.version(22).upgrade(async () => {
      const participants = await this.table("workspace_participants").toArray();
      for (const member of participants) {
        if (!member.sourcePath) continue;
        const path = String(member.sourcePath).startsWith("/")
          ? member.sourcePath
          : `/${member.sourcePath}`;
        const sourceId = `workspace-browser:${member.workspaceId}`;
        const nodes = await this.table("workspace_nodes")
          .where("[sourceId+path]")
          .equals([sourceId, path])
          .toArray();
        const node = nodes.sort((a, b) => (a.id < b.id ? -1 : 1))[0];
        let prompt = member.prompt;
        if (node) {
          const blob = await this.table("workspace_blobs").get(node.id);
          if (blob?.data) {
            const text = new TextDecoder().decode(blob.data);
            if (text.trim()) prompt = text;
          }
        }
        await this.table("workspace_participants").update(member.id, {
          prompt,
          sourcePath: null,
        });
        if (!node) continue;
        if (
          path.toLowerCase() !==
          `/agents/${member.slug}/AGENTS.md`.toLowerCase()
        ) {
          continue;
        }
        await this.table("workspace_blobs").delete(node.id).catch(() => {});
        await this.table("workspace_nodes").delete(node.id).catch(() => {});
        for (const dir of [`/agents/${member.slug}`, "/agents"]) {
          const children = await this.table("workspace_nodes")
            .where("[sourceId+parentPath]")
            .equals([sourceId, dir])
            .count();
          if (children) break;
          const rows = await this.table("workspace_nodes")
            .where("[sourceId+path]")
            .equals([sourceId, dir])
            .toArray();
          for (const row of rows) {
            await this.table("workspace_nodes").delete(row.id);
          }
        }
      }
    });
  }
}

/**
 * Moves the data of the pre-v16 shared browser tree into every workspace's own
 * tree. Runs inside the Dexie v16 upgrade transaction.
 */
export async function isolateWorkspaceBrowserStorage(tx: any) {
  const nodesTable = tx.table('workspace_nodes');
  const blobsTable = tx.table('workspace_blobs');
  const refsTable = tx.table('workspace_file_references');
  const workspaces = await tx.table('workspaces').toArray();
  const sharedNodes = await nodesTable
    .where('sourceId')
    .equals(SHARED_BROWSER_STORAGE_ID)
    .toArray();
  if (!sharedNodes.length) return;

  for (const workspace of workspaces) {
    const treeId = workspaceBrowserStorageId(workspace.id);
    const existingPaths = new Set(
      (await nodesTable.where('sourceId').equals(treeId).toArray()).map(
        (node: any) => node.path,
      ),
    );
    const copied = new Map<string, string>();
    const nodes: any[] = [];
    const blobs: any[] = [];
    const flush = async () => {
      if (nodes.length) await nodesTable.bulkPut(nodes.splice(0));
      if (blobs.length) await blobsTable.bulkPut(blobs.splice(0));
    };
    for (const node of sharedNodes) {
      // A tree that already has this path keeps its own row.
      if (existingPaths.has(node.path)) continue;
      const id = uuidv4();
      copied.set(node.id, id);
      nodes.push({ ...node, id, sourceId: treeId });
      if (node.kind === 'file') {
        const blob = await blobsTable.get(node.id);
        if (blob) blobs.push({ ...blob, id, sourceId: treeId });
      }
      if (nodes.length >= 100) await flush();
    }
    await flush();

    const references = await refsTable
      .where('workspaceId')
      .equals(workspace.id)
      .toArray();
    for (const reference of references) {
      if (reference.sourceId !== SHARED_BROWSER_STORAGE_ID) continue;
      const nodeId = copied.get(reference.nodeId);
      if (!nodeId) continue;
      await refsTable.update(reference.id, { sourceId: treeId, nodeId });
    }
  }

  const sharedIds = sharedNodes.map((node: any) => node.id);
  await nodesTable.bulkDelete(sharedIds);
  await blobsTable.bulkDelete(sharedIds);
}

/**
 * Renames the pre-rename tool toggles (`arcana_v2`, `remote_file_access`) to
 * `arcana_tools` in a conversation's settings object. Mutates and returns it:
 * an explicit `arcana_tools` value wins over a legacy one, and legacy keys are
 * always removed so nothing reads two switches.
 */
export function migrateLegacyToolKeys(settings: any) {
  const tools = settings?.tools;
  if (!tools || typeof tools !== 'object' || Array.isArray(tools)) return settings;
  if (tools.arcana_tools === undefined) {
    const legacy =
      tools.arcana_v2 !== undefined ? tools.arcana_v2 : tools.remote_file_access;
    if (legacy !== undefined) tools.arcana_tools = legacy;
  }
  delete tools.arcana_v2;
  delete tools.remote_file_access;
  return settings;
}

/**
 * The Dexie v17 upgrade, and deliberately a no-op: a migration must never change
 * a consent flag. A row that stored `browser_storage: false` (the old opt-in
 * default) is indistinguishable from an explicit opt-out, so row values stay as
 * they are. Absent values read as enabled through `storageAccessEnabled`.
 */
export async function preserveStorageConsent(_tx: any) {}

/**
 * The Dexie v19 upgrade: one row per path in every workspace tree, so a file a
 * pull once wrote twice is listed once. Runs inside the version-change
 * transaction, which has every table in scope.
 */
export async function collapseDuplicateWorkspaceNodesUpgrade(tx: any) {
  await collapseDuplicateWorkspaceNodes({
    nodes: tx.table('workspace_nodes'),
    blobs: tx.table('workspace_blobs'),
    refs: tx.table('workspace_file_references'),
  })
}

/**
 * The Dexie v20 upgrade: remove the retired Arcana drives and every mount that
 * pointed at them. `back` no longer serves `/arcana-tools/*` or `/remote-files`,
 * so a row of either kind has no provider; the old files stayed in the legacy
 * service and were never copied into this database.
 */
export async function removeLegacyArcanaSourcesUpgrade(tx: any) {
  const sources = tx.table('workspace_sources')
  const legacy = await sources
    .where('kind')
    .anyOf(['arcana', 'arcana-filesystem'])
    .toArray()
  if (!legacy.length) return
  const ids = legacy.map((source: any) => source.id)
  await sources.bulkDelete(ids)
  const mounts = tx.table('workspace_mounts')
  const mountRows = await mounts.where('sourceId').anyOf(ids).toArray()
  if (mountRows.length) {
    await mounts.bulkDelete(mountRows.map((mount: any) => mount.id))
  }
}

export const db = new AppDB()

// ---------- Utilities ----------

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  // Simple fallback
  return uuidv4();
}

function conversationHasPrompt(messages: Array<{ role?: MessageRole, content?: any }> = []): boolean {
  for (const message of messages) {
    if (message?.role !== 'user') continue;
    const content = message.content;
    if (typeof content === 'string') {
      if (content.trim().length > 0) return true;
      continue;
    }
    if (Array.isArray(content)) {
      for (const item of content) {
        if (!item) continue;
        if (item.type === 'text') {
          if ((item.text ?? '').trim().length > 0) return true;
        } else {
          return true;
        }
      }
    }
  }
  return false;
}

// ---------- Low-level helpers ----------

async function hydrateConversation(conversationId: string) {
  // Get conversation
  const convo = await db.conversations.get(conversationId)
  if (!convo) return null

  // Get all messages ordered by idx
  const messages = await db.messages
    .where('[conversationId+idx]')
    .between([conversationId, Dexie.minKey], [conversationId, Dexie.maxKey])
    .sortBy('idx')

  // Get all message IDs
  const messageIds = messages.map(m => m.id)

  // Get all content items for those messages, ordered within messages
  const allContentItems = await db.content_items
    .where('messageId')
    .anyOf(messageIds)
    .sortBy('idx')

  // Get all file IDs referenced by content items
  const fileIds = allContentItems
    .filter(ci => ci.type === 'file' && ci.fileId)
    .map(ci => ci.fileId!)

  // Fetch file meta for those files
  const fileMetaRows = fileIds.length > 0
    ? await db.files_meta.where('id').anyOf(fileIds).toArray()
    : []

  const filesById = new Map(fileMetaRows.map(f => [f.id, f]))

  // Group content items by messageId
  const contentByMessage = new Map<string, any[]>()
  for (const ci of allContentItems) {
    let items = contentByMessage.get(ci.messageId)
    if (!items) {
      items = []
      contentByMessage.set(ci.messageId, items)
    }
    if (ci.type === 'text') {
      items.push({
        type: 'text',
        text: ci.text ?? ''
      })
    }
    else if (ci.type === 'file') {
      items.push({
        type: 'file',
        fileId: ci.fileId,
      })
    }
    else if (ci.type === 'form' && ci.form) {
      items.push({
        type: 'form',
        form: { ...ci.form },
      })
    }
  }

  // Build hydrated messages
  const hydratedMessages: HydratedMessage[] = messages.map(m => ({
    id: m.id,
    conversationId: m.conversationId,
    idx: m.idx,
    role: m.role,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
    meta: m.meta,
    content: contentByMessage.get(m.id) || [],
    feedback: m.feedback
  }))

  return {
    ...convo,
    messages: hydratedMessages
  }
}

// ---------- Public API ----------

// Create a new conversation with optional initial settings and messages
export async function createConversation(params: {
  title?: string
  settings: ConversationSettings
  messages?: MessageInput[],
  id?: string, // for import
  folderId?: string | null
  hasFirstPrompt?: boolean
  isMetaChat?: boolean
  persona?: PersonaInfo | null
  /** Import/sync: keep the original creation time instead of stamping `now`. */
  createdAt?: number
}) {
  const id = params?.id ?? newId()
  const now = Date.now()
  const createdAt =
    Number.isFinite(params.createdAt) && params.createdAt! > 0
      ? params.createdAt!
      : now
  const title = params.title
  const settings = params.settings
  const messages = params.messages ?? []
  const folderId = params.folderId ?? null
  const hasFirstPrompt = params.hasFirstPrompt ?? conversationHasPrompt(messages);

  await db.transaction('rw', db.conversations, db.messages, db.content_items, db.files_meta, db.files_data, async () => {
    await db.conversations.add({
      id,
      title,
      createdAt,
      lastModified: now,
      settings,
      messageCount: 0,
      folderId,
      hasFirstPrompt,
      lastOpenedAt: now,
      ...(params.isMetaChat ? { isMetaChat: true } : {}),
      ...(params.persona ? { persona: params.persona } : {}),
    })

    if (messages.length > 0) {
      await updateConversation(id, { title, settings, messages, folderId, hasFirstPrompt }, true)
    }
  })

  return id
}

// Get one conversation fully hydrated (messages + file placeholders)
export async function getConversation(conversationId: string) {
  return hydrateConversation(conversationId)
}

async function cleanUpOrphanFiles(conversationId: string) {
  // after the sync,
  // after all content items are inserted, we can check if there are orphan files
  // (files that are not referenced by any content item in this conversation)
  // and delete them
  const messageIds = await db.messages
    .where('conversationId')
    .equals(conversationId)
    .primaryKeys();

  if (messageIds.length === 0) return; // nothing to do

  // find all file ids referenced by content items of this conversation
  const contentFileItemsOfConversation = await db.content_items
    .where('messageId')
    .anyOf(messageIds)
    .and(ci => ci.type === 'file' && !!ci.fileId)
    .toArray(); // gets the full objects
  const fileIds = contentFileItemsOfConversation.map(ci => ci.fileId);
  if (fileIds.length === 0) return;

  // now check if there are any files in this conversation that are not referenced
  // by any content item of this conversation
  const fileMetaOfConversationIds = await db.files_meta
    .where('conversationId')
    .equals(conversationId)
    .and(fm => !fileIds.includes(fm.id!))
    .primaryKeys();
    
  const referencedFileDeleted = await db.files_data
    .where('id')
    .anyOf(fileMetaOfConversationIds)
    .delete();

  await db.files_meta.bulkDelete(fileMetaOfConversationIds);
}

// Replace the entire content (title/settings/messages) of a conversation in one go.
export async function updateConversation(
  conversationId: string,
  data: {
    title?: string
    settings?: ConversationSettings
    messages: Array<{
      id?: string
      idx: number
      role: MessageRole
      content: ContentItemInput[] | string // text or content array
      createdAt?: number
      updatedAt?: number
      meta?: any
      feedback?: FeedbackRow
    }>,
    lastModified?: number,
    folderId?: string | null,
    hasFirstPrompt?: boolean,
  },
  force: boolean = false,
) {
  const existing = await getConversationMeta(conversationId);
  if (!existing) {
    // The conversation was deleted (or never existed). Do not create a partial
    // row or throw from the concurrency check.
    return -1;
  }
  if (!force && existing.lastModified !== data?.lastModified) {
    // Conflict detected
    return -1;
  }
  const incomingMessages = Array.isArray(data.messages) ? data.messages : [];
  if (incomingMessages.length === 0) {
    // A stale/empty local snapshot must never erase a non-empty conversation.
    const existingMessageCount = await db.messages
      .where('conversationId')
      .equals(conversationId)
      .count();
    if (existingMessageCount > 0) return -1;
  }
  const now = Date.now();
  await db.transaction(
    'rw',
    [db.conversations,
    db.messages,
    db.content_items,
    db.files_meta,
    db.files_data],
    async () => {
      const convo = await db.conversations.get(conversationId);
      if (!convo) throw new Error('Conversation not found');

      // Normalize incoming messages (ensure IDs)
      const normalizedMsgs = incomingMessages.map((m, index) => ({
        id: m.id ?? newId(),
        idx: m.idx ?? index,
        role: m.role,
        content: m.content ?? [],
        createdAt: m.createdAt ?? now,
        updatedAt: m.updatedAt,
        meta: m.meta,
        feedback: m.feedback ?? {}
      }));
      const hasFirstPromptValue = typeof data.hasFirstPrompt === 'boolean'
        ? data.hasFirstPrompt
        : conversationHasPrompt(normalizedMsgs);

      // Figure out message IDs to keep / delete
      const keepIds = new Set(normalizedMsgs.map(m => m.id));
      const existingMsgIds = await db.messages
        .where('conversationId')
        .equals(conversationId)
        .primaryKeys();

      const toDeleteMsgIds = existingMsgIds.filter(id => !keepIds.has(id));

      if (toDeleteMsgIds.length) {
        // Delete all content items for these messages
        await db.content_items.where('messageId').anyOf(toDeleteMsgIds).delete();

        // Delete the messages themselves
        await db.messages.bulkDelete(toDeleteMsgIds);
      }

      // Now upsert each message and insert new content items
      for (const m of normalizedMsgs) {
        // Upsert message row (no content field)
        const msgRow: MessageRow = {
          id: m.id,
          conversationId,
          idx: m.idx,
          role: m.role,
          createdAt: m.createdAt,
          updatedAt: now,
          meta: m.meta,
          feedback : m.feedback
        };
        await db.messages.put(msgRow);

        // Delete old content items for this message before inserting new ones
        await db.content_items.where('messageId').equals(m.id).delete();

        // Build & insert new content items
        const contentArray: ContentItemInput[] =
        m.content as ContentItemInput[];

        let ciIdx = 0;
        for (const item of contentArray) {
          if (item.type === 'text') {
            // Simple text content item
            const ci: ContentItemRow = {
              id: newId(),
              messageId: m.id,
              idx: ciIdx++,
              type: 'text',
              text: typeof item.text === 'string' ? item.text : String(item.text)
            };
            await db.content_items.add(ci);
          }
          else if (item.type === 'file') {
              //fileId = item.fileId;
            //}

            // Add content item referencing fileId
            await db.content_items.add({
              id: newId(),
              messageId: m.id,
              idx: ciIdx++,
              type: 'file',
              fileId: item.fileId
            });
          }
          else if (item.type === 'form' && item.form) {
            // Add form content item
            await db.content_items.add({
              id: newId(),
              messageId: m.id,
              idx: ciIdx++,
              type: 'form',
              form: item.form
            });
          }
          else {
            console.warn('Unknown content item type: ', item);
          }
        }
      }

      // Finally update conversation info
      const convoUpdates: Partial<ConversationRow> = {
        title: data.title ?? convo.title,
        settings: data.settings ?? convo.settings,
        lastModified: now,
        hasFirstPrompt: hasFirstPromptValue,
      };
      if ('folderId' in data) {
        convoUpdates.folderId = data.folderId ?? null;
      }
      await db.conversations.update(conversationId, convoUpdates);
    }
  );
  return now;
}

// ---------- Conversation List ----------

export async function getLastModifiedConversationMeta(): Promise<ConversationRow | undefined> {
  const conversations = (await db.conversations.toArray())
    .filter(
      (conversation) =>
        !conversation.isMetaChat && conversation.id !== 'meta-chat',
    )
    .sort(
      (first, second) =>
        (second.lastModified ?? second.createdAt ?? second.lastOpenedAt ?? 0) -
        (first.lastModified ?? first.createdAt ?? first.lastOpenedAt ?? 0),
    );
  return conversations[0];
}

export async function getConversationMeta(conversationId: string): Promise<ConversationRow | undefined> {
  return await db.conversations.get(conversationId);
}

/**
 * Resolves the segment after `/chats/` in the agent VFS to a conversation id.
 * `/chats/<conversation id>` is the canonical path; the workspace tree labels
 * that folder with the chat title, so a title is accepted as an alias too
 * (case-insensitive, only when exactly one chat carries it).
 */
export async function resolveChatFolderConversationId(
  reference: string,
): Promise<string | null> {
  const wanted = String(reference ?? "").trim();
  if (!wanted) return null;
  const direct = await db.conversations.get(wanted);
  if (direct) return direct.id;
  const lower = wanted.toLowerCase();
  const matches = (await db.conversations.toArray()).filter(
    (row) => String(row.title ?? "").trim().toLowerCase() === lower,
  );
  return matches.length === 1 ? matches[0].id : null;
}

// Get list of conversation Metas
export async function listConversationMetas(): Promise<
  Array<Pick<ConversationRow, 'id' | 'title' | 'createdAt' | 'lastModified' | 'lastOpenedAt' | 'messageCount' | 'folderId' | 'pinned' | 'summary'>>
> {
  return db.conversations.orderBy('id').toArray()
}

// ---------- Message search (Meta chat) ----------

const SEARCH_STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "but", "by", "can",
  "could", "did", "do", "does", "for", "from", "had", "has", "have", "he",
  "her", "him", "his", "how", "i", "if", "in", "into", "is", "it", "its",
  "me", "my", "of", "on", "or", "our", "she", "should", "so", "that", "the",
  "their", "them", "then", "there", "these", "they", "this", "to", "us",
  "was", "we", "were", "what", "when", "where", "which", "who", "why",
  "will", "with", "would", "you", "your",
  "action", "actions", "chat", "chats", "compare", "conversation",
  "conversations", "decision", "decisions", "explain", "find", "give", "go",
  "item", "items", "message", "messages", "next", "open", "search", "setting",
  "settings", "show", "step", "steps", "take", "tell", "todo", "todos", "topic",
  "topics",
  "aber", "also", "an", "auf", "aus", "bei", "das", "dem", "den", "der",
  "des", "die", "ein", "eine", "einer", "einem", "einen", "es", "für", "hat",
  "hier", "ich", "im", "in", "ist", "mit", "nicht", "oder", "sich", "sie",
  "sind", "und", "von", "war", "was", "welche", "welcher", "welches", "wie",
  "wo", "zu", "zum", "zur",
  "aufgabe", "aufgaben", "chat", "chats", "entscheidung", "entscheidungen",
  "erklär", "erkläre", "einstellung", "einstellungen", "finden", "nachricht",
  "nachrichten", "nächste", "schritt", "schritte", "suche", "thema", "themen",
  "unterhaltung", "unterhaltungen", "vergleich", "vergleiche", "zeig", "zeige",
]);

export type MessageSearchResult = {
  conversationId: string
  conversationTitle: string
  folderId: string | null
  messageId: string
  role: string
  createdAt: number
  snippet: string
}

function searchTerms(query: string): string[] {
  const matches = String(query || "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  return [...new Set(
    matches.filter((term) => term.length >= 2 && !SEARCH_STOPWORDS.has(term)),
  )];
}

function makeSnippet(text: string, query: string, terms: string[]): string {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  const lower = clean.toLowerCase();
  let index = query ? lower.indexOf(query.toLowerCase()) : -1;
  if (index < 0) {
    for (const term of terms) {
      const found = lower.indexOf(term);
      if (found >= 0 && (index < 0 || found < index)) index = found;
    }
  }
  if (index < 0) index = 0;
  const start = Math.max(0, index - 100);
  const end = Math.min(clean.length, start + 320);
  return `${start > 0 ? "…" : ""}${clean.slice(start, end).trim()}${end < clean.length ? "…" : ""}`;
}

function scoreText(text: string, query: string, terms: string[]): number {
  const lower = text.toLowerCase();
  let score = 0;
  const normalizedQuery = query.toLowerCase().trim();
  if (normalizedQuery && lower.includes(normalizedQuery)) score += 12;
  for (const term of terms) {
    let from = 0;
    let count = 0;
    while (count < 5) {
      const found = lower.indexOf(term, from);
      if (found < 0) break;
      count += 1;
      from = found + term.length;
    }
    score += count;
  }
  return score;
}

export async function searchMessages(
  query: string,
  limit = 12,
): Promise<MessageSearchResult[]> {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];

  const [conversations, messages, contentItems] = await Promise.all([
    db.conversations.toArray(),
    db.messages.toArray(),
    db.content_items.where('type').equals('text').toArray(),
  ]);

  const conversationById = new Map(
    conversations
      .filter((conversation) => !conversation.isMetaChat && conversation.id !== 'meta-chat')
      .map((conversation) => [conversation.id, conversation]),
  );
  const messageById = new Map(messages.map((message) => [message.id, message]));
  const bestByMessage = new Map<string, MessageSearchResult & { score: number }>();

  for (const item of contentItems) {
    if (!item.text) continue;
    const message = messageById.get(item.messageId);
    if (!message) continue;
    if (!['user', 'assistant', 'info'].includes(message.role)) continue;
    const conversation = conversationById.get(message.conversationId);
    if (!conversation) continue;

    const score = scoreText(item.text, query, terms);
    if (score <= 0) continue;

    const result: MessageSearchResult & { score: number } = {
      conversationId: conversation.id,
      conversationTitle: (conversation.title || '').trim() || 'Untitled Chat',
      folderId: conversation.folderId ?? null,
      messageId: message.id,
      role: message.role,
      createdAt: message.createdAt ?? conversation.lastModified ?? 0,
      snippet: makeSnippet(item.text, query, terms),
      score,
    };
    const previous = bestByMessage.get(message.id);
    if (!previous || result.score > previous.score) {
      bestByMessage.set(message.id, result);
    }
  }

  return [...bestByMessage.values()]
    .sort((first, second) => second.score - first.score || second.createdAt - first.createdAt)
    .slice(0, Math.max(1, limit))
    .map(({ score: _score, ...result }) => result);
}

export async function getRecentMessageExcerpts(
  conversationLimit = 4,
  messagesPerConversation = 4,
): Promise<MessageSearchResult[]> {
  const allConversations = await db.conversations.toArray();
  const conversations = allConversations
    .filter(
      (conversation) =>
        !conversation.isMetaChat && conversation.id !== 'meta-chat',
    )
    .sort(
      (first, second) =>
        (second.lastModified ?? second.createdAt ?? 0) -
        (first.lastModified ?? first.createdAt ?? 0),
    )
    .slice(0, conversationLimit);
  if (conversations.length === 0) return [];

  const messages = await db.messages
    .where('conversationId')
    .anyOf(conversations.map((conversation) => conversation.id))
    .toArray();
  const messageIds = messages.map((message) => message.id);
  if (messageIds.length === 0) return [];

  const textItems = await db.content_items
    .where('messageId')
    .anyOf(messageIds)
    .and((item) => item.type === 'text' && Boolean(item.text))
    .toArray();
  const textByMessage = new Map<string, string>();
  for (const item of textItems) {
    textByMessage.set(
      item.messageId,
      `${textByMessage.get(item.messageId) || ''}\n${item.text}`.trim(),
    );
  }

  const results: MessageSearchResult[] = [];
  for (const conversation of conversations) {
    const conversationMessages = messages
      .filter(
        (message) =>
          message.conversationId === conversation.id &&
          ['user', 'assistant', 'info'].includes(message.role) &&
          textByMessage.has(message.id),
      )
      .sort((first, second) => first.idx - second.idx)
      .slice(-messagesPerConversation);

    for (const message of conversationMessages) {
      const text = textByMessage.get(message.id) || '';
      results.push({
        conversationId: conversation.id,
        conversationTitle:
          (conversation.title || '').trim() || 'Untitled Chat',
        folderId: conversation.folderId ?? null,
        messageId: message.id,
        role: message.role,
        createdAt: message.createdAt ?? conversation.lastModified ?? 0,
        snippet:
          text.length > 400 ? `${text.slice(0, 400).trim()}…` : text.trim(),
      });
    }
  }

  return results.sort((first, second) => second.createdAt - first.createdAt);
}

// Rename conversation or update settings
export async function updateConversationMeta(
  conversationId: string,
  updates: Partial<Pick<ConversationRow, 'title' | 'settings' | 'folderId'>>,
) {
  const payload: Partial<ConversationRow> = { ...updates };
  if ('folderId' in updates && typeof updates.folderId === 'undefined') {
    payload.folderId = null;
  }
  await db.conversations.update(conversationId, payload)
  return 0;
}

export async function setConversationPinned(
  conversationId: string,
  pinned: boolean,
) {
  await db.conversations.update(conversationId, { pinned })
}

export async function setConversationSummary(
  conversationId: string,
  summary: string,
  sourceHash: string,
) {
  await db.conversations.update(conversationId, {
    summary,
    summaryUpdatedAt: Date.now(),
    summarySourceHash: sourceHash,
  });
}

// Delete entire conversation (messages + content items + files)
export async function deleteConversation(conversationId: string) {
  const chatLinks = await db.workspace_chats
    .where('conversationId')
    .equals(conversationId)
    .toArray();
  await db.transaction(
    'rw',
    [db.messages,
    db.content_items,
    db.files_meta,
    db.files_data,
    db.conversations,
    db.workspace_chats,
    db.workspace_sources,
    db.workspace_mounts,
    db.workspace_file_references,
    db.conversation_instructions],
    async () => {
      await db.conversation_instructions.delete(conversationId);

      // Delete all files for this conversation (meta + data)
      const fileIds = await db.files_meta
        .where('conversationId')
        .equals(conversationId)
        .primaryKeys();

      if (fileIds.length) {
        await db.files_data.bulkDelete(fileIds);
        await db.files_meta.bulkDelete(fileIds);
      }

      // Find all message IDs from this conversation
      const messageIds = await db.messages
        .where('conversationId')
        .equals(conversationId)
        .primaryKeys();

      if (messageIds.length) {
        // Delete all related content items
        await db.content_items.where('messageId').anyOf(messageIds).delete();
        // Delete messages
        await db.messages.bulkDelete(messageIds);
      }

      // Finally, delete the conversation record itself
      await db.conversations.delete(conversationId);
      await db.workspace_chats.where('conversationId').equals(conversationId).delete();
      // The chat's own folder disappears from the workspaces it was attached to; the files are
      // deleted with the chat below (workspace/chatStorage.ts).
      for (const link of chatLinks) {
        const sourceId = chatStorageSourceId(link.workspaceId, conversationId);
        await db.workspace_mounts.where('sourceId').equals(sourceId).delete();
        await db.workspace_sources.delete(sourceId);
      }
      await db.workspace_file_references
        .where('conversationId')
        .equals(conversationId)
        .delete();
    }
  );
  // The agent's files live in OPFS, outside the database
  await deleteWorkspace(conversationId);
}

// Maintenance
export async function resetDB() {
  await db.delete()
  await deleteAllWorkspaces()
  // Recreate instance (Dexie deletes the database but not the in-memory schema)
  ;(db as any)['_state']?.db?.close?.()
  ;(db as any).open?.()
}

// ---------- React hooks ----------

// Debounce utility
function debounce<T extends (...args: any[]) => any>(fn: T, wait = 1000) {
  let t: ReturnType<typeof setTimeout> | null = null
  return (...args: Parameters<T>) => {
    if (t) clearTimeout(t)
    t = setTimeout(() => {
      t = null
      fn(...args)
    }, wait)
  }
}

// Hook to list conversation metas for a sidebar
//
// Every page mounts its own sidebar, and `useLiveQuery` starts from its default
// result until the query resolves. An empty default empties the list for the
// first frames of a topic or workspace page, which reads as a flash while the
// page swaps, so the last snapshot is the default. The query still replaces it
// as soon as it answers.
let conversationListSnapshot: ConversationRow[] = []

export function useConversationList() {
  const list = useLiveQuery(
    async () => {
      const rows = await db.conversations.toArray()
      return rows
        .filter(
          (conversation) =>
            !conversation.isMetaChat && conversation.id !== 'meta-chat',
        )
        .sort(
          (first, second) =>
            (second.createdAt ?? second.lastModified ?? second.lastOpenedAt ?? 0) -
            (first.createdAt ?? first.lastModified ?? first.lastOpenedAt ?? 0),
        )
    },
  [],
  conversationListSnapshot
  )
  conversationListSnapshot = list
  return list
}

// ---------- Folders ----------

export async function getFolder(folderId: string): Promise<FolderRow | undefined> {
  if (!folderId) return undefined;
  return db.folders.get(folderId);
}

export async function listFolders(): Promise<FolderRow[]> {
  return db.folders.toArray();
}

async function getFolderByName(name: string): Promise<FolderRow | undefined> {
  if (!name?.trim()) return undefined;
  return db.folders.where('name').equals(name.trim()).first();
}

export async function createFolder(
  name: string,
  options: {
    icon?: string;
    color?: string;
    memoryGroupId?: string;
  } = {},
  id?: string | null,
): Promise<string> {
  const trimmed = name?.trim();
  if (!trimmed) {
    throw new Error('Folder name is required');
  }
  const resId = id || newId();
  const now = Date.now();
  const memoryGroupId =
    typeof options.memoryGroupId === "string" && options.memoryGroupId.trim()
      ? options.memoryGroupId.trim().slice(0, 120)
      : undefined;
  await db.folders.add({
    id: resId,
    name: trimmed,
    createdAt: now,
    updatedAt: now,
    ...(options.icon ? { icon: options.icon } : {}),
    ...(options.color ? { color: options.color } : {}),
    ...(memoryGroupId
      ? {
          memoryGroupId,
          settings: { memory_group_override: memoryGroupId },
        }
      : {}),
  });
  return resId;
}

export async function renameFolder(folderId: string, name: string) {
  const trimmed = name?.trim();
  if (!trimmed) {
    throw new Error('Folder name is required');
  }
  await db.folders.update(folderId, {
    name: trimmed,
    updatedAt: Date.now(),
  });
}

/**
 * Set a topic's colour tag. `color` is not indexed, so this needs no schema
 * version bump — Dexie stores unindexed properties on the row as-is.
 */
export async function setFolderColor(folderId: string, color: string) {
  await db.folders.update(folderId, {
    color,
    updatedAt: Date.now(),
  });
}

/** Set a topic's icon — its identity in the sidebar. Not indexed, no migration. */
export async function setFolderOrder(folderId: string, sortOrder: number) {
  await db.folders.update(folderId, {
    sortOrder,
    updatedAt: Date.now(),
  });
}

export async function setFolderIcon(folderId: string, icon: string) {
  await db.folders.update(folderId, {
    icon,
    updatedAt: Date.now(),
  });
}

export async function setFolderPinned(folderId: string, pinned: boolean) {
  await db.folders.update(folderId, {
    pinned,
    updatedAt: Date.now(),
  });
}

/** Set the memory group that new chats in this topic inherit. Unindexed, no migration. */
export async function setFolderMemoryGroup(folderId: string, memoryGroupId: string) {
  const value =
    typeof memoryGroupId === "string" && memoryGroupId.trim()
      ? memoryGroupId.trim().slice(0, 120)
      : "default";
  const existing = await db.folders.get(folderId);
  await db.folders.update(folderId, {
    memoryGroupId: value,
    settings: {
      ...(existing?.settings ?? {}),
      memory_group_override: value,
    },
    updatedAt: Date.now(),
  });
}

/** Persist the topic page's chat settings and system prompt for new chats. */
export async function setFolderSettings(
  folderId: string,
  settings: Record<string, any>,
  systemPrompt?: string,
) {
  if (!folderId) return;
  const memoryGroupId =
    typeof settings?.memory_group_override === "string" &&
    settings.memory_group_override.trim()
      ? settings.memory_group_override.trim().slice(0, 120)
      : "default";
  await db.folders.update(folderId, {
    settings: { ...(settings ?? {}) },
    ...(systemPrompt !== undefined ? { systemPrompt } : {}),
    memoryGroupId,
    updatedAt: Date.now(),
  });
}

export async function deleteFolder(folderId: string) {
  await db.transaction('rw', [db.conversations, db.folders], async () => {
    await db.conversations
      .where('folderId')
      .equals(folderId)
      .modify((conv: any) => {
        conv.folderId = null;
      });
    await db.folders.delete(folderId);
  });
}

export async function assignConversationToFolder(conversationId: string, folderId: string | null) {
  const lastModified = Date.now();
  await db.conversations.update(conversationId, {
    folderId: folderId ?? null,
    lastModified,
  });
  // The move bumps lastModified outside the chat page's own save bookkeeping.
  // Tell the open conversation, or its next autosave reports a false conflict.
  notifyConversationMoved({ conversationId, folderId, lastModified });
  return lastModified;
}

export async function ensureFolder(name: string, id?: string | null): Promise<string | null> {
  const trimmed = name?.trim();
  if (!trimmed) return null;
  const existing = await getFolderByName(trimmed);
  if (existing) return existing.id;
  return await createFolder(trimmed, {}, id);
}

// Same snapshot default as `useConversationList`: without it the topics vanish
// for the first frames of every page that mounts its own sidebar.
let folderListSnapshot: FolderRow[] = []

export function useFolderList() {
  const folders = useLiveQuery(
    async () => {
      const rows = await db.folders.toArray();
      return rows.sort((a, b) => {
        const aOrder = typeof a.sortOrder === 'number' ? a.sortOrder : null;
        const bOrder = typeof b.sortOrder === 'number' ? b.sortOrder : null;
        if (aOrder !== null && bOrder !== null) return aOrder - bOrder;
        if (aOrder !== null) return -1;
        if (bOrder !== null) return 1;
        return b.createdAt - a.createdAt;
      });
    },
    [],
    folderListSnapshot,
  );
  folderListSnapshot = folders;
  return folders;
}

// ---------- Files ----------

async function persistFile(id: string, file: File, conversationId: string) {
  const arrayBuffer = await file.arrayBuffer();
  const meta: FileMetaRow = {
    id,
    conversationId,
    name: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
  };
  const data: FileDataRow = {
    id,
    data: arrayBuffer,
  };
  await db.transaction('rw', [db.files_meta, db.files_data], async () => {
    await db.files_meta.add(meta);
    await db.files_data.add(data);
  });
}

// Insert file meta+data; returns the new id. The write continues in the
// background, so callers that need the file immediately should use
// saveFileReady instead.
export function saveFile(conversationId: string, file: File): string {
  const id = newId();
  persistFile(id, file, conversationId).catch((err) =>
    console.error("Failed to save file:", err)
  );
  return id;
}

// Insert file meta+data and resolve only after the file is readable.
export async function saveFileReady(
  conversationId: string,
  file: File
): Promise<string> {
  const id = newId();
  await persistFile(id, file, conversationId);
  return id;
}

// Load only file metadata (no data)
export async function loadFileMeta(fileId: string): Promise<FileMetaRow | null> {
  return (await db.files_meta.get(fileId)) ?? null;
}

// Load file data */
async function loadFileData(fileId: string): Promise<ArrayBuffer | null> {
  console.log("Loading file:", fileId);
  const row = (await db.files_data.get(fileId)) ?? null;
  return row?.data;
}

// Load file as a real File object using meta + data
export async function loadFile(fileId: string): Promise<File | null> {
  const meta = await loadFileMeta(fileId);
  if (!meta) {
    console.warn("File meta not found for:", fileId);
    return null;
  }
  const data = await loadFileData(fileId);
  if (!data) {
    console.warn("File data not found for:", fileId);
    return null;
  }
  // Construct a proper File object (Blob + filename + type)
  return new File([data], meta.name, { type: meta.type });
}
// File Helper Functions
export function useFiles() {
  return {
    loadFileMeta: useCallback(loadFileMeta, []),
    loadFileData: useCallback(loadFileData, []),
    loadFile: useCallback(loadFile, []),
    saveFile: useCallback(saveFile, []),
  };
}

// Hook to load file metadata in React
export function useFileMeta(fileId : string) {
  const [file, setFile] = useState<FileMetaRow | null>(null);
  useEffect(() => {
    if (!fileId) {
      setFile(null);
      return;
    }
    // A new id must not keep showing the previous file while it loads.
    setFile(null);
    let cancelled = false;
    async function checkUntilReady() {
      while (!cancelled) {
        const result = await loadFileMeta(fileId);
        if (result) {
          setFile(result);
          break; // stop polling once we find it
        }
        // Wait 200ms before trying again
        await new Promise(res => setTimeout(res, 200));
      }
    }
    checkUntilReady();
    return () => {
      cancelled = true;
    };
  }, [fileId]);
  return file;
}

// Hook to load actual file in React
export function useFile(fileId : string) {
  const [file, setFile] = useState<FileMetaRow | null>(null);
  const [data, setData] = useState<ArrayBuffer | null>(null);
  useEffect(() => {
    if (!fileId) {
      setFile(null);
      setData(null);
      return;
    }
    // A new id must not keep showing the previous file while it loads.
    setFile(null);
    setData(null);
    let cancelled = false;
    async function checkMetaUntilReady() {
      while (!cancelled) {
        const meta = await loadFileMeta(fileId);
        if (meta) {
          setFile(meta);
          break; // stop polling once we find it
        }
        // Wait 200ms before trying again
        await new Promise(res => setTimeout(res, 200));
      }
    }
    async function checkDataUntilReady() {
      while (!cancelled) {
        const data = await loadFileData(fileId);
        if (data) {
          setData(data);
          break; // stop polling once we find it
        }
        // Wait 200ms before trying again
        await new Promise(res => setTimeout(res, 200));
      }
    }
    checkMetaUntilReady();
    checkDataUntilReady();
    return () => {
      cancelled = true;
    };
  }, [fileId]);
  return {file, data};
}

export function useFileBase64(fileId: string) {
  // Converts a file to base64 string format using FileReader
  const [base64, setBase64] = useState<string | null>(null);
  useEffect(() => {
    if (!fileId) {
      setBase64(null);
      return;
    }
    // A new id must not keep the previous file's data URL, which an <img> would try
    // to decode and report as a broken image.
    setBase64(null);
    let cancelled = false;
    async function checkUntilReady() {
      while (!cancelled) {
        const file = await loadFile(fileId);
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            if (!cancelled) {
              setBase64(reader.result as string);
            }
          };
          reader.onerror = (err) => {
            console.error("FileReader error:", err);
            if (!cancelled) setBase64(null);
          };
          reader.readAsDataURL(file);
          break; // stop polling once we find it
        }
        // Wait 200ms before trying again
        await new Promise(res => setTimeout(res, 200));
      }
    }
    checkUntilReady();
    return () => {
      cancelled = true;
    };
  }, [fileId]);
  return base64;
}

// Converts a file to a decoded string using TextDecoder
export function useFileContent(fileId: string, encoding: string = "utf-8") {
  const [content, setContent] = useState<string | null>(null);

  useEffect(() => {
    if (!fileId) {
      setContent(null);
      return;
    }
    // A new id must not keep showing the previous file while it loads.
    setContent(null);

    let cancelled = false;

    async function checkUntilReady() {
      while (!cancelled) {
        const file = await loadFile(fileId); // Your own function to retrieve a File object
        if (file) {
          try {
            const arrayBuffer = await file.arrayBuffer();
            const decoder = new TextDecoder(encoding);
            const text = decoder.decode(arrayBuffer);

            if (!cancelled) {
              setContent(text);
            }
          } catch (err) {
            console.error("Error decoding file:", err);
            if (!cancelled) setContent(null);
          }
          break; // stop polling once we have loaded/decoded
        }
        // Wait 200ms before trying again
        await new Promise((res) => setTimeout(res, 200));
      }
    }

    checkUntilReady();

    return () => {
      cancelled = true;
    };
  }, [fileId, encoding]);

  return content;
}
