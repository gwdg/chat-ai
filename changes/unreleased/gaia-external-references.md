# GAIA offers the external-references switch

The GAIA brand (and therefore the GAIA deployment) hid
“Externe Referenzen laden” in Settings → Advanced → Rendering, because
`restrictions.external.external_references` was `false`. Rendered HTML blocks
could not load a library or image from another host, and a page that loaded
Chart.js from a CDN failed with `Chart is not defined` inside the sandboxed
iframe.

`gaia` and its `gaia-tutor` sub-brand now allow external references, and the
GAIA config starts with the values GAIA prescribes: `html_render_mode: "render"`,
`html_load_external: true` and `html_sanitization: "relaxed"` (both the local
`front-gaia.json` and the committed sample).

A new brand lock, `restrictions.locks.html_rendering`, takes the three controls
away from the user: the Advanced tab no longer renders them, the selectors use
the deployment defaults even when a profile stored something else, and the Meta
chat neither proposes nor applies changes to them. Profile → Institution lists
“HTML-Darstellung” among the fixed settings. The values stay deployment data, so
a brand still only narrows; another deployment can lock different defaults.

The per-block “Show code” toggle remains, and scripts still run only in the
sandboxed iframe whose CSP follows these settings.
