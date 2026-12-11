# Local courses load again

A deployment with `personaDirectory` serves personas from a root-relative path
(`/persona-source/...`). Opening a course then failed with "Failed to construct
'URL': Invalid base URL", because the course resolver used the persona URL as the
base for `new URL`, and a relative path is not a valid base.

`courseCatalog.js#resolveBaseUrl` now resolves the persona URL through
`document.baseURI` first, so a local course's skills, quiz, overview pages and
learning pages load from the same deployment. GitHub-hosted personas keep their
absolute URLs and behave as before.
