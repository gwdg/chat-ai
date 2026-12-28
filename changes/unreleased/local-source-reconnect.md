Re-request browser permission for local folder sources instead of leaving them stuck at `PERMISSION_DENIED`.

- Opening a local folder source (or a mounted folder) whose stored directory handle is back at the browser's `prompt` state now calls `requestPermission()` from the click, so the browser can show its permission dialog again after a restart; in Chrome 122+ that dialog offers "Allow on every visit".
- A source that still fails with `PERMISSION_DENIED` now shows a short "Reconnect" action and a hint to re-grant access, both on the device source row and on the failed folder row in the workspace file tree.
- Re-authorizing a read-only local source asks only for read access, and a successful reconnect updates the saved source status before the folder is listed again.
