// The id of the built-in Chat AI brand. It lives in its own module so
// `config/deployment.js` can fall back to it without importing the brand loader,
// whose asset globs and module imports plain Node cannot load (the feature-guide
// validator loads the deployment config through utils/modules).
export const DEFAULT_BRAND_ID = "chat-ai";

// The `?brand=` testing override is kept in localStorage, not sessionStorage.
// sessionStorage is per tab, so every link opened in a new tab (the app's own
// links use `rel="noreferrer"`, and links from mail or a chat have no opener at
// all) started with an empty override and fell back to the default brand —
// `?brand=a030` showed the preview in one tab and Workspaces again in the next.
// localStorage is shared by every tab of the origin, so the preview holds until
// another `?brand=` replaces it. It is still only a testing override: the
// precedence rules in `currentBrand()` treat it below a pin, a deployment may
// replace it with `?brand=<default>`, and `BrandProvider` clears it whenever the
// profile proves a pinned identity.
export const BRAND_OVERRIDE_KEY = "chatai.brand.override";

// Per-tab cache of the last resolved brand so a reload paints the right brand
// before `/user` answers (see BrandProvider). Not shared between tabs, and
// cleared at logout so a different account never sees it.
export const BRAND_RESOLVED_KEY = "chatai.brand.resolved";

/** Drop the per-tab first-paint cache. */
export function clearBrandResolved() {
  try {
    sessionStorage.removeItem(BRAND_RESOLVED_KEY);
  } catch {
    // Private mode or blocked storage: nothing was stored either.
  }
}

/** The stored testing override id, or null. */
export function readBrandOverride() {
  try {
    return localStorage.getItem(BRAND_OVERRIDE_KEY);
  } catch {
    return null;
  }
}

/** Remember the brand a `?brand=<id>` link asked for, for every tab. */
export function storeBrandOverride(id) {
  try {
    localStorage.setItem(BRAND_OVERRIDE_KEY, id);
  } catch {
    // Private mode or blocked storage: the override simply lasts one render.
  }
}

/** Remove the testing override, e.g. before a logout redirect. */
export function clearBrandOverride() {
  try {
    localStorage.removeItem(BRAND_OVERRIDE_KEY);
  } catch {
    // Private mode or blocked storage: nothing was stored either.
  }
}
