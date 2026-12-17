Add per-server MCP trust and per-tool confirmation settings, plus distinct MCP
server icons.

- A configured MCP server can be marked as trusted, which runs all of its tools
  without confirmation.
- Individual tools can override the server default: a trusted server can still
  require confirmation for selected tools, and an untrusted server can allow
  selected tools directly.
- Servers with stored credentials (headers or OAuth) show a lock badge next to
  their icon, and each server gets a deterministic icon and colour instead of
  sharing one generic icon.
- The Meta chat reads and proposes the new trust and per-tool policy fields.
