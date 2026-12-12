# HTML blocks load a `<head>` library before the body uses it

A fenced ` ```html ` block (and the HTML file preview) collapsed the page's
`<head>` and appended its `<style>`/`<script>`/`<link>` elements at the end of the
`<body>`. That is why a generated page that loaded Chart.js in `<head>` and called
`new Chart(...)` in an inline `<body>` script failed in the sandboxed iframe with
`Uncaught ReferenceError: Chart is not defined` (at `about:srcdoc`): the library
script ran **after** the script that used it. The head assets now go to the
**start** of the body, which keeps the original execution order (and still lets
the stylesheet apply before body content paints).

Unrelated to that order: with **External references** off (the default), an
external library URL is removed by the sanitizer and blocked by the iframe CSP,
so the page cannot load a CDN build of Chart.js at all. Rendering a local
` ```chartjs ` block, which uses the bundled `chart.js`, needs no network and no
setting; a page that really wants a CDN library needs *Externe Referenzen laden*
plus the relaxed sanitization.
