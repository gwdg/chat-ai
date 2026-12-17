Attach binary MCP resources as previewable chat files.

MCP `read_resource` calls and tool results that return a binary resource blob now
save the bytes as a file attachment of the assistant reply instead of only
reporting a text placeholder such as `[blob application/pdf …]`. The attachment
opens in the integrated file preview, including the PDF viewer, and the model
receives a note that the file was added to the message.
