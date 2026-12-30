### Keep sidebar menus on screen on phones

The conversation, topic and Unsorted Chats "…" menus used a fixed right-of-button position; on a phone the row button sits near the right edge, so the menu was rendered off-screen to its right and could be clipped by the sidebar drawer. Those menus are now portalled to the document body and placed beside the trigger with viewport flipping/clamping, including height capping and scrolling in short landscape viewports. They also expose `menu`/`menuitem` roles, move focus to the first item, support arrow/Home/End navigation, and return focus to the trigger on Escape.

Row action buttons that were revealed only by hover (workspace actions, workspace chat detach, agent/session menus, source controls, message/reference actions) now also show on touch devices via a `touch:` media variant and on keyboard focus. Popover panels get an 8 px viewport padding, and shortcut tooltips are clamped to the viewport.
