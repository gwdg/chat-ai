Forward MCP `structuredContent` to the model.

Many MCP servers return the full result only in `structuredContent` and a short
summary in `content[0].text` (for example "24 workflows listed."). The chat now
adds the structured payload as a text block whenever the server did not already
include it there, on both the agent and plain-chat paths, and in the bridge
relay and wrapped-proxy paths.
