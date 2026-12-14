# List every supported option in the default front sample config

`secrets/front.json.sample` is the reference for what a deployment can set, and
the README points at it ("`secrets/front.json.sample` lists the supported
keys"), but several options were missing. The sample now carries all of them,
each with the built-in default value, so copying it produces a config that
behaves exactly like the defaults while exposing every knob:

- Top level: `fakeAuthHeaders`, `personaDirectory`, `agentServiceMode` and
  `agentServiceModel` were absent (they existed only in the README, the GAIA
  sample or the local-stack config).
- `userSettings`: the memory/MCP keys (`memories`, `memory_groups`,
  `default_memory_group`, `mcp_servers`), the E2EE key store (`e2ee_keys`,
  `e2ee_models`), the feedback preferences (`feedback_enabled`,
  `feedback_send_transcripts`) and the `sync` object were missing. All are
  accepted by the settings-import validation that seeds a fresh profile.
  `userSettings.model` is deliberately not listed: it is accepted, but it
  silently overrides `default.model` (it wins in `getDefaultSettings`), and
  offering both in one file invites a config that appears to do nothing.
- `default`: the conversation defaults for `enable_tools`,
  `reasoning_effort`, the memory overrides, `enable_web_search`, `audio`,
  `arcana`, `arcana_shares` and the whole `tools` toggle object were missing.

Two dead keys were removed from the `default` block: `messages` (the system
prompt comes from the brand's `systemPrompt` via `getDefaultSystemPrompt()`;
nothing reads `settings.messages`) and `memory` (present in
`getDefaultSettings` but read nowhere). Neither ever had an effect, so a
deployer editing them saw no change. The `default.model.name` label also said
"Meta Llama 3.1 8B Instruct" next to a Qwen model id; it now carries the
display name SAIA's `/v1/models` reports for that id (a label is free text,
not a slug of the id).
