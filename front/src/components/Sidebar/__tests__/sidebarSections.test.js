import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// The Agents section belongs to the SAIA agent service, not to the MCP server
// list. A brand that forbids MCP (GAIA) must still render it, so the two gates
// have to stay independent in the sidebar's JSX.
const source = readFileSync(
  resolve(process.cwd(), "src/components/Sidebar/SidebarContent.tsx"),
  "utf8",
);

describe("sidebar section gates", () => {
  it("keeps the Agents section outside the MCP server gate", () => {
    const agentsRow = source.indexOf("{showAgents && <AgentList />}");
    const mcpGate = source.indexOf("{showMcpServers &&", agentsRow);

    expect(agentsRow).toBeGreaterThan(-1);
    expect(mcpGate).toBeGreaterThan(agentsRow);

    const mcpBlock = source.slice(
      mcpGate,
      source.indexOf("<McpServerList />", mcpGate),
    );
    expect(mcpBlock).not.toContain("AgentList");
  });
});
