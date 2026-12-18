# Authentication and user identity in Chat AI

Chat AI is a static browser application plus a thin `back` proxy. Authentication
is therefore provided by the deployment's reverse proxy or API gateway; the app
does not ship a login screen or a user database.

## Request flow

1. The gateway authenticates the browser (for example Shibboleth, Keycloak/SAML
   or `auth_openidc`) and forwards the request to `front` and `back`.
2. The gateway injects trusted identity headers. Chat AI does not forward
   arbitrary browser headers as identity. The deployment must overwrite these
   headers at the edge.
3. `back` forwards requests to the upstream model API using the configured
   `apiKey`, or uses the incoming `inference-id` request header when `apiKey` is
   empty (the per-user gateway setup).
4. When `userDataPath` is configured, the app requests the user's profile from
   that endpoint. If it is unset, `getUserData` returns `null` and the Profile
   tab has no account data. The bundled `back` `/user` route returns a
   hard-coded placeholder and is only useful for local development.

## Minimal reverse-proxy setup

Keep the front end and back end on the same origin (or configure CORS), and
route `/models`, `/user`, `/documents/convert/file`, `/audio/*`, `/images/*`,
`/chat/completions` and `/feedback` to `back` as needed. A typical public
path setup is:

```json
{
  "backendPath": "/backend",
  "modelsPath": "/backend/models",
  "userDataPath": "/backend/user"
}
```

If the gateway adds a bearer key itself, leave `apiKey` empty in `front.json`
and configure the key in `secrets/back.json`. Do not put a real key into a
committed `front.json.sample`.

## Shibboleth / header-based identity

If Shibboleth or another proxy populates headers such as `X-Remote-User` or
`X-Mail`, map the authenticated identity to the headers your upstream expects
at the gateway (for example `inference-id` or a user-id header) and have the
gateway overwrite, never append, client-supplied copies. The browser never
needs to know the user's credentials. Configure the logout link/flow in the
gateway or brand configuration; deleting browser data only clears local
conversations and settings, not the SSO session.

For an engine deployment using the Chat AI compatibility routes under
`/assumes_behind_oidc`, the gateway must inject the `oidc_claim_*` headers the
engine expects. `fakeAuthHeaders` in `front.json` exists only for local test
stacks that impersonate that gateway; never enable it on a public deployment.

## OIDC gateway

With an OIDC proxy in front of `back`, leave `apiKey` unset so the browser
sends no `Authorization` header and the gateway authenticates the session.
Restrict `back` and its `/feedback` routes to the gateway (or another trusted
network), because `back` trusts its identity headers. The `/models` route of
`back` always returns HTTP 200, so check the response body for upstream
authentication errors.

## Local development

For local development, follow the Quick Installation Guide in the README and
copy `secrets/front.json.sample` and `secrets/back.json.sample`. The samples
have no real credentials; use a local test key or point `backendPath` at a
SAIA engine as documented in the README's *Calling a SAIA Engine Directly*
section.
