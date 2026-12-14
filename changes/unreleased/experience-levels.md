# Experience levels and per-area edit switches

Settings → Advanced is now **Experience** (German: *Erfahrungsstufe*), and the single switch became
one visibility preset, three independent edit switches and an Advanced interface-visibility list.

- **Beginner** (the default for a new account) is the simple chat view: chats and topics only — no
  Workspaces, Arcanas, MCP Servers or Agents sections, no tools button, no chat file rail, no
  rendering block, no Encryption or Data tab, no temperature/top-p. The model selector and default
  model remain available at every level.
- **Intermediate** adds workspaces, rendering, encryption, the Data tab, tools and the chat file rail.
  Arcanas and MCP Servers are visible but **read-only**, Agents stay hidden, and
  the Experience tab shows a “starts at Advanced” note instead of edit switches.
- **Advanced** adds Agents, the edit switches, the interface visibility choices, the Agentic toggle,
  temperature/top-p and the "Set title only on first prompt" switch. An edit switch makes its area
  read-only without deleting anything; the interface list can hide a surface the deployment and brand
  still offer.
- Beginner always uses the standard memory group: the chat settings hide the group chooser, the
  profile shows only the standard row, and both send paths force the effective group to `"default"`.
- Follow-up suggestions and message timestamps start **on** at Beginner and **off** from Intermediate;
  the stored value stays `null` until the user touches the switch, so the level default follows the
  chosen level and an explicit choice always wins. The title-once switch is Advanced-only.
- **Agentic mode** follows the level: off at Beginner, always on at Intermediate, on by default and
  switchable at Advanced. New conversations start with it on, and the send path resolves the effective
  value from the level, so a downgraded chat never keeps the browser agent running invisibly.
- The desktop profile card keeps a level icon next to the avatar as a shortcut (the level name is not
  printed there); the compact sheet has the same icon next to its user avatar. Clicking the icon opens
  Settings → Experience directly.
- Migration: an existing `advanced_mode: true` becomes Advanced with every edit area on, `false`
  becomes Beginner. The old boolean stays as a derived compatibility field for one release.
- Advanced can hide the **Pinned section** through the interface visibility list; pinned items stay
  in their normal lists and are never unpinned. A `matrix-level.html` page at the repository root
  shows the full option matrix for all three levels.
- The settings tab id remains `advanced`, so deep links, tours and the Meta chat keep working. The
  Meta chat reports the effective level, the switches and the hidden interface pieces and can propose
  changes; edits and interface choices are refused below Advanced. `SET_CONVERSATION_SETTING
  agentic_mode` is likewise dropped below Advanced.

Rendering moved back to **Chat**, beside the chat defaults; the Experience tab holds only the level,
the edit switches and the interface list. Tests cover the resolver, the reducer actions, migration 13,
the settings tabs, the centre gating and the Agentic-mode routing.
