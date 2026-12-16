Run chat tools in the browser instead of the server-side gateway.

- Non-agentic chats now send MCP servers and the app's own tools (web search,
  image/audio generation, image analysis, document creation, Arcana Tools) as
  OpenAI function tools and execute them in the browser.
- The plain path no longer sets `enable_tools` or sends server-side gateway tool
  types (such as `mcp` or `web_search`), which hid the function tools from the
  model; the MCP server and its tools are visible again in non-agentic mode.
- Speech mode transcribes the spoken audio client-side instead of requesting
  the gateway's audio transcription tool. Only the outdated legacy Arcana
  binding still uses the server-side tool gateway.
- Plain-path tools also work when an external model is selected; the GWDG Tools
  switch is no longer disabled for external models.
- The `gaia-tutor` brand unlocks GWDG Tools so teaching staff can switch on
  agents and MCP servers; it previously inherited GAIA's tools lock and hid the
  panel, leaving MCP permanently off in new chats.
