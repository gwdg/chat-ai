Send `enable_tools` with a legacy Arcana so it is actually used.

The deprecated **Arcana** row binds one collection through
`settings.arcana.id`. The gateway only reads that `arcana` field on a tool
request, and the browser agent's request did not set `enable_tools`. A bridge
model therefore reached the gateway without the hint and answered as if no
collection was attached.

`agent/gateway.ts` now sets `enable_tools` whenever it adds the `arcana` field,
and the plain chat path does the same in `apis/chatCompletions.jsx`.
`back/service.mjs` keeps the browser agent's function tools when both
`enable_tools` and `arcana` are present, instead of replacing them with the
server-side tool list.
