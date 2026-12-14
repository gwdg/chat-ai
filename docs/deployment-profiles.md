# Deployment profiles and brands

Status: **first slice implemented; the rest of this document is the target
design.** The shipped part is the two-tier split (build-time deployment profile +
runtime brand), the Chat AI default brand, a **UGOE** sub-brand for members of the
University of Göttingen, and a `minimal` deployment. Section 15 lists exactly what
exists and where it differs from the text above; treat any other section as
planned work, not as a description of the current code.

This document describes how the web interface should support several
installations with one codebase: three heavyweight deployments (**Chat AI**,
**GAIA**, **OHB**), each of which may show different brands to different user
groups.

It builds on the existing configuration path (`secrets/front.json` → `vite.config.js`
→ `import.meta.env.VITE_*`) and does not replace it.

## 1. Goals and non-goals

Goals:

- One repository and one component tree for all deployments; a fix or a security
  patch is written once.
- A deployment can change which features exist, where UI blocks sit, which
  models are offered, and its legal copy.
- A deployment can serve several institutions with their own name, logo,
  colours, links and copy, resolved per user at runtime.
- Both tiers are ordinary, reviewable configuration with build-time validation.

Non-goals:

- A fork or branch per deployment.
- A brand *widening* what the deployment offers (a brand may narrow features,
  modules or the model list, never add to them).
- A runtime theme editor, or arbitrary CSS/HTML injected from a server.
- Per-deployment source files for individual components.

## 2. The two tiers

| Tier | Resolved | Decides | May not change |
| --- | --- | --- | --- |
| **Deployment profile** | Build time | Backend, models, features, layout, default brand, brand claim rules, legal copy | — |
| **Brand profile** | Runtime, per user | Name, logo, favicon, colours, links, footer, copy, and *narrowing* restrictions (fixed/allowed models, modules/features off, no external communication, fixed chat settings, hidden controls) | Enabling anything the deployment disabled; layout, routes, adding models |

```
secrets/front-chat-ai.json ─┐
secrets/front-gaia.json    ─┼─► vite build ─► dist/chat-ai, dist/gaia, dist/ohb
secrets/front-ohb.json     ─┘        │
                                     └─ brand chosen per user at runtime
```

Two invariants are enforced mechanically (the accessors make them impossible to
violate, not a review comment):

1. **A brand may only narrow, never widen.** It can switch a module or feature
   off, fix or limit the model list, and forbid options that leave the
   institution (web search, external models, MCP servers, external references in
   rendered content). It cannot re-enable anything the deployment disabled, add a
   model the deployment does not list, or change layout or routes. If an
   institution needs a different app, it needs a deployment.
2. **The server chooses *which* brand, never *what* the brand is.** A gateway may
   return a brand id; it may not return logos, URLs or CSS. Brand definitions stay
   in the build, so a misconfigured or compromised gateway cannot inject markup.

Consequence: GAIA with twenty institutions is one build with twenty brand
profiles. Chat AI is one deployment with a single brand, using the same
machinery.

## 3. File layout

Configuration is split by nature: operations that may contain secrets stay
gitignored; product configuration is committed, reviewed and tested.

```
secrets/
  front-chat-ai.json          ops per deployment (gitignored)
  front-gaia.json
  front-ohb.json
  front.base.json             shared ops defaults, extended by the above (optional)

front/src/config/branding/
  chatai/
    brand.json               name, links, footer, theme, asset file names
    logo.svg
    logo-small.ico
    logo.png
    favicon.ico
  ugoe/
    brand.json
    logo.svg
    logo-dark.svg
    mark.svg
    mark-dark.svg
    favicon.ico
  gaia/
    brand.json               also sets "ui": { "course_material": true }
    features/
      course-material/        UI + chat tools that only this brand ships
        index.js              key, fences, personaBanner, chatTool
        CourseQuizBlock.jsx   renders a ```gaia-quiz fence
        CoursePageBlock.jsx   renders a ```gaia-page fence
        CourseMaterialAsk.jsx hint row + ask buttons in the persona chat banner
        courseMaterialText.js shared search helpers
        courseQuizPrompt.js   quiz fence parse/selection, tool result text
        coursePagePrompt.js   page fence parse/selection, tool result text
        courseQuizTool.ts     the show_course_quiz function tool
        coursePageTool.ts     the show_course_page function tool
        combineTools.ts       merges both tools into the one chatTool
  restricted/
    brand.json               generic example of a restricted brand (JSON only)

front/src/config/deployments/
  chat-ai/
    index.json                modules, features, layout, default brand, claim rules
  gaia/
    index.json
  ohb/
    index.json

front/scripts/resolve-config.mjs   extends, merge, validate; used by vite.config.js
front/src/config/deploymentProfiles.js  loads deployment profiles (dependency-free)
front/src/config/deployment.js     build-time accessors (features, layout, rules)
front/src/config/brandConfig.js    deployment's brand selection (default, field, rules)
front/src/config/brandPolicy.js    brand restrictions: model/module/feature/external policy
front/src/config/brands.js         brand loader, lookup + claim rules
front/src/config/brandFeatures.js  brand-owned UI and chat tools (features/<key>/index.js)
front/src/config/BrandProvider.jsx brand context, document/title/favicon updates
```

A brand folder need not carry images: `restricted/` is `brand.json` alone and
inherits the Chat AI assets and footer. `mergeBrand` treats a missing value as
"not set" (it does not erase the inherited one); only `null` or `false` clears.

A brand is one folder under `config/branding/`: `brand.json` plus the images it
names. `brand.json` holds everything about the brand — name, logo variant, links
and **footer**, theme and surface colours, aliases — so nothing about a brand is
spread over the deployment profile or a defaults module. The loader resolves the
file names to hashed build URLs (`?url&no-inline`), so brands are part of the
bundle and the service worker caches them like any other asset. The only
exception is `front/public/chat-ai.ico`, which `index.html` points at before the
app boots; the brand's own `favicon` replaces it on mount.

## 4. Deployment profile

### 4.1 Ops file (`secrets/front-<id>.json`)

Holds what is specific to one installation and may be secret. It reuses the
existing keys and mapping in `front/vite.config.js`.

```jsonc
{
  "deployment": "gaia",
  "mode": "build",
  "port": 8082,
  "backendPath": "https://gaia.example.org/v1",
  "modelsPath": "https://gaia.example.org/v1/models",
  "userDataPath": "https://gaia.example.org/v1/user",
  "apiKey": "",
  "default": { "model": { "id": "…" } },
  "extends": "./front.base.json"
}
```

`deployment` selects the product-config directory. `extends` is resolved by
`resolve-config.mjs`: deep merge, arrays replace, cycles rejected, unknown keys
rejected. `mode`, `port` and `apiKey` keep their current meaning.

### 4.2 Product file (`front/src/config/deployments/<id>/index.json`)

