Normalize MCP Authorization headers.

A token pasted without a scheme (for example `secret-token`) is now saved and
sent as `Bearer secret-token`. Existing `Bearer` prefixes are normalized
(case and spacing), other schemes such as `Basic ...` are kept unchanged, and
lowercase `authorization` headers from imports are normalized too.
