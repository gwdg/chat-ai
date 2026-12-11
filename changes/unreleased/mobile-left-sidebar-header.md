Keep the mobile header usable while the left sidebar is open

The mobile sidebar drawer used to cover the whole viewport, including the
header row. It now starts below the 56 px header and spans the remaining
height, and its backdrop starts there too. The hamburger and the panel's close
control therefore stay reachable while the drawer is open, so it can be opened
and closed without losing the header. The drawer also no longer repeats the
brand/AI-services mark, because the mobile header already shows it; only the
docked desktop sidebar keeps that header. The header toggle now uses the
`PanelLeftOpen`/`PanelLeftClose` icons instead of Carbon's four-line `Menu`, so
it reads as a left-side panel control.