```jsonc
{
  "schemaVersion": 1,

  "modules": {
    "tools": true,
    "feedback": false,
    "choices": true,
    "agent": true,
    "agents": true,
    "arcanas": true
  },

  "features": {
    "meta_chat": true,
    "workspaces": true,
    "mcp_servers": true,
    "e2ee": true,
    "tutorials": true,
    "import_git": false,
    "memories": true
  },

  "models": {
    "allow": [],
    "deny": []
  },

  "layout": {
    "variant": "classic",
    "sidebar": { "sections": ["pinned", "chats", "workspaces", "agents", "mcp"] },
    "header": { "items": ["menu", "brand", "model", "warning"] },
    "prompt": { "items": ["attachments", "workspace", "tools", "model", "send"] },
    "footer": { "visible": true }
  },

  "brands": {
    "default": "chat-ai",
    "trustedField": "brand",
    "rules": [
      { "claim": "oidc_claim_o", "equals": "University X", "brand": "uni-x" },
      { "claim": "email", "suffix": "@uni-c.example", "brand": "uni-c" }
    ]
  }
}
```

`features` is separate from `modules` on purpose: `modules` are the coarse product
areas that already gate routes and code paths, `features` are the finer switches
inside an area (`web_search` inside tools, `import_git` inside workspaces).
Existing defaults are preserved per key; see section 9. A feature also removes
the preferences that only serve it: `features.memories: false` (as the GAIA
profile sets) hides the Memories tab, the per-chat memory mode and the Meta
chat's memory tools, and forces recall/learning off.

The deployment names the default brand and the claim rules; what a brand looks
like lives in its own folder, `front/src/config/branding/<folder>/brand.json`
(section 5).

### 4.3 Brand resolution

Precedence, first hit wins (as implemented, see section 15):

1. A matching `brands.rules` entry with `"pin": true`. A pinned identity cannot
   change the brand at all: this outranks the query parameter, the stored
   override and `trustedField`. Use it for an organisational unit that must
   always receive one brand (and its feature restrictions).
