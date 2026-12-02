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

export function BrandProvider({ children }) {
  const [override, setOverride] = useState(() => {
    const fromQuery = brandFromSearch(window.location.search);
    if (fromQuery) storeOverride(fromQuery);
    return fromQuery ?? readStoredOverride();
  });
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    let active = true;
    getUserDataCached()
      .then((data) => {
        if (active) setUserData(data);
      })
      .catch(() => {
        // No profile route (a direct engine) or a failed request: keep default.
      });
    return () => {
      active = false;
    };
  }, []);

  const { brandId, pinned } = useMemo(
    () => resolveBrand({ userData, override }),
    [userData, override],
  );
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
