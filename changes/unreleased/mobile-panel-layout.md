# Mobile panel layout

The page shell now has one layout decision and four layers: the left navigation sheet, the central
content, the right side panel and the file preview above it.

- Phones (including landscape via a height rule) show one panel at a time; the left sheet covers the
  content area, the right panel replaces the chat with a back control, and it always starts closed.
- A chat or workspace click no longer opens the Files panel first: the `openWorkspacePanel` intent is
  ignored while compact. The header toggle is the only way in there.
- The compact top bar no longer carries the brand logo; the mark moved into the left sheet.
- Workspace, Meta, topic, agent, Arcana and course pages share `AppFrame`, so they follow the same
  panel rules instead of each having its own grid.
- The preview docks at the compact boundary too, so a landscape phone opens a full-screen file rather
  than squeezing it beside the chat.
- A short (landscape) viewport keeps the composer to one compact line and a tighter button row, so the
  conversation keeps its height.
- The user settings dialog opens full screen on a compact viewport and returns to the page (or left
  sheet) underneath when closed; above the compact tier it stays the centered card. Its tabs, Data
  sections and German title are checked in every tier. The deep-link ids and supported views are
  documented in AGENTS.md §4.39.
- The compact left sheet keeps the brand and the user avatar in its header; portrait and landscape
  both put Chatty and the centered new-chat/import actions in that same row and drop the large bottom
  profile card, leaving the chat list the height.
- The footer controls are 24 px on compact screens and sit on one line with the legal links; the
  separate icon row and its border are gone there.
- The reference panel's "Copy all" is an icon-only button in every view.
- The file preview hides its subtitle and the textual Typst toggle on compact screens, and the
  right-panel and lock buttons no longer draw a border.
- The file browser toolbar is icon-only in every view (Git, upload, new folder, new file, trash,
  rename, download, delete, detach, refresh) with its label and hint in the tooltip; the mobile
  create-workspace dialog is full screen and stacks its storage picker above the workspace files.

- Pages without a right panel (topic, course, agent, workspace files) no longer show a dead header
  toggle. The student and trainer course views were checked on phone, landscape and tablet: the role
  switch and tab strip remain reachable and the analytics tables scroll inside their cards.
- The mandatory brand consent gate (GAIA) is full screen on compact screens, so its long terms are
  readable on a landscape phone.

The new `e2e/tests/layout-panels.spec.ts` checks the stack and the settings dialog on phone,
landscape phone, small laptop, tablet and desktop.
