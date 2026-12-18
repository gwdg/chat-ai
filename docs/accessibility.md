# Accessibility checks

This note explains how to inspect Chat AI with a screen reader and its
accessibility tree, and how to reproduce the automated audit.

## Start the app

The deterministic fixture needs no API key or real model:

```bash
cd e2e
npm run serve:e2e -- --default
# app:     http://127.0.0.1:8090/
# mock API: http://127.0.0.1:8091/
```

The first visit shows the welcome dialog; **Skip tour** gets you to the normal
chat shell. The fixture uses small deterministic models and answers
`/chat/completions` with a mocked reply.

## With a real screen reader

A screen reader reads the operating system/browser accessibility tree. The
important part is that the browser exposes one:

- **Linux:** install Orca (`sudo apt install orca`). Start Chrome/Chromium with
  `--force-renderer-accessibility`, or open `chrome://accessibility` and enable
  native accessibility support for the tab, then run `orca`. Without a display,
  use the accessibility-tree and keyboard checks below instead.
- **Windows:** start NVDA, then Chrome or Edge.
- **macOS:** start VoiceOver (Command-F5) with Chrome or Safari.

Typical screen-reader checks:

1. Landmark and heading navigation: the page has one `main`, a labelled sidebar
   `navigation`, a `banner` header, `contentinfo` footer and a reachable page
   heading. The first `Tab` stop is the **Skip to main content** link.
2. Linear reading (browse/virtual cursor): each control is announced with its
   role, name and state (buttons vs. links, switch / pressed / expanded /
   selected, labelled sliders and textboxes).
3. Keyboard only: `Tab`/`Shift+Tab` reaches every control in visual order,
   focus stays visible (including in hover-only message action rows), `Escape`
   closes dialogs/popovers, and focus returns to the trigger afterwards.
4. Dialogs: the welcome and settings dialogs have an accessible name, headings,
   a close button and a focus trap. The settings dialog exposes its tab rail as
   navigation and the content sections as regions.
5. No nested controls: a row that opens a topic/workspace must not contain the
   collapse or options buttons; toggles are either a native checkbox or a
   `role="switch"` button with its own accessible name.

## Inspecting the accessibility tree

### Chrome DevTools

Select an element in **Elements → Accessibility** to see its computed role,
name, description, state and whether it is focusable. The **Accessibility tree**
tab (and `chrome://accessibility`) shows the full tree the screen reader
receives, including hidden/offscreen nodes and `aria-hidden`/`inert` effects.

### Playwright ARIA snapshot

Playwright prints the same tree as YAML; this is useful for reviewing what a
screen reader will read and for asserting names/roles in tests:

```js
await page.goto("http://127.0.0.1:8090/");
console.log(await page.locator("body").ariaSnapshot());
// or by role: page.getByRole("button", { name: /change model/i })
```

`page.getByRole(...)` queries match the computed accessibility tree, so they
catch missing labels, wrong roles and hidden duplicates. The browser test
fixtures already use this style; a headless Chrome session can also call
`Accessibility.getFullAXTree` over the Chrome DevTools Protocol.

### axe-core

The repository does not ship axe as a dependency. To reproduce the audit
locally:

```bash
cd /tmp
npm pack axe-core && tar xzf axe-core-*.tgz
# inject package/axe.min.js into the page and run:
# axe.run(document, {
#   runOnly: { type: "tag", values: [
#     "wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"
#   ]},
# })
```

Test at least the initial chat, onboarding dialog, settings dialog, chat
settings and tools popovers, model selector and a sent conversation. Run in
both light and dark mode, in the two high contrast themes from the footer theme
chooser (**High contrast (bright)** and **High contrast (dark)**), and at
desktop and compact widths. Both high contrast themes should stay readable in
every popover and after sending a message.

Two findings are library/portal artifacts rather than page markup:

- Headless UI renders focus-guard `<button aria-hidden="true">` sentinels;
  axe reports `aria-hidden-focus` on them. They are not app controls and are
  not in the tab order.
- Portalled tooltips (`role="tooltip"`) and non-landmark popovers can trip the
  best-practice `region` rule; opening the popover inside a `role="region"`
  landmark (as the chat-settings, tools and model pickers do) removes the
  app-content part of that warning.

An automated pass is not a substitute for stepping through the main
conversation, a signed-in sidebar, keyboard focus and a dialog with the actual
screen reader.
