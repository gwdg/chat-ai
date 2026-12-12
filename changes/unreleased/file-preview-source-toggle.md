# Markdown and HTML previews can show their source

The shared file preview (`components/DocumentPanel/FilePreviewContent.jsx`, used
by the workspace Files tab, the agent file panel and chat attachments) rendered
Markdown through the chat renderer and HTML inside the sandboxed iframe, but a
read-only file had no way to show its text — the workspace tab's Preview/Edit
pair only exists for files with a writable editor, and a chat attachment has no
editor at all.

Both types now carry a **Show source / Show preview** button above the rendered
body. It is a view, never an edit: the source is read-only, and saving stays the
editor's job. The toggle resets with the next file, and plain text, CSV, PDF and
media previews are unchanged.

New strings: `file_preview.show_source` / `file_preview.show_preview` (en/de).
The button carries `data-guide="file-preview-source-toggle"` for a future tour
step.
