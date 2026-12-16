Unify MCP security indicators and require a secure transport for trust.

- The MCP row now shows at most one security icon: a warning triangle for
  insecure HTTP, a shield for trusted HTTPS/localhost servers, or a lock for
  HTTPS-only servers.
- Stored credentials are marked with a key badge on the server icon instead of
  a second lock; trusted status is no longer a separate shield in the sidebar.
- Trusted mode and per-tool "allow" are available only for HTTPS or localhost
  servers; plain remote HTTP servers always ask for confirmation.
- The edit dialog disables the trust switch and explains why on insecure HTTP.
