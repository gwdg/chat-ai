import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { getUserDataCached } from "../apis/getUserData";
import { BRAND_OVERRIDE_KEY } from "./brandIds";
import {
  applyBrandDocument,
  brandFromSearch,
  defaultBrandId,
  defaultBrandProfile,
  getBrandProfile,
  matchBrandId,
  resolveBrand,
  setCurrentBrand,
} from "./brands";
import { applyBrandManifest } from "./pwaManifest";

// Re-exported for callers that only need the storage key.
export { BRAND_OVERRIDE_KEY };

const BrandContext = createContext(null);

const readStoredOverride = () => {
  try {
    return sessionStorage.getItem(BRAND_OVERRIDE_KEY);
  } catch {
    return null;
  }
};

const storeOverride = (id) => {
  try {
    sessionStorage.setItem(BRAND_OVERRIDE_KEY, id);
  } catch {
    // Private mode or blocked storage: the override simply lasts one render.
  }
};

// The profile request is asynchronous, and until it answers the deployment
// default brand (Chat AI) is the only brand the app knows. That default has
// Workspaces on, so an A030 user opening a deep link would paint the workspace
// UI before the profile proved the pin. Two things prevent that frame:
//
// - nothing brand-dependent renders until the profile has settled (a reload of
//   a first visit shows the same spinner as PersistGate);
// - the last resolved brand is kept for the tab, so a reload or a link opened
//   from an existing tab paints the pinned brand at once. sessionStorage is
//   copied into a tab opened from a link, which is exactly the case here.
const BRAND_RESOLVED_KEY = "chatai.brand.resolved";

// A profile request that never answers must not blank the app forever; after
// this long the deployment default (or the cached brand) is used.
const PROFILE_TIMEOUT_MS = 4000;

const readResolvedBrand = () => {
  try {
    const raw = sessionStorage.getItem(BRAND_RESOLVED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const brandId = matchBrandId(parsed?.brandId);
    return brandId ? { brandId, pinned: parsed?.pinned === true } : null;
  } catch {
    return null;
  }
};

const storeResolvedBrand = ({ brandId, pinned }) => {
  try {
    sessionStorage.setItem(
      BRAND_RESOLVED_KEY,
      JSON.stringify({ brandId, pinned }),
    );
  } catch {
    // Private mode or blocked storage: the brand is resolved again next visit.
  }
};

export function BrandProvider({ children }) {
  const [override, setOverride] = useState(() => {
    const fromQuery = brandFromSearch(window.location.search);
    if (fromQuery) storeOverride(fromQuery);
    return fromQuery ?? readStoredOverride();
  });
  // undefined = the profile request has not settled yet; null = there is no
  // profile route or the request failed. The two must not be confused: the
  // first still has a brand to settle, the second is the final answer.
  const [userData, setUserData] = useState(undefined);
  const [cachedBrand] = useState(readResolvedBrand);

  useEffect(() => {
    let active = true;
    // A stalled request must not hold the app behind the spinner forever. If
    // it answers after the timeout the pin still applies, so the timeout only
    // moves the render past the wait; it never discards the profile.
    const timer = setTimeout(() => {
      if (active) setUserData((current) => (current === undefined ? null : current));
    }, PROFILE_TIMEOUT_MS);
    getUserDataCached()
      .then((data) => {
        if (active) setUserData(data ?? null);
      })
      .catch(() => {
        // No profile route (a direct engine) or a failed request: settle with
        // no profile so the cached brand or the deployment default is used.
        if (active) setUserData((current) => current ?? null);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const { brandId, pinned } = useMemo(() => {
    // A cached pin outranks everything while the profile is unknown or failed:
    // the identity behind it must never see the feature the pin removes, not
    // even on the frame before its own profile request answers.
    const profileUnknown = userData === undefined || userData === null;
    if (profileUnknown && cachedBrand?.pinned) return cachedBrand;
    if (profileUnknown) {
      // Without an explicit testing override the brand this tab last resolved
      // is the better answer than the deployment default; it is what keeps a
      // reload or a link opened in a new tab from flipping the brand.
      if (!override && cachedBrand) return cachedBrand;
      return resolveBrand({ userData: null, override });
    }
    return resolveBrand({ userData, override });
  }, [userData, cachedBrand, override]);

  const pending = userData === undefined && !cachedBrand;
  const brand = useMemo(
    () => getBrandProfile(brandId) ?? defaultBrandProfile(),
    [brandId],
  );

  // The brand must be in module state before the subtree renders, because plain
  // accessors (isFeatureEnabled, moduleValue, applyBrandModelPolicy, …) cannot use
  // a hook. App subscribes with `useBrand()`, so assigning here covers the same
  // render pass; doing it in an effect would leave one render on the old brand.
  setCurrentBrand(brand, { pinned });

  useEffect(() => {
    // Keep the settled brand for this tab. A pin therefore survives a reload
    // and is inherited by a tab opened from a link (sessionStorage is copied)
    // even before its own profile request answers.
    if (userData === undefined) return;
    storeResolvedBrand({ brandId, pinned });
  }, [userData, brandId, pinned]);

  useEffect(() => {
    // A pinned identity may not carry an override into the next page or the
    // next account. The URL keeps its parameter (harmless, it is ignored), but
    // the stored copy is dropped as soon as the profile proves the pin.
    if (!pinned) return;
    try {
      sessionStorage.removeItem(BRAND_OVERRIDE_KEY);
    } catch {
      // Private mode or blocked storage: nothing was stored either.
    }
    setOverride(null);
  }, [pinned]);

  useEffect(() => {
    // App applies the active brand theme before this effect (child effects run
    // first), so reading the attribute keeps a brand change from resetting a
    // custom theme. Without App (tests, an embed) the default pair is used.
    applyBrandDocument(brand, document.documentElement.dataset.brandTheme ?? null);
    applyBrandManifest(brand);
  }, [brand]);

  const value = useMemo(
    () => ({
      brand,
      brandId,
      pinned,
      canChangeBrand: !pinned,
      setOverride: (id) => {
        if (pinned) return;
        if (!id) {
          try {
            sessionStorage.removeItem(BRAND_OVERRIDE_KEY);
          } catch {
            // ignore
          }
          setOverride(null);
          return;
        }
        storeOverride(id);
        setOverride(id);
      },
    }),
    [brand, brandId, pinned],
  );

  if (pending) {
    // Nothing brand-dependent may render before the brand is known: the
    // deployment default has Workspaces on, so an A030 user's first frame would
    // otherwise show the feature the pin is meant to remove.
    return (
      <div className="grid min-h-dvh place-items-center bg-base-200">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

const fallback = () => ({
  brand: defaultBrandProfile(),
  brandId: defaultBrandId(),
  pinned: false,
  canChangeBrand: true,
  setOverride: () => {},
});

/** Safe outside the provider: returns the deployment's default brand. */
export function useBrand() {
  return useContext(BrandContext) ?? fallback();
}
