import {
  brandRestrictions,
  isBrandExternalAllowed,
  isBrandUiVisible,
} from "./brandPolicy.js";
import { currentBrand } from "./brands.js";
import { courseRoleFromUser } from "./courseRoles.js";
import { isFeatureEnabled } from "./deployment.js";
import {
  isAgentsEnabled,
  isArcanasEnabled,
  isToolPanelAvailable,
} from "../utils/modules.js";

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

/** The integration areas whose editing is gated by the per-area switches. */
export const EXPERIENCE_AREAS = ["arcanas", "mcp_servers", "agents"];

/**
 * The areas with a per-area read-only switch. MCP server management is an
 * Advanced capability of its own (adding a server is how the user connects one),
 * so it has no separate switch; `manage.mcp_servers` still follows the level and
 * the brand policy, and the stored value is ignored.
 */
export const EXPERIENCE_SWITCH_AREAS = ["arcanas", "agents"];

/**
 * Optional interface surfaces an Advanced user may hide. A piece is only ever
 * removed, never added: the level, the deployment, the brand and the modules
 * keep their own gates, and a stored `true` cannot bring back a piece they hid.
 */
export const EXPERIENCE_UI_PIECES = [
  "workspaces",
  "arcanas",
  "mcp_servers",
  "agents",
  "tools",
  "model_selector",
  "files",
  "pinned",
];

/**
 * Whether a piece in the Advanced interface list can appear at all. A piece the
 * deployment or the brand does not offer is not a choice, so it is not listed in
 * the Experience tab and not returned by the settings search either.
 */
export const isExperienceUiPieceAvailable = (piece) => {
  switch (piece) {
    case "workspaces":
    case "files":
      return isFeatureEnabled("workspaces");
    case "arcanas":
      return isArcanasEnabled();
    case "mcp_servers":
      return isFeatureEnabled("mcp_servers") && isBrandExternalAllowed("mcp");
    case "agents":
      return isAgentsEnabled();
    case "tools":
      return isToolPanelAvailable();
    case "model_selector":
      return isBrandUiVisible("model_selector");
    case "pinned":
      return true;
    default:
      return false;
  }
};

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

const readUi = (stored) => {
  const raw = stored?.experience?.ui;
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? raw : null;
  const ui = {};
  for (const piece of EXPERIENCE_UI_PIECES) {
    ui[piece] = source ? source[piece] !== false : true;
  }
  return ui;
};

const readRequestedLevel = (stored) => {
  if (EXPERIENCE_LEVELS.includes(stored?.experience?.level)) {
    return stored.experience.level;
  }
  return DEFAULT_EXPERIENCE_LEVEL;
};

/** The level stored in a profile, with the legacy boolean as a fallback. */
export function storedExperienceLevel(stored) {
  return normalizeExperienceLevel(readRequestedLevel(stored));
}

/**
 * The level-driven defaults. Everything that changes with the level starts
 * here, so a new default is one row rather than a check in every component.
 */
export function experienceDefaults(level) {
  const normalized = normalizeExperienceLevel(level);
  return {
    agenticMode: normalized !== "beginner",
    followUpSuggestions: normalized === "beginner",
    messageTimestamps: normalized === "beginner",
    memoryGroup: normalized === "beginner" ? "default" : null,
    autoSync: normalized !== "beginner",
    samplingControls: normalized === "advanced",
    titleOnce: normalized === "advanced",
  };
}

/**
 * The effective Agentic mode. The level turns it on from Intermediate; only an
 * Advanced user can switch it off, which the stored conversation setting does.
 */
export function resolveAgenticMode(level, stored) {
  const defaults = experienceDefaults(level);
  if (!defaults.agenticMode) return false;
  if (normalizeExperienceLevel(level) === "intermediate") return true;
  return stored !== false;
}

/**
 * Resolve the user's request against the ceilings.
 *
 * - Role and brand cap the level; the user can always choose lower.
 * - A brand may pin the level (`lock`) and may forbid an edit area.
 * - Editing advanced areas and hiding interface pieces is an Advanced-only
 *   capability; a lower level keeps them read-only/visible.
 * - A student never gets edit switches, even if a stale preference says so.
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
      level === "advanced" &&
        // MCP servers have no read-only switch: Advanced is the capability, and
        // a brand can still forbid it through `manage.mcp_servers: false`.
        (area === "mcp_servers" || requestedManage[area]) &&
        policy.manage[area] &&
        role !== "student",
    );
  }

  // A user's interface choices apply at Advanced only; the presets of the lower
  // levels already decide what they see, and none of them is a hard gate.
  const requestedUi = readUi(stored);
  const ui = {};
  for (const piece of EXPERIENCE_UI_PIECES) {
    ui[piece] = level === "advanced" ? requestedUi[piece] : true;
  }

  return {
    requestedLevel,
    level,
    ceiling,
    role,
    policy,
    manage,
    ui,
    canManage: (area) => Boolean(manage[area]),
    seesAdvancedAreas: level !== "beginner",
    // Beginner is also the "no workspaces, no configuration" tier: the
    // integration sections, the workspace list, rendering, E2EE, the chat file
    // rail and the model choice all appear from Intermediate.
    seesWorkspaces: level !== "beginner",
    seesFiles: level !== "beginner",
    showsConfiguration: level !== "beginner",
    // Agents are the editing-focused area; they stay off the sidebar until
    // Advanced, where their edit switches also live.
    seesAgents: level === "advanced",
  };
}

/** Visibility of one area before module/feature/user gates are applied. */
export const experienceShowsArea = (resolved, area) =>
  Boolean(
    EXPERIENCE_AREAS.includes(area) &&
      (area === "agents"
        ? resolved?.seesAgents
        : resolved?.seesAdvancedAreas),
  );

/** A compact label key used by the sidebar and settings. */
export const experienceLevelLabelKey = (level) =>
  `user_settings.experience.levels.${normalizeExperienceLevel(level)}.label`;
