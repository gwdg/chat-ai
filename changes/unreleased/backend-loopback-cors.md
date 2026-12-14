Keep the backend on loopback and gate it with a CORS allowlist

`back/service.mjs` now listens on `BACK_HOST` (default `127.0.0.1`) instead of
every interface, and refuses to start on a non-loopback host unless
`BACK_AUTH_TOKEN` is set. With a token the app requires it as
`Authorization: Bearer …` or `x-back-token`, and `BACK_CORS_ORIGIN` (comma
separated, sensible localhost defaults) restricts which origins may call it.
Preflights pass through so the token check never breaks a browser pre-request.
