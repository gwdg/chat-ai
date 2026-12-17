# Prompt trace attaches on submit; `ls /chats/<id>` works on mounted chats

- **Immediate prompt attachment.** The user message receives `meta.promptTrace` as soon as the
  send path records it (through `subscribePromptTrace`), not in the finally block after the reply
  finishes, so the document button is available during streaming.
- **Chat folder root is a directory.** `WorkspaceAgentVfs.stat` now reports a mount root as a
  directory instead of asking the provider to stat `/`. The chat storage provider has no root
  entry, so `ls /chats/<conversation id>` previously saw `exists` as false and failed with
  `Path not found` even though the mount was present.
