Browse and upload HPC project files from the agent panel

An agent that belongs to an HPC project now opens `ProjectFilesPanel` instead of
the local files panel. It lists the project tree, downloads and previews files,
creates folders, moves and deletes entries through the app's own dialogs, shows
the project quota, and uploads in 4 MiB chunks with progress and cancellation.
Dotfiles are hidden by default in both the project browser and the workspace
picker, a stalled listing times out instead of spinning forever, a failed page
load keeps the browser usable and retryable, and a stale pagination cursor can
no longer merge the wrong page into the list.
