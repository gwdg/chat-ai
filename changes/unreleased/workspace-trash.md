Add a trash drop target to the file navigator

The workspace/chat file tree now has a trash control in the toolbar next to
"New file". Dragging files or folders onto it deletes them, using the same
confirmation as the Delete button. That warning can be turned off with
"don't show this again" (`warn_workspace_file_delete`), and a row dropped there
is deleted, never moved or copied. Files dragged in from the computer are still
an upload and are not accepted by the trash.

A deletable row also carries a small trash icon to the right of its size. That
one always asks (`showDontShowAgain: false`), even after the bulk warning was
suppressed, because it sits next to the file name where a mis-click is easy.
