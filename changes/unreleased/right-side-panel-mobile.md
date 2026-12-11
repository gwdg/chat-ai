Keep the right side panel reachable on small screens

The right rail is no longer shown as a collapsed 64 px strip on phones. Its
toggle sits in the top bar next to the data-safety lock and swaps out the chat
entirely: opening the panel replaces the chat with the full-width Files/Preview
rail instead of squeezing both side by side, and closing it brings the chat back
with no rail left visible. The small-screen state is shared through
`chatai:toggle-right-side-panel` and `chatai:right-side-panel-state`; the expanded
panel is capped at `calc(100vw - 4rem)` on wider phones. The collapse, expand and
resize labels now call it the "right side panel" instead of "What's New", since
the same panel also holds Files and Preview.
