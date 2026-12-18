Render Typst only for Typst fences.

- `rendererComponents.code` used to hand every unmatched language to `TypstBlock` with
  `defaultRender={false}`, so a Python or shell block carried a "Render as Typst" control and a
  Typst compile path for content that is not Typst.
- Every other fence now renders as highlighted source through `Code.jsx`; only ` ```typst ` and
  ` ```typ ` blocks get the renderer and its toggle.
