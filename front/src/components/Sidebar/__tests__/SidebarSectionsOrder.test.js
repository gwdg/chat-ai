import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(
  resolve(process.cwd(), "src/components/Sidebar/SidebarContent.tsx"),
  "utf8",
);

// The non-search sidebar list: chats, courses, workspaces, Arcanas, Agents, MCP servers.
const listRegion = () => {
  const start = source.indexOf("{!hasSearch && (");
  const end = source.indexOf("{/* Pinned footer", start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end);
};

describe("sidebar advanced sections", () => {
  it("renders the Agents section independently of the MCP servers feature", () => {
    const region = listRegion();
    const agentsAt = region.indexOf("<AgentList />");
    const mcpGateAt = region.indexOf('isFeatureEnabled("mcp_servers")');

    expect(agentsAt).toBeGreaterThan(-1);
    expect(mcpGateAt).toBeGreaterThan(-1);
    // AgentList used to sit inside the MCP block, so switching MCP servers off
    // also removed the Agents section even though its own module was on.
    expect(region).toContain("{showAgents && <AgentList />}");
    expect(agentsAt).toBeLessThan(mcpGateAt);
    expect(region.slice(mcpGateAt)).not.toContain("<AgentList");
  });
});
