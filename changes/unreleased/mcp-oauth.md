Add OAuth sign-in for MCP servers.

User-added MCP servers can now authenticate through the server's OAuth flow
instead of a static Authorization header.

- The edit dialog has an **OAuth sign-in** switch. Saving an OAuth server
  without tokens opens the server's login page in a popup; the server row's key
  icon, its options menu and the details dialog can start the same flow later.
- The client discovers the authorization server from the MCP 401 challenge,
  registers a public client (dynamic client registration) and runs PKCE. The
  fixed `/oauth-callback.html` page hands the code back to the app, which
  exchanges it; the page posts to the opener and writes a short-lived
  localStorage fallback for browsers whose COOP severs `window.opener`.
- The flow validates the OAuth state before exchanging the code; another tab's
  callback is ignored. Tokens live in localStorage per server URL, are never
  written to Redux, an export or the sync archive, and are removed by Sign out
  or by removing the server.
- `open()` refuses an OAuth server without tokens with a clear
  "sign in first" error, so background prefetch and chat turns never open a
  popup. With tokens, the transport attaches and refreshes them; signing in or
  out drops the pooled connection so an old token is not reused.
- The catalog's OAuth entries are addable: Notion, Linear, Atlassian, OpenAlex,
  Replicate, Canva and ClickUp. Alpha Vantage was removed because its
  registration endpoint accepts only localhost redirects, so a deployment
  cannot use it.
