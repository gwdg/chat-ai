# AI team add dialog tabs and chat-folder path aliases

- **One add dialog.** The team panel's "+", suggestion and catalogue actions now open the same
  dialog with three tabs: the catalogue, **Free text** (the former "+" form) and **Suggestion**.
  The separate suggestion modal is gone; editing a member still uses the edit dialog.
- **Chat folders are reachable by title and id.** A workspace mount can address a chat folder by
  its title while `/chats/<conversation id>` is the canonical path; the agent VFS resolves both
  spellings and also opens an unmounted chat's own storage by id, so `ls /chats/<id>` no longer
  fails for a folder the workspace tree labels with the chat title.
