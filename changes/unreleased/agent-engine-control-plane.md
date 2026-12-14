Run agents through the SAIA engine's control plane and version each session's OpenCode API

The agent service is no longer addressed directly at `/agents/<id>`: control
calls now go to the engine's `/engine/agents` route with the caller's auth
headers, and the OpenCode proxy keeps its place under `/agents/<id>/opencode`
with the API version the service row reports (`/v1` or `/v2`). A tunnel-mode
install still sends the same relative path through the tunnel.

OpenCode compatibility moved with it: `getOpencodeInfo` falls back from
`/info` to `/health` (and retries a 0.2 engine three times), the health probe
asks `/info` on v2 agents instead of `/global/health`, and transient 502/503/504
answers from the service are retried before the add-agent dialog gives up. The
dev server proxies `/engine`, `/engine/agents` and `/fs` to the engine origin so
a browser on another machine only talks to the Vite origin.
