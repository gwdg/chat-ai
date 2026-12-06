# Arcana upload shows that it is still working

The upload button in the Arcana editor now swaps its icon for a spinner while a
file is being sent. The percentage stays at `0 %` until the service accepts the
first chunk, and through the registry hop a single chunk can wait tens of
seconds (measured 25–42 s for 1 MiB, against milliseconds for the service
directly). The still percentage made that look like a dead dialog, so users
reloaded before the upload had reported back; the spinner keeps the button
visibly busy for the whole request.

Upload calls also get a longer ceiling (3 minutes instead of the MCP default of
60 s) for the same reason: the hop stalls but the bytes arrive, so abandoning
the call reported a failure for a file the service had already stored. The
limit applies to `upload_file_chunk`, `upload_file_base64` and the legacy
`upload_file`; every other call keeps the 60 s timeout.
