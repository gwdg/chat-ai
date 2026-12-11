Remove the legacy Arcana REST proxy from Chat AI.

`back` no longer serves `/remote-files` or `/arcana-tools/*` (including the
older `/arcana-v2/*` alias), and `back.json` no longer has
`remoteFilesEndpoint` / `remoteFilesArcana`. The front end drops the matching
client and consumers: `agent/arcanaTools.ts`, the legacy agent `arcana_*` tools
(`list_arcanas`, `create_arcana`, file/index/member operations), and the
`arcana` / `arcana-filesystem` workspace providers.

Dexie v20 removes the retired source rows and their mounts, and an unknown
source kind now throws `UNSUPPORTED` instead of falling through to the MCP
provider.

Not removed: the server-side gateway `arcana` field (`settings.tools.arcana` +
`settings.arcana.id` in `agent/gateway.ts`), and the current **Arcana Tools**
(`arcana_shares` → `agent/arcanaChatTools.ts` over saia-rag MCP).
