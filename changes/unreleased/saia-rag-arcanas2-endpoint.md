Arcana (saia-rag) now talks to the deployment's own MCP endpoint instead of
deriving it from `backendPath`. The default is the GWDG address
`https://chat-ai.academiccloud.de/arcanas2/rag/mcp`, which is the same origin as
the app there, so the workspace drive, the Arcanas sidebar and the collection
pages reach the service without the engine hop.

A deployment that still keeps the engine's generic MCP route sets the new
`saiaRagEndpoint` config key to `<backendPath>/mcp/saia-rag` (or to any base or
full `/mcp` URL); the local test stack, the GAIA config and the e2e mock do. The
availability probe is unchanged: `<base>/health` must answer
`{"status":"alive"}` before the drive appears.

`saia-fs` and `saia-feedback` keep deriving their paths from `backendPath`.
