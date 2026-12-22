### SAIA drives reachable only after a workspace mount

The automatically provisioned SAIA-FS and SAIA-RAG sources no longer appear in the `workspace_*` tools of a chat until the user mounts something from that source into the workspace. The virtual filesystem already worked this way; this closes the separate tool path so an unlinked account drive cannot be reached just because its source row exists.
