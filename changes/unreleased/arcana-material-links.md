Let the course chat link its Arcana material.

Asked "can you link these slides?", the tutor had file names but no link to put
in a reply: `list_arcanas` and `arcana_details` named a collection, while
`list_arcana_documents` listed files without an address. The tool results now
carry the in-app collection link (`/arcana/<owner/name>`), and the Arcana prompt
says to use `retrieve_document` for a specific file (its source card is the
clickable link) and the returned link for the whole collection. The app already
routes `/arcana/...` replies internally, so the link opens the collection page
without a reload.
