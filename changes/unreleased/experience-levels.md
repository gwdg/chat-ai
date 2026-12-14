# Experience levels and per-area edit switches

Settings → Advanced is now **Experience** (German: *Erfahrungsstufe*), and the single switch became
one visibility preset plus three independent edit switches.

- **Beginner** (the default for a new account) shows chats, topics and workspaces, and hides the
  Arcanas, MCP Servers and Agents sections. **Intermediate** shows those sections for browsing and
  use. **Advanced** adds their editing surfaces and the Agentic-mode workflow.
- An edit switch per area (`arcanas`, `mcp_servers`, `agents`) makes that area read-only without
  deleting anything. It only applies inside an area the level already shows.
- The effective level is `min(your choice, brand maximum, course role)`. A GAIA student is capped at
  Intermediate, a trainer at Advanced, and a user may always choose lower. A brand can only lower the
  ceiling and only disable an edit switch, never raise either.
- The centre follows the level: below Advanced the prompt and header show the model's name instead of
  the selector, and the tools entry point is gone at Beginner. Agentic mode is offered only at
  Advanced and a downgraded chat no longer keeps running the browser agent invisibly.
- The desktop profile card shows the effective level; a phone shows it in the left sheet.
- Migration: an existing `advanced_mode: true` becomes Advanced with every edit area on, `false`
  becomes Beginner. The old boolean stays as a derived compatibility field for one release.
- The settings tab id remains `advanced`, so deep links, tours and the Meta chat keep working. The
  Meta chat reports the effective level and the switches and can propose changes as usual.

Tests: the resolver, the reducer actions and migration 13 are covered; the sidebar, tools panel,
Arcana page, workspace agent panel and settings dialog tests were updated for the gates.
