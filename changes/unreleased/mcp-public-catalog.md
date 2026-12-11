Add a public MCP server catalog to the add-server dialog.

Chat AI now offers a curated list of remote MCP servers for research, teaching
and development, grouped by what they need: no account, an API key, a personal
token, or an OAuth sign-in.

- The list is maintained in `gwdg/chat-ai-personas/_mcp_catalog/`, one JSON file
  per authentication kind, and is fetched from GitHub with a six-hour session
  cache. New or corrected entries therefore do not need an app release.
- Servers without an account are added with one click. Entries that need an API
  key or token pre-fill the form and the `Authorization: Bearer ` prefix, so the
  key is saved with the server instead of creating a broken entry.
- OAuth servers are addable now. The catalog adds the server and opens its
  sign-in page in a popup; the tokens stay in the browser and can be removed
  with Sign out.
- The section appears once `_mcp_catalog/` is on `main` in the personas
  repository; until then the four files answer 404 and the section stays hidden.
  A missing single file is fine, so the files can be published one at a time.
- Every row carries the external-data warning; a banner names the third-party
  flow, the model's decision to call the server and the unencrypted local
  credential storage. Adding a server does not switch on MCP in a chat.
- The OAuth group holds Notion, Linear, Atlassian, OpenAlex, Replicate, Canva
  and ClickUp. Alpha Vantage was removed: its dynamic registration accepts only
  localhost redirects. Sentry, Stack Overflow, Slack, Supabase, Neon, Airtable,
  Monday and Stripe were not added because their endpoint does not return CORS
  headers (or its registration rejects the deployment origin).
- The personas repository ships the maintenance scripts: `validate.mjs`,
  `sync.mjs` (live CORS/initialize/tools check, `--write` refreshes `verified`),
  `probe.mjs`, and `registry.mjs` for candidates from the official MCP registry.
