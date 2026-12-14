import { brandRestrictions } from "./brandPolicy.js";
import { currentBrand } from "./brands.js";
import { courseRoleFromUser } from "./courseRoles.js";

/**
 * The three experience presets. A level is a view preference: it decides how
 * much of the product is visible and which edit switches are offered. It is
 * never an authorization check; the brand/deployment/role ceilings and the
 * service ACLs still decide what may happen.
 */
export const EXPERIENCE_LEVELS = ["beginner", "intermediate", "advanced"];

export const EXPERIENCE_LEVEL_RANK = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

export const DEFAULT_EXPERIENCE_LEVEL = "beginner";

export const EXPERIENCE_AREAS = ["arcanas", "mcp_servers", "agents"];

export const normalizeExperienceLevel = (value, fallback = DEFAULT_EXPERIENCE_LEVEL) =>
  EXPERIENCE_LEVELS.includes(value) ? value : fallback;

export const experienceRank = (level) =>
  EXPERIENCE_LEVEL_RANK[normalizeExperienceLevel(level)] ?? 0;

export const minExperienceLevel = (a, b) =>
  experienceRank(a) <= experienceRank(b) ? normalizeExperienceLevel(a) : normalizeExperienceLevel(b);

/** The role is a ceiling: a student cannot reach Advanced; a trainer may. */
export const experienceRoleCap = (userData, brand) => {
  const role = courseRoleFromUser(userData, brand?.id ?? currentBrand()?.id);
  if (role === "student") return "intermediate";
  return "advanced";
};

/**
 * The brand's experience policy. A brand may only narrow the deployment:
 * `maxLevel` is a ceiling, `manage` can only disable an edit switch, and
 * `lock` pins the level.
 */
export function brandExperiencePolicy(brand = currentBrand()) {
  const raw = brandRestrictions(brand).experience;
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const manageSource =
    source.manage &&
    typeof source.manage === "object" &&
    !Array.isArray(source.manage)
      ? source.manage
      : {};
  const manage = {};
  for (const area of EXPERIENCE_AREAS) {
    manage[area] = manageSource[area] !== false;
  }
  return {
    maxLevel: normalizeExperienceLevel(source.maxLevel, "advanced"),
    manage,
    lock: source.lock === true,
  };
}

const readManage = (stored) => {
  const raw = stored?.experience?.manage;
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? raw : null;
  const manage = {};
  for (const area of EXPERIENCE_AREAS) {
    manage[area] = source ? source[area] === true : false;
  }
  return manage;
};

const readRequestedLevel = (stored) => {
  if (EXPERIENCE_LEVELS.includes(stored?.experience?.level)) {
    return stored.experience.level;
  }
  // One release of compatibility: a profile written before the levels existed
  // keeps the old Advanced switch's meaning.
  return stored?.advanced_mode === true ? "advanced" : DEFAULT_EXPERIENCE_LEVEL;
};

/**
 * Resolve the user's request against the ceilings.
 *
 * - Role and brand cap the level; the user can always choose lower.
 * - A brand may pin the level (`lock`) and may forbid an edit area.
 * - A student never gets edit switches, even if a stale preference says so.
 * - An Advanced level seeds all edit switches on, but they remain independent.
 */
export function resolveExperience({ stored, brand = currentBrand(), userData } = {}) {
  const policy = brandExperiencePolicy(brand);
  const roleCap = experienceRoleCap(userData, brand);
  const requestedLevel = normalizeExperienceLevel(readRequestedLevel(stored));
  const role = courseRoleFromUser(userData, brand?.id ?? currentBrand()?.id);
  const ceiling = minExperienceLevel(policy.maxLevel, roleCap);
  const level = policy.lock
    ? ceiling
    : minExperienceLevel(requestedLevel, ceiling);

  const requestedManage = readManage(stored);
  const manage = {};
  for (const area of EXPERIENCE_AREAS) {
    manage[area] = Boolean(
      level !== "beginner" &&
        requestedManage[area] &&
        policy.manage[area] &&
        role !== "student",
    );
  }

  return {
    requestedLevel,
    level,
    ceiling,
    role,
    policy,
    manage,
    canManage: (area) => Boolean(manage[area]),
    seesAdvancedAreas: level !== "beginner",
  };
}

/** Visibility of one area before module/feature gates are applied. */
export const experienceShowsArea = (resolved, area) =>
  Boolean(resolved?.seesAdvancedAreas && EXPERIENCE_AREAS.includes(area));

/** A compact label key used by the sidebar and settings. */
export const experienceLevelLabelKey = (level) =>
  `user_settings.experience.levels.${normalizeExperienceLevel(level)}.label`;
