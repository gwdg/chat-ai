// The tools a team member gets: the same set the current chat itself has
// (browser storage/files, media and document tools, workspace sources, connected
// agents and Arcana collections), plus the team's small read helpers. Built from
// the same constructors as `runAgent`, so a team member can create a report or
// edit a workspace file exactly where the chat model can.
//
// pi's tool modules evaluate `process` / `Buffer` at module load; this shim must
// stay the first import of the module.
import "../agent/shims/globals";
import type { AgentTool } from "@earendil-works/pi-agent-core";
import type { Vfs } from "../agent/vfs";
import { createTools } from "../agent/tools";
import { createWorkspaceTools } from "../agent/workspaceTools";
import { createConnectedAgentTools } from "../agent/connectedAgentTools";
import { createArcanaChatTools } from "../agent/arcanaChatTools";
import { arcanaSharesFromSettings } from "../utils/arcanaShareLink";
import { isArcanasEnabled } from "../utils/modules";
import {
  storageAccessEnabled,
  storageToolSettings,
  writeAccessEnabled,
} from "../agent/storageAccess";
import { TEAM_TOOLS } from "./prompt";

export type TeamToolset = {
  /** OpenAI function-tool definitions sent with the member's request. */
  definitions: any[];
  /** The chat tools this module owns; team read helpers are handled by runTeamTurn. */
  handles: (name: string) => boolean;
  execute: (name: string, args: any, signal?: AbortSignal) => Promise<string>;
};

const fallbackSchema = { type: "object", properties: {} };

const asFunctionTool = (tool: AgentTool<any>) => ({
  type: "function",
  function: {
    name: tool.name,
    description: tool.description || tool.name,
    parameters: tool.parameters || fallbackSchema,
  },
});

const resultText = (result: any) => {
  if (typeof result === "string") return result;
  const blocks = Array.isArray(result?.content) ? result.content : [];
  return (
    blocks
      .map((block: any) => {
        if (block?.type === "text") return String(block.text ?? "");
        if (block?.type === "image") return "[image]";
        return "";
      })
      .filter(Boolean)
      .join("\n") || "(no output)"
  );
};

export async function createTeamToolset({
  conversationId,
  workspaceId,
  vfs,
  settings = {},
  vision = false,
}: {
  conversationId: string;
  workspaceId: string;
  vfs: Vfs;
  settings?: any;
  vision?: boolean;
}): Promise<TeamToolset> {
  const browserStorage = storageAccessEnabled(settings);
  const writeAccess = writeAccessEnabled(settings, { attachedWorkspace: true });
  const tools: AgentTool<any>[] = [];
  let files: Awaited<ReturnType<typeof createWorkspaceTools>>["files"] | undefined;

  if (browserStorage) {
    try {
      const workspaceTools = await createWorkspaceTools(
        conversationId,
        vfs,
        workspaceId,
        { writable: writeAccess },
      );
      tools.push(...workspaceTools.tools);
      files = workspaceTools.files;
    } catch {
      // Keep the chat tools; a workspace tool list that fails to load must not
      // leave the member without any tools.
    }
  }

  try {
    tools.push(
      ...createTools(vfs, {
        ...storageToolSettings(settings, {
          vision,
          attachedWorkspace: true,
          hasMounts: true,
        }),
        files,
      }),
    );
  } catch {
    // Fall through to the workspace tools and the team helpers.
  }

  if (browserStorage) {
    try {
      const connected = await createConnectedAgentTools(conversationId, vfs);
      tools.push(...connected.tools);
    } catch {
      // Connected agents are optional.
    }
    const shares = isArcanasEnabled()
      ? arcanaSharesFromSettings(settings)
      : [];
    if (shares.length) {
      try {
        tools.push(...createArcanaChatTools(shares).tools);
      } catch {
        // Arcana is optional too.
      }
    }
  }

  const byName = new Map<string, AgentTool<any>>();
  for (const tool of tools) {
    if (!tool?.name || byName.has(tool.name)) continue;
    byName.set(tool.name, tool);
  }
  const definitions = [...byName.values()].map(asFunctionTool);
  for (const helper of TEAM_TOOLS) {
    if (!byName.has(helper.function.name)) definitions.push(helper);
  }

  let callCounter = 0;
  return {
    definitions,
    handles: (name) => byName.has(name),
    execute: async (name, args, signal) => {
      const tool = byName.get(name);
      if (!tool) throw new Error(`Unknown tool: ${name}`);
      callCounter += 1;
      const result = await tool.execute(
        `team-tool-${callCounter}`,
        args ?? {},
        signal,
      );
      return resultText(result);
    },
  };
}