2. A `?brand=<id>` query parameter, kept in `localStorage` so every tab of the
   origin sees it — a link opened in a new tab starts with an empty
   `sessionStorage`, which is why the preview used to disappear there. It is
   dropped when the profile proves a pinned identity, and another `?brand=`
   replaces it (the deployment's default id returns to the normal brand).
   Testing override only.
3. `userData.brand` / the deployment's `trustedField`, if it names a known profile.
4. The first matching rule in `brands.rules`.
5. `brands.default`.

Rules support `equals`, `contains`, `suffix` and `oneOf` on one claim or a list of
claims. `contains` is what matches a group list such as
`oidc_claim_groups: ["UGOE:members"]`. No regular expressions: they are
unnecessary here and easy to get wrong. An unknown brand id never breaks the page;
it falls back to the default.

A rule with `"pin": true` behaves like the other rules until it matches, and then
also removes the testing override for that visit. A user outside the pin still
sees the brand through `?brand=<id>`, so a support person can preview it without
impersonating the identity. The Chat AI deployment uses this for the `A030`
tenant: `ou`, `oidc_claim_ou`, `org` or `organization` equal to `A030`, or an
email address whose domain matches the tenant's configured mail suffix, receives
the `a030` brand. It keeps the Chat AI look but its brand profile disables
`workspaces` entirely, with no control to switch the brand back.

Brands are merged over Chat AI when the profile is read, and the deployment table
only names the default brand and the claim rules, so runtime resolution is a
lookup. A gateway cannot add a brand without a rebuild; that is the price of the
security invariant, and a logo change is cheap to ship.

## 5. Brand profile

The file lives at `front/src/config/branding/<folder>/brand.json`; `id` is the
canonical brand id (defaulting to the folder name) and the image values are file
names next to that JSON. A profile may be partial: anything it omits is merged
over the Chat AI brand, so a sub-brand usually only names its colours and its
own links.

```jsonc
{
  "id": "uni-x",
  "aliases": ["university x", "uni-x.example"],
  "name": "AI X",
  "shortName": "AI X",
  "homeUrl": "https://ai.uni-x.example/",
  "locale": "de",
  "toolboxName": "AI X Tools",

  "logo": { "alt": "AI X", "headerVariant": "mark" },  // files come from "assets"
  "assets": {
    "full": "logo.svg",
    "fullDark": "logo-dark.svg",
    "mark": "mark.svg",
    "favicon": "favicon.ico"
  },
  "theme": {
    "light": {
      "primary": "#123f7a", "primaryContent": "#ffffff",
      "accent": "#0a7d55", "accentContent": "#ffffff",
      "base100": "#ffffff", "base200": "#f6f7f9", "base300": "#e5e7eb",
      "baseContent": "#1a1a1a", "info": "#0a7d55", "chat": "#eef4fb"
    },
    "dark": {
      "primary": "#6aa9e9", "primaryContent": "#0b1220",
      "accent": "#4ade80", "accentContent": "#052e16",
      "base100": "#22262b", "base200": "#171a1e", "base300": "#343a41",
      "baseContent": "#f5f5f5", "info": "#6aa9e9", "chat": "#2b2b2b"
    }
  },

  // Per-surface overrides. The sidebar is the only surface today; it repaints
  // the daisyUI variables inside `.brand-sidebar`, so every utility already in
  // that subtree (bg-base-100, hover:bg-base-200, text-accent, …) follows.
  "surfaces": {
    "sidebar": {
      "light": {
        "background": "#d7e7f1", "hover": "#c5dbea", "border": "#b2cddf",
        "content": "#10233a", "accent": "#123f7a"
      },
      "dark": {
        "background": "#1b2b38", "hover": "#243748", "border": "#31505f",
        "content": "#e6f0f6", "accent": "#8ab8cf"
      }
    }
  },

  // Optional full-width bar above every page.
  "header": {
    "logo": "logo.svg",
    "logoAlt": "AI X",
    "title":   { "en": "AI Assistant", "de": "KI-Assistent" },
    "subtitle": { "en": "Instructions and working aids", "de": "Anweisungen und Arbeitshilfen" },
    "textColor": "#123f7a",
    "backgroundColor": "#ffffff"
  },

  // HTML files inlined at build time; the UI language selects one.
  "disclaimer": {
    "de": "disclaimer.de.html",
    "en": "disclaimer.en.html"
  },
  "chatDisclaimer": {
    "de": "chat-disclaimer.de.html",
    "en": "chat-disclaimer.en.html"
  },
  "systemPrompt": "system-prompt.md",

  "links": {
    "imprint": "https://uni-x.example/imprint",
    "privacy": "https://uni-x.example/privacy",
    "terms":   "https://uni-x.example/terms",
    "docs":    "https://uni-x.example/docs",
    "models":  "https://uni-x.example/models",
    "support": "mailto:support@uni-x.example"
  },

  "footer": {
    "help": "help.pdf",
    "isoCertified": false,
    "links": {
      "privacy": {
        "label": { "en": "Data Privacy for University X", "de": "Datenschutz für Universität X" },
        "url": "https://uni-x.example/privacy"
      },
      "support": { "label": "Support", "url": "mailto:support@uni-x.example" }
    }
  },

  "copy": {
    "data_security_notice": "…",
    "data_security_notice_e2ee": "…",
    "external_model_notice": "…"
  },

  "announcement": "Plain-text announcement for this brand.",

  // Who provides this installation, shown in Profile → Institution.
  "institute": {
    "name": { "en": "University X", "de": "Universität X" },
    "unit": "Central IT Services",
    "description": { "en": "Operated for members of University X.", "de": "Betrieben für Angehörige der Universität X." },
    "contact": "mailto:support@uni-x.example",
    "links": [
      { "label": { "en": "Usage rules", "de": "Nutzungsregeln" }, "url": "https://uni-x.example/chat-ai" }
    ]
  },

  // Everything a brand narrows. Only `false`/`"false"`/`null` is honoured, so a
  // restriction can never turn something on.
  "restrictions": {
    "notice": { "en": "Only the approved model is offered.", "de": "Nur das freigegebene Modell wird angeboten." },
    "models": { "fixed": "qwen3-30b-a3b-instruct-2507" },
    "modules": { "agents": false, "arcanas": false, "speech": false },
    "features": { "workspaces": false, "mcp_servers": false },
    "external": {
      "web_search": false,
      "external_models": false,
      "mcp": false,
      "external_references": false
    }
  }
}
```

Rules:

- Every `copy` value renders as **text**, never HTML. The deployment announcement
  keeps its current HTML behaviour; a brand announcement is plain text and must
  not reuse `dangerouslySetInnerHTML`.
- Colours are validated as `#rgb`, `#rrggbb` or `#rrggbbaa`. Links must be
  `https:` or same-origin. Brand ids match `[a-z0-9-]+`. Unknown keys fail the
  build.
- `theme` accepts the daisyUI palette tokens (`primary`, `primaryContent`,
  `secondary`, `accent`, `neutral`, `base100`, `base200`, `base300`,
  `baseContent`, `info`, `success`, `warning`, `error`, the matching `*Content`
  pairs and `chat`). A brand may override any subset; everything it omits keeps
  the Chat AI value.
- `surfaces` repaints a named subtree rather than the whole page. `sidebar` maps
  `background` → `--color-base-100`, `hover` → `--color-base-200`, `border` →
  `--color-base-300`, `content` → `--color-base-content` and `accent` →
  `--color-accent` inside `.brand-sidebar`, which `SidebarRail`, `SidebarPanel`
  and `SidebarDrawer` carry. Existing utilities in that subtree (`bg-base-100`,
  `hover:bg-base-200`, `text-accent`, …) then follow without per-component
  classes. Light and dark are separate blocks, so a brand with no dark surface
  values keeps the values from `theme.dark`.
- `footer.links` is keyed by link id and merged, so a brand changes one entry
  without repeating the list. An entry may set `label` (string or `{en, de}`),
  `url` (defaults to `links.<id>`) and `visible: false`; a new id appends a link.
  `footer.isoCertified: false` removes the ISO 27001 claim in brands that do not
  hold that certificate.
- `header` is optional: a brand without it renders no bar, so Chat AI and UGOE
  are unchanged. `logo` names a file next to `brand.json`; `title`, `subtitle`
  and `logoAlt` are presentation only, and `textColor`/`backgroundColor` are any
  CSS colour.
- `disclaimer` and `chatDisclaimer` name HTML files (or a `{de, en}` map). The
  loader inlines them with `?raw`, `BrandDisclaimer`/`BrandChatWarning` sanitize
  them with DOMPurify (allowing `target`) and style the plain tags `h2`, `p`,
  `strong`, `ul`, `ol` and `a`. A missing value renders nothing.
- `systemPrompt` names a Markdown file (or a `{de, en}` map) whose text becomes
  the system message of a new conversation; without it the Chat AI default
  “You are a helpful assistant.” is used.
- `footer.help` names a PDF next to `brand.json` or an absolute `https://` URL.
  When set, the footer shows a localized Help link in a new tab; relative files
  go through `withBase`, so a sub-path deployment keeps working.
- `institute` describes **who provides** the installation. It is rendered in the
  Profile tab's **Institution** section
  (`modals/UserSettings/ProfileSettings.jsx` + `InstituteSection.jsx`) together
  with every narrowing `restrictions` declares, so a user sees the limitations
  and who to contact before using an option that is missing. `name`, `unit`,
  `description`, `notice` and each link `label`/`description` are localized
  (string or `{en, de}`). `contact` is a `mailto:`/`https:` URL; `links` is an
  array (or an id-keyed object) of `{label, url, description?}`. Links open in a
  new tab. With neither `institute` nor `restrictions` the section (and its tab)
  is absent, so Chat AI is unchanged.
- `restrictions` switches things off. **Only `false`, `"false"` and `null` are
  honoured, and they can only narrow.** `models.fixed` pins one model id - or an
  ordered list of equivalent ids, e.g. `["deepseek-v4.1-flash-1017",
  "bridge/deepseek-v4.1-flash-1017"]`, of which the first one the server offers is
  used - and `models.allowed` keeps an allowlist (neither can add a model the
  deployment does not list); `modules` and `features` disable the names used by `utils/modules.js`
  and `config/deployment.js`; `external` disables `web_search`,
  `external_models`, `mcp` and `external_references`. `locks` keeps a control
  fixed (`tools`, `chat_settings`, and `model` implied by `models.fixed`; **only
  `true`** locks, so a sub-brand inherits a lock and can only unlock it with
  `false`) and `ui` hides a presentation-only control (`model_selector`,
  `external_warning`; **only `false`** hides, so the default is visible). A locked
  tools block is reset to the deployment defaults in `getDefaultSettings`, a fixed
  model narrows the model list to the offered ids in the list's order, and the
  Meta chat drops `SET_CONVERSATION_SETTING` / `CREATE_CHAT` overrides for a locked
  key. If none of the pinned ids is offered, the app reports the missing model
  instead of falling back to another (possibly external) one. The block
  `notice` is localized and explains the narrowing in the user's words.
- The restrictions are read through `config/brandPolicy.js`
  (`brandDisablesModule`, `brandDisablesFeature`, `isBrandExternalAllowed`,
  `applyBrandModelPolicy`, `brandRestrictionSummary`, `isBrandLocked`,
  `isBrandUiVisible`) from the accessor and request
  paths, so enforcement does not depend on a component remembering to hide
  something: the model selector's list, the tool rows and their request payload,
  MCP server resolution, the agent bridge's MCP relay, the HTML preview's
  external-reference switch and the workspace MCP source all consult it. A stored
  conversation or preference keeps its value, but an active brand's restriction
  wins while it is active.
- A brand profile may not *enable* `modules`, `features` or a model: it can only
  disable or narrow them (invariant 1). `layout` and routes are still
  deployment-only.
- A brand cannot suppress `WarningExternalModel` or the data-security notice;
  restriction only removes the external option itself.

The MPG/OHB brand lives in `front/src/config/branding/mpg-test/` (its content
files were migrated from the old build-time `branding/mpg-ohb/` folder). The
folder name is only a container: the brand's identity is `id: "mpg-test"` inside
its `brand.json`, so renaming the folder alone changes nothing a selector
matches, while changing the id changes every selector at once. A deployment
becomes the MPG look with `"brands": { "default": "mpg-test" }` in its profile;
for a visit, `?brand=mpg-test` (or the aliases `mpg-ohb` / `ohb`) selects it. The
old `?brand=mpg` no longer resolves. Chat AI and UGOE define none of the new
surfaces, so they render exactly as before.

### 5.1 Brand-owned UI and chat tools

A brand may ship its own presentation and its own app-side chat tools, but only
inside its folder. `brand.json` switches them on in a `ui` object, and the code
lives in `branding/<folder>/features/<feature-key>/index.js`:

```jsonc
// brand.json
{ "ui": { "course_material": true } }
```

```js
// features/course-material/index.js
export default {
  key: "course_material",          // the `ui` flag, not necessarily the folder name
  fences: { "gaia-quiz": CourseQuizBlock, "gaia-page": CoursePageBlock },
  personaBanner: CourseMaterialAsk, // one row in PersonaChatBanner
  chatTool: ({ persona }) => …,    // OpenAI function tools + their runner
};
```

`config/brandFeatures.js` loads every such folder with `import.meta.glob`, keeps
the ones the **merged** profile enables (`ui.<key> === true`, so an `extends`
parent's flag and module are inherited together) and exposes `brandFence`,
`brandPersonaBanners`, `brandChatTool` and `brandFeatureFlag`. The fence branch is
checked in `MarkdownRenderer` before the built-in renderers; the banner row is
rendered by `PersonaChatBanner`; and a contributed tool runs inside the app — on
the plain chat path (`utils/sendMessage.jsx`, a bounded function-tool loop) and in
the Browser agent (`agent/runAgent.ts`). On the plain path the function tools ride
alongside the gateway's server-side tool list when `enable_tools` is set;
`utils/brandChatTools.js` only skips models without tool support and speech turns.

This is deliberately narrower than a deployment: a brand still cannot add a
module, a feature flag, a route or a setting, and nothing here may widen a
restriction. The GAIA course-material feature is the worked example; it is switched
on in `gaia/brand.json` and inherited by `gaia-tutor`.

## 6. Runtime behaviour

- `BrandProvider` (context, like `FilePreviewContext`) is mounted in `main.jsx`
  outside `App`, starts with the deployment's default brand, resolves the user's
  brand when `/user` answers, and exposes `{ brand, brandId }` through
  `useBrand()`. `App` calls `useBrand()` so the tree re-renders when the claim-
  resolved brand arrives; `BrandProvider` writes it into module state with
  `setCurrentBrand()` during render, which is what the non-React accessors
  (`isFeatureEnabled`, `moduleValue`, `brandPolicy`) read. Without that
  subscription a restriction would only apply on the next unrelated render.
- The resolved brand is **not** persisted in Redux or `localStorage`; it is
  derived from the session user, and persisting it would leak one user's branding
  into the next session on a shared machine. Only the explicit `?brand=` testing
  override is stored (see 4.3) and it is dropped for a pinned identity. A
  `sessionStorage` entry may cache the last resolved id for the first paint and is
  cleared before the Keycloak redirect.
- **CSS:** a brand's colours are written at runtime into a single
  `<style id="brand-theme">` element in `<head>` (built once per brand change, not
  one block per brand in the bundle):

  ```css
  :root { --color-primary: #123f7a; --color-base-200: #f6f7f9; --chat: #eef4fb; }
  body.dark { --color-primary: #6aa9e9; --color-base-100: #22262b; --chat: #2b2b2b; }
  body:not(.dark) .brand-sidebar { --color-base-100: #d7e7f1; --color-accent: #123f7a; }
  body.dark .brand-sidebar { --color-base-100: #1b2b38; --color-accent: #8ab8cf; }
  ```

  React sets `document.documentElement.dataset.brand` as well. This survives the
  dark-mode specificity trap: the `.dark` block in `index.css` re-declares `--chat`
  and the `base-*` colours on `<body>`, so a brand's dark values must be emitted
  against `body.dark`, not only against the root element. Only values that parse as
  hex colours are emitted, so a malformed profile cannot inject CSS.
- **First paint:** the deployment's default brand paints first; the brand swaps
  after `/user` resolves. There is no inline bootstrap script and no
  `transformIndexHtml` step.
- **Document metadata:** `applyBrandDocument()` updates `<link rel="icon">` and
  `<meta name="theme-color">`; `hooks/useTabTitle.jsx` reads the brand name.
- **Assets** are file names next to the brand's `brand.json`, resolved through
  `import.meta.glob(..., { query: "?url&no-inline" })` and served as hashed build
  assets with `withBase()` so a sub-path deployment works. Adding a logo is a file
  in the brand folder, not a JavaScript change; there is no public mirror.

## 7. Layout and positions

Three levels, in increasing cost:

| Level | Mechanism | Added by |
| --- | --- | --- |
| Order of existing blocks | `layout.sidebar.sections`, `.header.items`, `.prompt.items`, validated against a known id list | Configuration |
| Visibility of blocks | Omit an id; prefer `features` when the block has a route or model tools | Configuration |
| Structure | Named `variant` (`classic`, `focus`, `compact`), each a coded branch | Code change + test |

Only the first two are free-form. A `variant` is enumerated on purpose:
free-form positions ("prompt top-right") are untestable and drift. Current
anchors: `Pages/ChatPage.tsx` grid, `components/Sidebar/SidebarContent.tsx`
sections, `components/Prompt/*` rows, `components/Footer/CollapsibleFooter.tsx`.

An unknown section id, a duplicated id or an unsupported variant fails the
build.

## 8. Feature gating

A feature switch must be applied in all three places, or users see dead buttons:

1. **Route** — `Route/PublicRoute.tsx` (`/meta`, `/workspace/:id`, `/agent/:id`).
2. **Entry point** — sidebar sections, prompt buttons, settings tabs, header icons.
3. **Behaviour** — agent tool registration and request fields:
   `agent/runAgent.ts`, `agent/workspaceTools.ts`, `agent/connectedAgentTools.ts`,
   `agent/mcp.ts`, `utils/sendMessage.jsx`.

Additional rules from this repository:

- Feature guides (`config/featureGuides.js`) must be filtered by enabled feature;
  hidden UI must not be offered in tours. `FEATURE_GUIDE_AVAILABILITY` and
  `USE_CASE_AVAILABILITY` hold that rule, and the catalogs, the Meta chat's
  `list_tutorials` / `start_tutorial` / `start_use_case`, the markers and
  `FeatureGuideContext#startGuide` all read them through
  `isFeatureGuideAvailable()` / `isUseCaseAvailable()`. `npm run validate:guides`
  stays part of the check and fails on a tools or Meta-chat guide without an
  entry.
- The Meta chat must be able to read the deployment and brand state. Add brand id,
  deployment id and the resolved feature map to `get_user_settings` and the
  `list_*` tools' output. A mutation proposal is optional and read-only is the
  expected default for branding.
- If a disabled feature should also leave the bundle, the boundary must become a
  dynamic import. Hiding the entry point alone does not remove the code.

### 8.1 Requirements per switch

The tables below answer two questions for every switch: **what must be true for
the control to appear**, and **what must additionally work for it to do
anything**. A switch is never enough on its own when its entry point sits behind
another gate. Unless stated otherwise, defaults come from
`utils/modules.js` / `config/deployment.js` and are read through the accessors,
never from `VITE_MODULE_*` directly.

Legend: **Deployment** = `modules` / `features` in `deployments/<id>/index.json`
(or the matching `front.json` key), **Brand** = `restrictions` in
`branding/<folder>/brand.json`, **User** = a per-user setting, **Runtime** = a
service, probe or model capability rather than a configuration switch.

#### Modules

| Module | Default | Entry points | Requirements / interactions |
| --- | --- | --- | --- |
| `tools` | off | Tools button, GWDG Tools panel, per-tool switches, tool tours | The panel is also rendered in agent mode (`tools OR agent`), and a brand that sets `locks.tools: true` removes it and every tool tour. Each row adds its own gate: the MCP row needs `mcp_servers` and `external.mcp`; Arcana Tools needs `arcanas` **and** `agent`; the legacy Arcana row needs `arcanas`; image/audio/document tools need their engine service and a tool-capable model. |
| `agent` | on | Browser agent on send, app-side file/workspace/MCP/Arcana tools, agent tours | Needs a model that reports tool support (`apis/agentEndpoints.ts#modelSupportsTools`); otherwise the plain chat path runs and the prompt shows a warning. File tools need `tools.browser_storage` or an attached workspace; the workspace tools need `features.workspaces`; Arcana read tools need `arcanas`; MCP tools need `mcp_servers` + `external.mcp` + the per-chat MCP switch; media tools need the deployment's image/document/speech services. |
| `agents` | on | Sidebar Agents section, `/agent/:id`, workspace Agents panel and pinned agents, agent tours | Sidebar and pinned rows need the Advanced experience level; the section does **not** need `mcp_servers`. A remote agent needs a reachable direct OpenCode server (loopback, or any host with `allowDirectAgents: true`) or the SAIA agent service (`serviceAgentId`, possibly through the tunnel); the workspace bridge and agent-files source need `features.workspaces`. |
| `arcanas` | on | Sidebar Arcanas section, `/arcana/:collection`, Arcana Tools row, share-link card, Arcana tours | The sidebar section needs the experience level Intermediate or Advanced; the level control is offered when **any** level-gated area exists, so Arcanas alone is enough (it does not need agents or MCP). Collections need the `saia-rag` health probe. Arcana Tools and the chat link also need `agent` plus a tool-capable model. The workspace's `saia-rag` drive is deliberately independent of this module (it follows `workspaces`). |
| `feedback` | off | Answer ratings, conversation analysis, Profile → Feedback switch, feedback tour | Needs a receiver: `feedbackPath`/`VITE_FEEDBACK_ENDPOINT` (`apis/feedback.js#isChatFeedbackEnabled`). The bug report in the footer depends on the receiver alone, not on this module. A brand consent gate (`advanced_logging`/transcript consent) additionally controls whether chat text may be sent. The Meta chat drops both feedback settings when module or receiver is missing. |
| `choices` | off | Chat suggestions / answer alternatives, suggestion preference | Needs `suggest_user_prompts` and the title/proposal model calls; no extra service or module. |
| `speech` | off (`false`) | Speak buttons, audio preferences, read-aloud tour | `"browser"` (or `true`) uses the browser's own voices and needs no backend. An object `{model, voice}` uses the engine's TTS service (SAIA `kokoro-82m`); without that instance the button stays but synthesis fails. The module value is parsed in `utils/speechAudio.js#getSpeechModule`, never read raw. |
| `sync` | off | Sidebar sync button, Data → Server synchronization, first-run offer, sync tour; Meta `sync_enabled`/`sync_auto` proposals | Needs the SAIA filesystem (`saia-fs` health), write access there, a passphrase (or a passkey binding), and the user must switch synchronization on. The onboarding offer additionally needs the `saia-fs` probe. Without the module no sync UI or Meta proposal appears. |

#### Features

| Feature | Default | Entry points | Requirements / interactions |
| --- | --- | --- | --- |
| `meta_chat` | on | Sidebar AI icon, `/meta`, Meta-chat tours | Works without any other module (the `minimal` profile keeps it). Needs a model that follows function tools; it sends its own tool definitions. Tools for disabled areas are filtered where a mapping exists (tutorials, memories, workspaces); other tools still appear and report whatever the store holds. |
| `workspaces` | on | Sidebar Workspaces, `/workspace/:id` and `/workspace/:id/files`, attach buttons, workspace tours, file manager | The sidebar section and the prompt button are hidden at the Beginner experience level. Browser storage works standalone. Local folders need a secure context and `showDirectoryPicker`. The `saia-fs` and `saia-rag` drives need their health probes. MCP sources need `mcp_servers` (or a local MCP URL). Agent file sources need `agents` and a local agent. Cloning a repository into a workspace needs `import_git` **and** a local OpenCode agent; the browser-side Git client in the file manager is independent of both. |
| `mcp_servers` | on | Sidebar MCP Servers section, MCP row in GWDG Tools, server picker, MCP tool policy, MCP tour | Sidebar and picker need the experience level Intermediate or Advanced; the row needs the tools panel (`tools OR agent`); all of it needs brand `external.mcp`. Actual calls need at least one configured server and (for chat turns) the per-chat MCP switch, plus `user_settings.mcp_tool_policy` not `"never"`. |
| `e2ee` | on | Encryption settings tab, green lock on keyed models, E2EE tour | The Encryption tab is hidden at the Beginner experience level and returns with Intermediate. Needs a published X25519 key bound to each model (`e2ee_keys` + `e2ee_models`) and a node behind that model that speaks the sealed protocol. Only `/chat/completions` is sealed; other endpoints stay cleartext. A model without a key is simply unencrypted, not broken. |
| `tutorials` | on | Guided tours, catalog buttons, guide cards, Meta tutorial tools | Each guide is additionally filtered by `FEATURE_GUIDE_AVAILABILITY` / `USE_CASE_AVAILABILITY`; `npm run validate:guides` checks that map. |
| `import_git` | on | “Git repository” source kind in Add source (clone into a workspace) | Needs `workspaces`; the kind is hidden when this flag is off. It also needs a local OpenCode agent with a session (`agent.local !== false` and `sessionId`); without one the kind stays but OK is disabled with an explanation. Public HTTPS URLs only. It does not gate the file manager's own Git client (`workspace/git/`, isomorphic-git), which needs a writable `browser`/`local`/`saia-fs` source and the CORS proxy. |
| `memories` | on | Memories settings tab, per-chat memory mode, memory groups, Meta memory tools, memory tour | Needs the memory-generation model (`VITE_MEMORY_GENERATION_MODEL`) for learn mode; no extra service. All memory UI and Meta proposals disappear when off. |

#### User settings and presentation

| Setting / restriction | When it appears | Requirements |
| --- | --- | --- |
| `experience.level` (user, `beginner` by default), `experience.manage.{arcanas,mcp_servers,agents}` and `experience.ui.*` | Profile → Experience, when `isAdvancedModeUseful()` | `beginner` hides workspaces, every integration section, tools, the chat file rail, rendering, the Encryption and Data tabs and temperature/top-p (the model selector and default model stay available); `intermediate` reveals workspaces, tools, files, rendering, Encryption and Data, and shows Arcanas/MCP read-only without Agents; `advanced` adds Agents, the edit switches, the interface visibility choices, the Agentic toggle and temperature/top-p. Automatic server synchronization is off at Beginner. The edit and interface switches exist only at Advanced; MCP server management has no separate switch and follows the level. The control is offered while at least one level-gated area can appear: `workspaces`, the `agents` module, (`mcp_servers` feature **and** brand `external.mcp`), or the `arcanas` module. A brand may lower the level (`restrictions.experience.maxLevel`), disable an edit switch, or lock the level; a GAIA student is capped at Intermediate. Each section still checks its own module gate. The full per-level module/feature matrix is in `docs/architecture/index.html#experience-levels`. |
| `sync.enabled` / `sync.auto` | Data → Server synchronization, sidebar toggle | `sync` module (otherwise the whole section is absent and Meta proposals are dropped). |
| `feedback_enabled` / `feedback_send_transcripts` | Profile → Feedback, answer ratings | `feedback` module **and** a receiver; transcripts additionally need brand consent where the brand declares a consent gate. |
| Brand `restrictions.modules` / `.features` | Runtime, per resolved brand | May only disable (`false`/`"false"`/`null`). A sub-brand's `true` un-narrows a parent brand's `false` in an `extends` chain; it still cannot enable anything the deployment disabled. |
| Brand `external.*` (`web_search`, `external_models`, `mcp`, `external_references`) | Runtime | `false` removes the corresponding option: web search row, external models (filter + warning), MCP section/row/tools, external references in rendered output. |
| Brand `locks.*` / `ui.*` / `models.fixed|allowed` / `experience` | Runtime | `locks.tools` hides the whole tools panel and its tours; `experience.maxLevel`/`manage`/`lock` only lower or disable the experience model; `locks.model`/`locks.chat_settings` hide those controls; `ui.model_selector`/`ui.external_warning` hide presentation only; `models.fixed`/`allowed` narrow the selector (the model is then locked by definition). |

A brand can only narrow the experience model. This example caps everyone at
Intermediate, forbids agent editing and leaves the level unlocked:

```json
"restrictions": {
  "experience": {
    "maxLevel": "intermediate",
    "manage": { "agents": false },
    "lock": false
  }
}
```

`manage` can only disable an area (`false`), and `lock: true` pins the level to
the ceiling. There is no value that raises either; `experience.test.js` covers
the ceiling, lock and manage cases.

#### Dependency rules worth keeping

These are the pairings that are easy to get wrong:

- **Arcanas do not require MCP or agents** for their sidebar section: the
  Advanced switch appears when Arcanas is the only advanced module. Arcana
  **Tools** are the browser agent's read tools, so that row needs `agent` (and
  the guide follows it); the legacy single-Arcana row does not.
- **Agents do not require MCP servers.** Their sidebar section is rendered
  independently of the MCP gate.
- **MCP servers need the tools panel** to be usable in a chat (`tools` or
  `agent`), but not to be configured in the sidebar.
- **The workspace `saia-rag` drive is independent of `arcanas`** (it follows
  `workspaces`); the Arcanas sidebar page and the collection chat are not.
- **Clone-into-workspace Git needs `import_git` + a local agent**; the file
  manager's Git client needs neither, only a writable source and the CORS proxy.
- **Speech in `browser` mode needs no service**; the object form does.
- **Every capability that leaves the institution** (web search, external
  models, MCP, external references) is additionally gated by the brand's
  `external` block and must keep its warning triangle.


## 9. Compatibility with today's configuration

- `secrets/front.json` becomes the Chat AI profile with identical effective
  values. No visual change.
- Existing `modules` semantics are preserved per key. Note that they are currently
  inconsistent: `tools`, `feedback` and `choices` default to off
  (`value?.x || false`), while `agent`, `agents` and `arcanas` default to on
  (`?? true`). The resolver keeps the per-key default and documents it in one
  table; new keys default on so an old profile keeps working.
- `utils/modules.js` and the scattered `import.meta.env.VITE_MODULE_*` reads move
  behind the new `deployment.js` accessors. `VITE_MODULE_*` may remain as the
  transport for the existing keys during the transition.
- `VITE_DEFAULT_SETTINGS`, `VITE_ANNOUNCEMENT`, `VITE_E2EE_KEY_URL` and the model
  keys keep their meaning.

## 10. Build and operations

- **`outDir` collision:** `vite build` currently writes `front/dist`, and
  `docker-compose.yml` bind-mounts `./front`. Two deployments overwrite each
  other. `build.outDir` becomes `dist/<deploymentId>` in the same change.
- **`base`:** hard-coded to `"/"` in `front/vite.config.js`. A deployment served
  under a sub-path (possible for OHB) takes `base` from its profile. It is
  compiled in, so it is a build input.
- **Docker:** one `front` service per deployment, each with its own secret,
  `CONFIG_LOCATION`, port and output directory. `back` is per deployment unless
  deployments share a gateway.
- **Version stamping:** `VersionDisplay` and exported conversations should show
  the deployment id and resolved brand as well as the version. With three
  artifacts, "Chat AI 2.4.1" no longer identifies the build.
- **Drift check:** add a script that resolves and validates all profiles and
  prints the effective diff against `front.base.json`. The repository has no CI
  (`.github/` contains only issue templates), so this is a local or pre-commit
  check; without it, the third profile is the one that breaks.
- **Service worker:** separate origins or paths per deployment. If deployments
  share a domain, `base` and the SW scope must line up so one deployment's cache
  cannot serve another's assets.

Build commands:

```bash
CONFIG_LOCATION=../secrets/front-gaia.json npm run build   # -> dist/gaia
CONFIG_LOCATION=../secrets/front-ohb.json  npm run build   # -> dist/ohb
```

## 11. Branding surfaces to migrate

Verified current locations, all of which must read from `useBrand()` or the
build-time accessors instead of static values:

| Surface | File |
| --- | --- |
| Tab title, favicon | `front/index.html`, `hooks/useTabTitle.jsx` (three hard-coded `"Chat AI"` strings) |
| Header / mobile logo | `components/Header/LogoContainer.jsx` |
| Sidebar rail, services popover | `components/Sidebar/SidebarRail.tsx`, `AiServicesMenu.tsx` |
| Empty conversation | `components/Conversation/EmptyConversation.jsx` |
| Export PDF | `components/Sidebar/Modals/ExportChatModal.jsx` |
| Footer, copyright, ISO line | `components/Footer/CollapsibleFooter.tsx` |
| Help / docs / model links | `Footer`, `modals/Help/HelpModelsModal.jsx`, `HelpArcanaModal.jsx`, `Header/ModelSelectorSimple.tsx`, `ModelSelectorExtended.tsx`, `SettingsPanel/ArcanaContainer.jsx` |
| Logout realm | `modals/UserSettings/UserInfoContainer.jsx` |
| Toolbox title and tool-tour copy | `i18n/en.js`, `i18n/de.js` (`tools_title`, "GWDG Tools" in guides) |

The copy is the largest hidden cost. `en.js` and `de.js` contain GWDG-specific
data-protection claims, the external-model disclaimer and the copyright line.
Those are **legal statements**, not theme strings; on a GAIA or OHB deployment
they may be false. Brand `copy` overrides are therefore part of the profile, and
a name substitution is not sufficient.

## 12. Testing

- **Config resolution:** extends merge (arrays replace, cycles rejected), unknown
  keys rejected, layout ids validated, rule referencing an unknown brand rejected,
  brand profile containing `features`/`layout` rejected, every profile's assets
  exist.
- **Brand resolution:** gateway field wins → first rule → default; unknown id
  falls back; missing or malformed claims are tolerated.
- **UI:** brand swap changes `data-brand`, title and favicon; no brand can remove
  `WarningExternalModel`; a disabled feature leaves no sidebar entry, route or
  agent tool.
- **Guides:** disabled features are not offered by tours; `npm run
  validate:guides` passes.
- **Build:** all profiles build cleanly; `dist/<deployment>` contains only that
  deployment's brand CSS and assets.

Tests live next to the code (`front/src/config/__tests__/`,
`front/src/config/**/__tests__/`) per repository convention. Extended browser
coverage belongs in `e2e/` if a brand or feature regression is worth a scenario.

## 13. Rollout

1. **Extraction only** — `config/deployment.js`, `useBrand()`, and the brand table
   with a single Chat AI entry; every current logo, link and title comes from
   there with byte-identical output. No config key yet.
2. **Two-tier config** — split files, `resolve-config.mjs` with `extends` and
   validation, `outDir`/`base`, the generated brand CSS and the HTML transform.
3. **Runtime brands** — `BrandProvider`, claim/gateway resolution, per-brand
   assets and document metadata.
4. **Layout ordering** — the three ordered lists.
5. **Named layout variants** — only when a deployment actually needs a different
   structure.

Steps 1 and 2 should land before the first non-Chat-AI deployment exists, so the
defaults-preserving extraction is the only change existing deployments see.

## 14. Open decisions

- Does the gateway return a brand id, or must the front map claims? In this
  repository `/user` is a hard-coded placeholder, so runtime branding needs a real
  source before GAIA can serve more than the default brand.
- Can one user belong to several institutions? If so, the precedence above is the
  contract, and an affiliation selector may be wanted.
- Which features are enabled per deployment? A matrix for Chat AI, GAIA and OHB is
  required before the product files can be written.
- Who supplies the legal/data-protection wording per deployment, and may the GWDG
  wording be reused verbatim on GAIA and OHB?
- Do GAIA/OHB need a different layout structure, or only a different section
  order?

## 15. Implemented in the first slice

Everything below was verified in the code and in a browser (Chat AI default,
`?brand=UGOE`, and a build/dev run with `deployment: "minimal"`).

**Config core**

| File | Contents |
| --- | --- |
| `front/src/config/branding/<folder>/brand.json` | One file per brand: name, logo, links, footer, theme, surfaces, aliases and the asset file names. Chat AI lives in `branding/chatai/`, UGOE in `branding/ugoe/`; a partial profile merges over Chat AI. |
| `front/src/config/deployment.js` | `deploymentId` (`VITE_DEPLOYMENT`, default `chat-ai`), `deployment`, `isFeatureEnabled(name)`, `moduleValue(name, fallback)`, `brandConfig`. Unknown ids fall back to `chat-ai`. |
| `front/src/config/brands.js` | `mergeBrand`, `matchBrandId` (id + aliases, case-insensitive), `ruleMatches`, `resolveBrandId`, `brandCss`, `applyBrandDocument`, `withBase`. |
| `front/src/config/BrandProvider.jsx` | Context + `useBrand()`; one `/user` request through `getUserDataCached`, so the page and the brand share it. |
| `front/src/components/Others/BrandLogo.jsx` | Renders `full`/`small`/`mark`; when a `*Dark` asset exists both images are rendered and CSS picks one (`dark:hidden` / `hidden dark:block`). |
| `front/src/utils/modules.js` | One place for the module flags, deployment value first, then the existing `VITE_MODULE_*` semantics. |

Deployment profiles live in `front/src/config/deployments/<id>/index.json` and are
inlined with `import.meta.glob("./deployments/*/index.json", { eager: true })`.
They hold features, modules, the default brand and the claim rules; the brand
content itself lives in `front/src/config/branding/<folder>/`. Both contain no
secrets, so inlining all of them is harmless and keeps `useBrand()` synchronous.

- `deployments/chat-ai/index.json` — every feature on, the default brand
  (`chat-ai`), pinned A030 rules (`ou`/`oidc_claim_ou`/`org`/`organization`, and
  the tenant's mail-domain suffix), and the claim rules (`contains "UGOE"` over
  `brand`, `groups`, `entitlements`, `oidc_claim_groups`,
  `oidc_claim_entitlements`, `oidc_claim_ou`; and an `@uni-goettingen.de`
  mail-domain rule).
- `deployments/minimal/index.json` — `tools`, `feedback`, `choices`, `agent`,
  `agents`, `arcanas` and `speech` off; `workspaces`, `mcp_servers`, `e2ee`,
  `tutorials` and `import_git` off. `meta_chat` stays on: the Meta chat runs on
  stored conversation summaries and its own function tools, so it needs none of
  the modules this profile disables. With `tutorials` off the Meta chat is also
  sent a reduced tool set (`metaTools.js#getMetaToolDefinitions`), because there
  is no tour runtime for it to start.

**Ops side**

- `front/vite.config.js` maps `deployment` → `VITE_DEPLOYMENT` and logs it.
- `secrets/front.json.sample` carries `"deployment": "chat-ai"`;
  `secrets/front-minimal.json.sample` is a runnable minimal installation that
  talks to `back` on `:8081`. The gitignored `secrets/front-minimal.json` can
  instead point at a SAIA engine directly (`/public/v1` + `apiKey` +
  `fakeAuthHeaders`, exactly like `front-local-conf.json`); README has the
  snippet.
- `secrets/.gitignore` re-includes `*.sample`, which `*` would otherwise hide.

**Gates wired**

- Routes: `/meta` (feature `meta_chat`), `/workspace/:workspaceId`, and the
  agents route through `VITE_MODULE_AGENTS`, as before. The `minimal` profile
  keeps `meta_chat` on, so only the workspace and agent routes redirect there.
- Sidebar: Meta chat row, tutorial status, Workspace / Agents / MCP sections.
- Prompt: workspace attach button, attach-from-workspace, tools button, speech.
- Chat: `ChatAgentSidebar`, `TourManager`.
- Settings: the Encryption tab.
- `CreateWorkspaceModal`: the "clone repository" mode is hidden when `import_git`
  is off.
- `metaTools.js` reports the effective module state from `utils/modules.js`, and
  `getMetaToolDefinitions()` drops `list_tutorials` / `start_tutorial` /
  `start_use_case` while the `tutorials` feature is off.
- `TutorialCatalog`, `UseCaseCatalog` and `TourManager` render only with the
  `tutorials` feature on, and each catalog drops the guides whose module or
  feature is off (`FEATURE_GUIDE_AVAILABILITY` / `USE_CASE_AVAILABILITY`), so the
  `minimal` profile lists no workspace, agent, tools, Arcana, speech, feedback or
  sync tour even though the Meta chat stays on. The `institution` guide is gated on
  `hasBrandRestrictions()`, because its target renders only for a brand that
  narrows something.

**The UGOE brand**

- Assets: `front/src/config/branding/ugoe/{brand.json,logo.svg,logo-dark.svg,mark.svg,mark-dark.svg,favicon.ico}`
  (print lockup for light, white lockup for dark, a transparent GA mark for the
  sidebar in each mode, and the app icon).
- Palette taken from the university site (`https://uni-goettingen.de/`,
  `/css/default.css`): Universitätsblau `#13306a` for the header/primary buttons,
  link blue `#0078a3`, panel grey `#dee2e8` and navigation blue `#8ab8cf`. The
  app maps those to `primary`, `secondary`/`accent`/`info`, `base300` (a
  blue-tinted `#cfdee8` border) and a `#d6e7f1` chat bubble; the canvas is a
  light `#e4eef5` rather than the site's warm `#f2f0e8` highlight, which would
  tint every screen beige. The sidebar uses
  `surfaces.sidebar` with a light tint of the site's `#8ab8cf` navigation blue
  (`#d7e7f1`, hover `#c5dbea`, border `#b2cddf`, text `#10233a`) so it reads like
  the university's left navigation without the full-strength blue; `#8ab8cf`
  itself is the dark theme's accent. The site has no dark theme, so the
  dark block is a blue-tinted neutral scheme with `#8ab8cf` as the accessible
  light blue on a dark base; the dark sidebar is `#1b2b38`.
- `services: false` replaces the Image/Voice/RAG popover with a plain logo.
- `logo.headerVariant: "mark"` because the university lockup is 5.6:1 and its
  wordmark is illegible at a 40 px-wide sidebar slot.
- Footer: `isoCertified: false` (the ISO 27001 certificate is GWDG's) and its
  privacy entry reads "Data Privacy for UGOE" / "Datenschutz für UGOE" and links
  to `https://uni-goettingen.de/de/439479.html`. The other entries keep the GWDG
  targets until UGOE supplies its own imprint and terms.
- `institute` names Georg-August-Universität Göttingen and GWDG as its operator,
  links the Chat AI documentation and the UGOE privacy page, and gives
  `mailto:support@gwdg.de` as the contact. `restrictions.external` switches off
  **web search and external models only**; MCP servers and external references in
  rendered content stay available. The Profile tab's Institution tab shows
  exactly that wording.

**Brand restrictions (second slice)**

- `front/src/config/brandPolicy.js` is the only module a brand's *behaviour*
  reaches through: `brandRestrictions`, `brandDisablesModule`,
  `brandDisablesFeature`, `BRAND_EXTERNAL_KEYS`, `isBrandExternalAllowed`,
  `brandModelPolicy`, `brandFixedModel`, `applyBrandModelPolicy`,
  `BRAND_LOCK_KEYS`, `isBrandLocked`, `BRAND_UI_KEYS`, `isBrandUiVisible`,
  `brandRestrictionSummary`, `hasBrandRestrictions`, `brandInstituteLinks` and
  `brandRestrictionLines`. `deployment.js` and `utils/modules.js` consult it, so
  `isFeatureEnabled()` / `moduleValue()` are the effective, narrowed values.
- The profile-loading and brand-selection code moved apart to keep the module
  graph acyclic: `deploymentProfiles.js` (no imports) ← `deployment.js` and
  `brandConfig.js`; `deployment.js → brandPolicy.js → brands.js →
  brandConfig.js → deploymentProfiles.js`.
- Enforcement points (all read `brandPolicy`, so an older stored toggle cannot
  bypass a brand): `useUpdateModelsData` filters the model list
  (fixed/allowed/external) and is reactive through `useBrand`;
  `getDefaultSettings` fixes the default model and switches off web search/MCP;
  `sendMessage` drops blocked tool types from the request; `agent/tools.ts`
  exposes no web-search tool; `agent/mcp.ts#resolveMcpServers` returns none;
  `ToolsContainer` hides the rows; `SidebarContent` hides the MCP section;
  `ChatPreferences` hides the external-reference switch and the reducer's
  `selectHtmlLoadExternal` forces `false`; `AgentPage`/`AgentWorkspaceButton`
  disable the MCP relay and injection; `AddSourceModal` hides the MCP source
  kind. With `restrictions.locks`, `ToolsButton`, `SettingsButton` and the model
  selector (`ModelButton` / `ModelSelectorWrapper`) render nothing, and
  `utils/metaActions.js#isConversationSettingLocked` drops the matching Meta-chat
  proposals. With `restrictions.ui`, `ModelSelectorWrapper` and
  `WarningExternalModel` render nothing. `metaTools.js#buildSettingsLines`
  reports the brand, its restrictions,
  the fixed model and the blocked external capabilities in `get_user_settings`.
- `front/src/config/branding/restricted/brand.json` is the generic, copyable
  example (`?brand=restricted`, aliases `example-restricted`/`locked-down`): it
  fixes `qwen3-30b-a3b-instruct-2507`, switches off the `agent`, `agents`,
  `arcanas`, `speech` and `sync` modules and the `workspaces`, `mcp_servers` and
  `import_git` features, and blocks all four external capabilities. It carries no
  images, so it also demonstrates that a brand folder can be `brand.json` alone.
- `front/src/config/branding/gaia/brand.json` demonstrates the newer
  restrictions on a real institution: it pins
  `deepseek-v4.1-flash-1017` (`models.fixed`), locks GWDG Tools and the chat
  settings (`locks`), and hides the model control and the data-safety indicator
  (`ui`). `gaia-tutor` inherits all of them through `extends` and can opt out of
  one key (`false` for a lock, `true` for a hidden control) without repeating the
  rest.
- `modals/UserSettings/ProfileSettings.jsx` splits the Profile tab into **User**
  (`UserInfoContainer`) and **Institution** (`InstituteSection`), like the Data
  tab's own strip: the buttons carry `data-guide="profile-subtab-<section>"` and
  the selection is deep-linkable as `initialTab: "profile/institution"` /
  `/settings/profile/institution`. The Institution pane is brand data, so it is
  not inside `UserInfoContainer` and keeps rendering while `/user` is loading or
  unreachable. `InstituteSection` renders the institute and one row per narrowing
  ("Fixed to …", disabled modules/features, blocked external communication) plus
  the contact and links, and renders nothing for a brand without either block —
  which also removes the Institution tab. The `institution` feature guide walks
  to that section and is available only while `hasBrandInstitute()` is true,
  because the screen is absent otherwise.

**Tests**

`front/src/config/__tests__/{brands,brandPolicy,deployment}.test.js`,
`BrandProvider.test.jsx`,
`front/src/hooks/__tests__/useUpdateModelsData.test.jsx`,
`front/src/modals/UserSettings/__tests__/{ProfileSettings,InstituteSection}.test.jsx`
and
`front/src/components/Footer/__tests__/CollapsibleFooter.test.tsx` (resolution
precedence, rule matching, CSS emission for the whole palette and the sidebar
surface, dark asset pair, document application, minimal profile contents, brand
footer links and the ISO opt-out, model/feature narrowing, the restricted example
brand, the Profile sub-tabs and the Institution screen).

**Known gaps, deliberately left for the next slice**

- `brand.copy` is defined but not consumed; the data-protection wording, external
  model notice and copyright line still come from `i18n/en.js` / `de.js`. The
  footer itself now follows `brand.footer.links` (labels, URLs, visibility and the
  ISO claim), but the help links, export PDF and legal modals still point at GWDG.
  That is defensible because GWDG operates the service, but it is not a finished
  brand.
- No `resolve-config.mjs`: no `extends`, no unknown-key validation. The
  narrow-only invariant is upheld by the accessors (a `restrictions` value is
  honoured only for `false`/`"false"`/`null`, and `deployment.js` only consults
  the brand to disable), not by a build-time schema check; `layout` and routes
  remain deployment-only by construction.
- `outDir`/`base` per deployment, the layout lists and the per-deployment Docker
  service are not implemented; `npm run build` still writes `front/dist`.
  A brand can now fix/limit the model list (`restrictions.models`), but the
  deployment profile itself still has no model allow/deny.
- In this repository `/user` is a hard-coded placeholder with no group claims, so
  the IDM rule cannot be exercised locally. Use `?brand=UGOE`; a real deployment
  needs `oidc_claim_groups` (or a gateway `brand` field) in the profile response.
