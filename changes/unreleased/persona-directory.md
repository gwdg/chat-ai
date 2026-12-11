# Serve the personas from a local directory

`personaDirectory` in `front.json` names a local persona library (for example
`../chat-ai-personas`). Vite serves it under `/persona-source/` in development
and copies the files into the bundle, so `utils/personaCatalog.js` lists and
fetches personas from the deployment itself instead of `raw.githubusercontent.com`
and the GitHub tree API.

The same catalog feeds the "Import persona" browser, which no longer talks to
the GitHub contents API itself: it renders the catalog's entries, so both
sources list folders, titles and course badges the same way. A local directory
skips the `sessionStorage` catalog copy, so a stale web result cannot mask it.
Relative paths are resolved against `front/` and then against the config file's
directory; changes need a dev-server restart or a rebuild.
