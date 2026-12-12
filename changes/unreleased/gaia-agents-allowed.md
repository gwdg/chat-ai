# GAIA brand allows the Agents section

The GAIA brand narrowed `modules.agents` to `false`, so the deployment's own
`agents: true` never reached the UI and the sidebar showed no Agents section for
any account. The restriction is now `true` like the deployment and the
`gaia-tutor` sub-brand.

Only the Agents section was opened. Workspaces, MCP servers and the model/tool
locks in the same brand stay as they were. The section still requires advanced
mode, and creating an agent still needs either a local (loopback) OpenCode
server or the SAIA agent service (`saia-agent`/`/agents`).
