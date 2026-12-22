Refresh the workspace file preview automatically when its file changes.

The file browser already published workspace change events for agent writes; the
open preview, the docked file panel and the chat's own storage preview now listen
for them and re-read the file without closing it. Every write, upload, rename,
move, delete and Git operation in the file manager and the workspace tools now
also announces its change, so both the tree and the preview stay up to date and
mark changed files. Unsaved editor drafts are kept while the model writes.
