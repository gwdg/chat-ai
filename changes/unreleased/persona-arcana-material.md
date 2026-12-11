Link a persona's Arcana to its chat as a read collection.

A persona may name a knowledge base in its `arcana` block. Importing it now
adds the collection to the chat's Arcana Tools list, not only the retired
server-side `arcana.id`, so the Browser agent can call `search_arcana`,
`list_arcana_documents` and `retrieve_document` (tag filters included). The
cited page becomes the usual source card, which opens the document and its
download in the preview. A chat imported before this change keeps working: its
single `settings.arcana.id` is read as the same binding, and opening a course
chat without a binding reads its persona once and adds the missing
`arcana_shares` entry, so its RAG tools appear without recreating the chat.

A reply's `/arcana/...` links navigate inside the app. A course page gets a
**Course material** tab
next to Learning pages: it lists the files of every Arcana the course persona
links, with each file's tags, and links each collection to its Arcana page. A
file name opens the same docked preview as a chat attachment or workspace file,
so a PDF is read in the existing viewer and can be downloaded from there. The
C-Programmierung course persona names its course-material collection and tells
the tutor when to search it.
