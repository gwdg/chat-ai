# File manager shows file sizes

The workspace file tree (`WorkspaceStorageTree`, used by the file manager, the
Files tab and the Manage/Create dialogs) now prints each file's size at the
right edge of its row, formatted like the workspace root browser already does.

The size is whatever the provider reports, so `saia-fs`, browser storage, local
folders, MCP servers and `saia-rag` all show it; a provider that omits a size
(possible on an agent's remote listing) simply leaves the column empty instead
of printing `0 B`. Folders keep no size column.
