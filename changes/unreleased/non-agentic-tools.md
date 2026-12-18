Wire the app-side tools, including MCP servers, into non-agentic (plain chat) mode.

- The plain chat path now runs a bounded function-tool loop for MCP servers,
  document creation, image analysis, Arcana Tools and brand tools, and keeps
  the gateway's server-side tool list in the same request.
- `back` forwards function tools alongside the gateway's server-side tool types
  when `enable_tools` is set, and `chatCompletions` merges both tool lists.
- Pending MCP confirmations show on the plain assistant message while a tool
  call waits for approval.
