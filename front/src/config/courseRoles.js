// The two GAIA course roles. `gaia` is the student brand, `gaia-tutor` the
// teaching brand. The course page derives its role from the active brand; while
// `COURSE_ROLE_SWITCH_ENABLED` is true it also offers a switch for testing both
// views. Turn the switch off after the test phase: the role then follows the
// account's brand again (a `gaia` user is a student, a `gaia-tutor` user a
// trainer) and no student can open the trainer view.
export const COURSE_ROLE_SWITCH_ENABLED =
  import.meta.env?.VITE_COURSE_ROLE_SWITCH !== "false";

const BRAND_ROLES = {
  gaia: "student",
  "gaia-tutor": "trainer",
};

/** `"student"`, `"trainer"`, or null for a brand that has no course role. */
export const courseRoleForBrand = (brandId) => BRAND_ROLES[brandId] ?? null;

/**
 * A deployment may send an explicit `course_role` in the profile; it outranks
 * the brand mapping. This is the hook for a gateway that authenticates the
 * teaching role server-side instead of relying on the brand preview.
 */
export const courseRoleFromUser = (userData, brandId) => {
  const raw = String(
    userData?.course_role ?? userData?.courseRole ?? "",
  ).toLowerCase();
  if (["trainer", "teacher", "tutor"].includes(raw)) return "trainer";
  if (["student", "learner"].includes(raw)) return "student";
  return courseRoleForBrand(brandId);
};

export const COURSE_ROLE_BRANDS = Object.keys(BRAND_ROLES);

/** The brand a course role switches to when the visual branding follows it. */
export const brandForCourseRole = (role) =>
  role === "trainer" ? "gaia-tutor" : "gaia";

/**
 * GAIA decides advanced mode by role instead of by user setting: a trainer
 * always gets the Agents, Arcanas and MCP sections, a student never does. A
 * brand without a course role returns null and keeps the user's setting.
 */
export const advancedModeForBrand = (brandId) =>
  brandId === "gaia-tutor" ? true : brandId === "gaia" ? false : null;
