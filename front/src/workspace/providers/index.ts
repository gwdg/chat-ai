import type { WorkspaceSourceRow } from "../../db/dbTypes";
import { AgentFilesProvider } from "./agent";
import { BrowserProvider } from "./browser";
import { ConversationStorageProvider } from "./conversation";
import { workspaceBrowserStorageId } from "../browserStorage";
import { LocalProvider } from "./local";
import { McpProvider } from "./mcp";
import { ReadOnlyProvider } from "./readOnly";
import { SaiaFsProvider } from "./saiaFs";
import { SaiaRagProvider } from "./saiaRag";
import { WorkspaceError, type FileProvider } from "./types";

export function createProvider(source: WorkspaceSourceRow): FileProvider {
  let provider: FileProvider;
  if (source.kind === "browser") {
    // A workspace's browser sources share its own tree with its root, not with
    // the other workspaces.
    provider = new BrowserProvider(
      source.id,
      workspaceBrowserStorageId(source.workspaceId),
    );
  }
  else if (source.kind === "chat") {
    // The chat's own tree, mounted at /chats/<conversationId> (workspace/chatStorage.ts).
    provider = new ConversationStorageProvider(
      source.id,
      String((source.config as any)?.conversationId ?? ""),
    );
  }
  else if (source.kind === "local") {
    provider = new LocalProvider(
      source.id,
      String((source.config as any)?.handleKey || source.id),
      source.readOnly === true,
    );
  } else if (source.kind === "agent") {
    provider = new AgentFilesProvider(
      source.id,
      String((source.config as any)?.agentId ?? ""),
    );
  } else if (source.kind === "saia-fs") {
    // The per-user folder on the SAIA filesystem, reached through the
    // deployment's /mcp/saia-fs path (providers/saiaFs.ts).
    provider = new SaiaFsProvider(source.id);
  } else if (source.kind === "saia-rag") {
    // The per-user document collections on saia-rag, reached through the
    // deployment's /mcp/saia-rag path (providers/saiaRag.ts).
    provider = new SaiaRagProvider(source.id);
  } else if (source.kind === "mcp") {
    provider = new McpProvider(
      source.id,
      String((source.config as any)?.endpoint ?? ""),
      (source.config as any)?.transport === "sse" ? "sse" : "streamable-http",
      Array.isArray((source.config as any)?.toolAllowlist)
        ? (source.config as any).toolAllowlist
        : [],
    );
  } else {
    // The legacy Arcana providers were removed with the old REST proxy. Rows
    // are deleted by the Dexie v20 upgrade (db/index.ts); a record pulled from
    // an old sync archive is skipped by applyWorkspaceBundle.
    throw new WorkspaceError(
      "UNSUPPORTED",
      `Unsupported workspace source kind: ${source.kind}`,
    );
  }
  return source.readOnly ? new ReadOnlyProvider(provider) : provider;
}

export type { FileProvider } from "./types";
export { WorkspaceError } from "./types";
