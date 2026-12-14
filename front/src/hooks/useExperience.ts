import { useMemo } from "react";
import { useSelector } from "react-redux";

import { useBrand } from "../config/BrandProvider";
import { resolveExperience } from "../config/experience";

/**
 * The effective experience level and edit capabilities for the current user.
 *
 * Pass `userData` where it is available (the sidebar / settings): a gateway may
 * send an explicit `course_role`, which outranks the brand mapping. Components
 * without user data still get the brand/role ceiling from the active brand.
 *
 * The resolver reads the whole `user_settings` object (the level and the
 * deprecated `advanced_mode` alias), so pass it through unchanged rather than
 * the `experience` slice alone.
 */
export function useExperience(userData = null) {
  const stored = useSelector((state) => state.user_settings);
  const { brand } = useBrand();

  return useMemo(
    () =>
      resolveExperience({
        stored: stored ?? {},
        brand,
        userData,
      }),
    [stored, brand, userData],
  );
}
