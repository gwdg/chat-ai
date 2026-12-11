Show the Agents sidebar section independently of MCP, and list the service's agents

The Agents section was rendered inside the MCP Servers gate, so a brand that
forbids MCP (GAIA) hid it along with `McpServerList` even though the agents
module was on. The two sections are now separate: advanced mode and the
`agents` module decide the section, and the MCP feature/brand switch decides
only the MCP list (the documented order stays Workspaces, Arcanas, Agents, MCP
Servers).

The sidebar also only knew about agents stored in this browser's localStorage,
so an agent created from another browser or device never appeared. `AgentList`
now reconciles `GET /agents` from the SAIA agent service (`listServiceAgents`)
into the local store: new rows are added under the service id, existing local
rows keep their session, name and pinning, and agents with a stopped or
terminated service row are ignored. An unreachable service leaves the local
list untouched.
