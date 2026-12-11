Stop wiring the old gateway Arcana into Arcana Tools

`settings.arcana.id` is the server-side gateway binding, not an app-side read
collection. `arcanaSharesFromSettings` no longer includes it, so a chat that only
had the legacy Arcana no longer registers `search_arcana`,
`list_arcana_documents`, `read_arcana_document` and `retrieve_document` for a
collection those tools cannot open. Explicit `arcana_shares` and the single
`arcana_share` link still drive the read tools, and the legacy gateway field
keeps working through the normal request path.
