Add architecture briefing pages for GAIA courses, the public MCP catalog and Arcana Tools.

The developer briefing under `docs/architecture/` now has two feature pages for
the requested areas: **GAIA branded courses** (deployment/brand narrowing, the
consent gate, course personas, `/course/:id`, the course sidebar, the
course-material fences and tools, the `saia-gaia` knowledge tracing behind the
competence sidebar, and the deployment's `saia-feedback` / `saia-rag` / `saia-fs`
services) and **Persona MCP public services** (the `_mcp_catalog` files in
`gwdg/chat-ai-personas`, the GitHub fetch and validation, the public tab in the
Add MCP server dialog, OAuth, and the external-MCP gates). The GAIA page also
embeds the real course-page screenshot as a data URI, so the briefing stays one
self-contained file.

It also merges the December `arcana-tools-mcp` page found on
`wip/pre-merge-arcana`, updated to the current `arcana_shares` /
`arcanaChatTools.ts` path instead of the retired REST proxy. The page is placed
in the Workspace category, the new pages in Platform, and the briefing footer
date is updated to 6 December 2026.
