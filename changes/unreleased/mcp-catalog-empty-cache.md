Do not cache an empty MCP catalog.

A tab that opened the add-server dialog before `_mcp_catalog` was published
stored the empty result in sessionStorage for six hours and then hid the
catalog section, with no way to retry. An empty catalog is no longer cached, an
existing empty cache entry is ignored, and the empty state now explains the
situation and offers a reload.
