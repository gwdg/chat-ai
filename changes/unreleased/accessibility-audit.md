Improve screen-reader and keyboard accessibility after an accessibility-tree and axe-core audit.

- Add page landmarks (`header`, labelled sidebar `navigation`, `main`) and a
  visually-hidden page heading, plus a **Skip to main content** link.
- Give the welcome dialog an accessible name and label the temperature/top_p
  sliders, message action buttons, edit box, and tool switches.
- Remove nested interactive controls from topic rows, the user profile card
  and the tools panel (native switches / decorative toggle spans); make model
  entries keyboard-focusable buttons and remove the improper `listbox` role.
- Align accessible names with visible text (profile card, model chip, language
  picker, legacy Arcana row), hide offscreen/inactive sidebars with
  `inert`/`aria-hidden`, and fix low-contrast helper text, tabs, render-mode
  buttons and message metadata.
- Cover the remaining views found in the follow-up audit: every settings tab
  (including the memory, chat preference and encryption segmented controls),
  workspace create/edit/storage/file-preview views, topic pages, the offline
  agent page and its tools modal, the MCP catalog/modal, Arcana collection
  pages and editor tabs, and the standalone brand/sitemap/404/course pages
  (now with `main` landmarks and headings, and no nested `main` inside
  `AppFrame`).
- Raise low-opacity helper text across the UI to a readable contrast level,
  label the remaining selects and catalog filters, fix the dark theme's
  `accent-content` token and underline inline warning links, and correct small
  session-expand targets.
- Document how to use a screen reader, the Chrome accessibility tree,
  Playwright ARIA snapshots and axe-core in `docs/accessibility.md`.
