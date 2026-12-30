### Fix mobile layout across the remaining views

A full phone-view audit (412 px, 320 px and a 844×390 landscape) found and fixed the remaining
touch layout issues:

- The agent composer controls now wrap onto a second row instead of pushing the model selector off
  the right edge, and the compact header on an agent page shows the agent name instead of a chat
  model selector that could not change the agent's model.
- The topic/workspace icon picker is clamped to the viewport on narrow phones.
- The course Meta chat uses the shared `AppFrame` shell, so its mobile drawer, header and footer
  behave like every other page.
- Landing and 404 pages scroll on short phones and no longer overflow horizontally at 320 px.
- Prompt, agent and header popovers keep an 8 px viewport margin when anchored.
