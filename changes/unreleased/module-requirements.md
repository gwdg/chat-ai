# Module and feature gates no longer depend on unrelated switches

Checked every deployment module / feature and how its entry points are gated, and
fixed the couplings that made a switch appear to need something else:

- **Advanced mode (expert mode) was unreachable with only Arcanas.** The switch in
  Profile → Advanced was offered only while the Agents module or the MCP servers
  feature was on, so a deployment that kept Arcanas but switched agents and MCP
  off could never reveal the Arcanas section. `isAdvancedModeUseful()` now also
  counts Arcanas (and the brand-permitted MCP case), and the Meta chat's
  `advanced_mode` proposal uses the same predicate.
- **The Agents sidebar section was nested inside the MCP servers gate.** Turning
  the MCP servers feature (or brand `external.mcp`) off also removed the Agents
  section. The sections now render independently.
- **Arcana Tools are browser-agent tools.** The row is now hidden without the
  `agent` module (its collections cannot be read on the plain chat path), and its
  feature guide follows that.
- **`import_git` was a dead feature flag.** The "Git repository" source kind in
  Add source now disappears when the deployment or brand disables it; cloning
  into a workspace still additionally needs a local agent with a session.
- **Meta chat only proposes settings that exist.** Feedback preferences require
  the feedback module and a receiver, sync settings require the sync module,
  Arcana bindings require the Arcanas module, MCP requires the MCP feature and
  the tools panel, and E2EE assignments require the E2EE feature.

`docs/deployment-profiles.md` §8.1 now has the full requirements matrix (modules,
features, brand restrictions, user settings and the runtime services each entry
point needs), including the dependency rules that must stay independent.
