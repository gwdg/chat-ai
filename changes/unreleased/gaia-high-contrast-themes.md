Add high-contrast dark and light themes to GAIA.

- Two extra brand themes in `config/branding/gaia/brand.json`:
  `high-contrast-dark` and `high-contrast-light`, with 2 px borders, neutral
  radii and foreground/background pairs kept above normal WCAG AA contrast.
- `brandCss` now honours `themes[].surfaces.sidebar`, so a custom theme can
  repaint the sidebar; the brand-level GAIA dark/business sidebar is unchanged.
- The tutor brand inherits both themes through `extends: "gaia"`.
