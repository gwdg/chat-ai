Polish MCP server UI and add the remaining MCP features.

- The MCP server dialog and details dialog use the full-screen sheet layout on
  compact screens, and the tool list scrolls inside the dialog instead of
  making the window huge.
- Extra request headers (beyond Authorization) can be edited per server.
- Per-tool permission can be Ask, Allow, or Disabled (never offered).
- Tools can be filtered in the server dialog.
- OAuth servers show token expiry and offer a quick sign-in again when expired;
  credentialed servers show a key badge on the server icon.
- HTTPS servers show a lock, trusted HTTPS/localhost servers show a shield, and
  plain HTTP outside localhost shows a warning triangle; see the separate trust
  notes for the restriction on trusting insecure servers.
- Servers can be disabled/enabled directly from the sidebar switch.
- Large MCP results are truncated with an explicit omission notice.
- MCP resources and prompts are exposed as list/read tools and shown in server
  details.
