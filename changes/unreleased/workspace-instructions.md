### Workspace instructions (`AGENTS.md`)

Chats now load a root `AGENTS.md` from their own folder or, when the chat folder has none, from the attached workspaces and their linked sources (in attachment order). A chat-folder file takes precedence over every workspace file.

- The file is captured once, on the chat's first request, and reused for that conversation; later edits apply only to new chats unless the assistant reads the file again.
- Files are injected in full up to 32 KiB per file (warning above 8 KiB), with a 64 KiB total workspace budget. Oversized or non-text files are skipped and reported, never truncated.
- An `AGENTS.md` button above the chat and beside System prompt appears as soon as a file is found, including before the first capture. Its viewer shows the captured text and each file's status, can **Unload** the snapshot without deleting it, load it again, or **Reload instructions** from the current files.
