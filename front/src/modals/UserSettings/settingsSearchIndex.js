import {
  EXPERIENCE_SWITCH_AREAS,
  EXPERIENCE_UI_PIECES,
  experienceRank,
  isExperienceUiPieceAvailable,
} from "../../config/experience";
import {
  isBrandExternalAllowed,
  isBrandLocked,
} from "../../config/brandPolicy";
import { currentBrand } from "../../config/brands";
import { brandConsentGate } from "../../config/consent";
import { isFeatureEnabled } from "../../config/deployment";
import { isDataClassificationEnabled } from "../../config/dataClassification";
import {
  isAdvancedModeUseful,
  isAgentsEnabled,
  isArcanasEnabled,
  isChoicesEnabled,
  isSyncEnabled,
} from "../../utils/modules";
import { isChatFeedbackEnabled } from "../../apis/feedback";

/**
 * One searchable row of the settings dialog.
 *
 * `minLevel` is the level at which the control is *offered*; the search still
 * lists a hidden option so it can be found and opened. `locked` marks the two
 * Experience switch groups, whose reducers refuse a change below Advanced: for
 * those the search points at the level cards instead of an inert control.
 */
const entry = (value) => value;

const areaAvailable = (area) => {
  if (area === "arcanas") return isArcanasEnabled();
  if (area === "agents") return isAgentsEnabled();
  return isFeatureEnabled("mcp_servers") && isBrandExternalAllowed("mcp");
};

export function buildSettingsSearchEntries() {
  const entries = [
    entry({
      id: "default-model",
      tab: "chat",
      anchor: "default-model",
      labelKey: "user_settings.default_model.title",
      descriptionKey: "user_settings.default_model.description",
    }),
    entry({
      id: "submission",
      tab: "chat",
      anchor: "submission",
      labelKey: "user_settings.chat_preferences.submission.label",
    }),
    entry({
      id: "conversation-summaries",
      tab: "chat",
      anchor: "conversation-summaries",
      labelKey: "user_settings.chat_preferences.summaries.label",
      descriptionKey: "user_settings.chat_preferences.summaries.description",
    }),
    entry({
      id: "message-timestamps",
      tab: "chat",
      anchor: "message-timestamps",
      labelKey: "user_settings.chat_preferences.messages.timestamps.label",
      descriptionKey:
        "user_settings.chat_preferences.messages.timestamps.description",
    }),
    entry({
      id: "reasoning-streaming",
      tab: "chat",
      anchor: "reasoning-streaming",
      minLevel: "intermediate",
      labelKey: "user_settings.chat_preferences.reasoning_streaming.label",
      descriptionKey:
        "user_settings.chat_preferences.reasoning_streaming.description",
    }),
    entry({
      id: "render-typst",
      tab: "chat",
      anchor: "render-typst",
      minLevel: "intermediate",
      labelKey: "user_settings.chat_preferences.typst.label",
      descriptionKey: "user_settings.chat_preferences.typst.description",
    }),
    entry({
      id: "render-latex",
      tab: "chat",
      anchor: "render-latex",
      minLevel: "intermediate",
      labelKey: "user_settings.chat_preferences.latex.label",
      descriptionKey: "user_settings.chat_preferences.latex.description",
    }),
    entry({
      id: "render-graphviz",
      tab: "chat",
      anchor: "render-graphviz",
      minLevel: "intermediate",
      labelKey: "user_settings.chat_preferences.graphviz.label",
      descriptionKey: "user_settings.chat_preferences.graphviz.description",
    }),
    entry({
      id: "render-vega",
      tab: "chat",
      anchor: "render-vega",
      minLevel: "intermediate",
      labelKey: "user_settings.chat_preferences.vega.label",
      descriptionKey: "user_settings.chat_preferences.vega.description",
    }),
    entry({
      id: "render-chartjs",
      tab: "chat",
      anchor: "render-chartjs",
      minLevel: "intermediate",
      labelKey: "user_settings.chat_preferences.chartjs.label",
      descriptionKey: "user_settings.chat_preferences.chartjs.description",
    }),
    entry({
      id: "html-render",
      tab: "chat",
      anchor: "html-render",
      minLevel: "intermediate",
      available: () => !isBrandLocked("html_rendering"),
      labelKey: "user_settings.chat_preferences.html_render.label",
    }),
    entry({
      id: "html-external-references",
      tab: "chat",
      anchor: "html-external-references",
      minLevel: "intermediate",
      available: () =>
        !isBrandLocked("html_rendering") &&
        isBrandExternalAllowed("external_references"),
      labelKey:
        "user_settings.chat_preferences.html_render.external_references.label",
      descriptionKey:
        "user_settings.chat_preferences.html_render.external_references.description",
    }),
    entry({
      id: "html-sanitization",
      tab: "chat",
      anchor: "html-sanitization",
      minLevel: "intermediate",
      available: () => !isBrandLocked("html_rendering"),
      labelKey: "user_settings.chat_preferences.html_render.sanitization.label",
    }),
    entry({
      id: "document-conversion",
      tab: "chat",
      anchor: "document-conversion",
      minLevel: "intermediate",
      labelKey: "user_settings.chat_preferences.document_conversion.label",
    }),
    entry({
      id: "suggestions",
      tab: "chat",
      anchor: "suggestions",
      available: isChoicesEnabled,
      labelKey: "user_settings.chat_preferences.suggestions.label",
      descriptionKey: "user_settings.chat_preferences.suggestions.description",
    }),
    entry({
      id: "title-once",
      tab: "chat",
      anchor: "title-once",
      minLevel: "advanced",
      locked: true,
      available: isChoicesEnabled,
      labelKey: "user_settings.chat_preferences.suggestions.title_once.label",
      descriptionKey:
        "user_settings.chat_preferences.suggestions.title_once.description",
    }),
    entry({
      id: "timeout",
      tab: "chat",
      anchor: "timeout",
      minLevel: "intermediate",
      labelKey: "user_settings.timeout.title",
      descriptionKey: "user_settings.timeout.description",
    }),
    entry({
      id: "memory-mode",
      tab: "memories",
      anchor: "memory-mode",
      available: () => isFeatureEnabled("memories"),
      labelKey: "user_settings.chat_preferences.memory.label",
      descriptionKey: "user_settings.chat_preferences.memory.description",
    }),
    entry({
      id: "memory-groups",
      tab: "memories",
      anchor: "memory-groups",
      minLevel: "intermediate",
      available: () => isFeatureEnabled("memories"),
      labelKey: "user_settings.memory.groups.title",
      descriptionKey: "user_settings.memory.groups.description",
    }),
    entry({
      id: "data-classification",
      tab: "privacy",
      anchor: "data-classification",
      available: isDataClassificationEnabled,
      labelKey: "user_settings.chat_preferences.data_classification.label",
      descriptionKey:
        "user_settings.chat_preferences.data_classification.description",
    }),
    entry({
      id: "brand-consents",
      tab: "privacy",
      anchor: "brand-consents",
      available: () => Boolean(brandConsentGate(currentBrand())),
      labelKey: "consent.settings_title",
      descriptionKey: "consent.settings_intro",
    }),
    entry({
      id: "usage-sidebar",
      tab: "usage",
      anchor: "usage-sidebar",
      labelKey: "user_settings.sidebar_usage.label",
      descriptionKey: "user_settings.sidebar_usage.description",
    }),
    entry({
      id: "experience-levels",
      tab: "advanced",
      anchor: "experience-levels",
      available: isAdvancedModeUseful,
      labelKey: "user_settings.experience.title",
      descriptionKey: "user_settings.tabs.advanced.description",
    }),
    entry({
      id: "experience-compare",
      tab: "advanced",
      anchor: "experience-compare",
      available: isAdvancedModeUseful,
      labelKey: "user_settings.experience.compare_levels",
    }),
    entry({
      id: "e2ee-keys",
      tab: "encryption",
      anchor: "e2ee-keys",
      minLevel: "intermediate",
      available: () => isFeatureEnabled("e2ee"),
      labelKey: "user_settings.tabs.encryption.title",
      descriptionKey: "user_settings.tabs.encryption.description",
    }),
    entry({
      id: "data-manage",
      tab: "data",
      section: "manage",
      anchor: "data-manage",
      minLevel: "intermediate",
      labelKey: "user_settings.data.sections.manage",
      descriptionKey: "user_settings.data.description",
    }),
    entry({
      id: "data-backup",
      tab: "data",
      section: "backup",
      anchor: "data-backup",
      minLevel: "intermediate",
      labelKey: "user_settings.data.sections.backup",
      descriptionKey: "user_settings.data.backup.description",
    }),
    entry({
      id: "data-sync",
      tab: "data",
      section: "sync",
      anchor: "data-sync",
      minLevel: "intermediate",
      available: isSyncEnabled,
      labelKey: "user_settings.data.sections.sync",
      descriptionKey: "user_settings.data.sync.description",
    }),
    entry({
      id: "profile-institution",
      tab: "profile",
      section: "institution",
      anchor: "profile-institution",
      labelKey: "user_settings.profile.sections.institution",
    }),
    entry({
      id: "profile-feedback",
      tab: "profile",
      section: "feedback",
      anchor: "profile-feedback",
      available: isChatFeedbackEnabled,
      labelKey: "user_settings.profile.sections.feedback",
      descriptionKey: "user_settings.profile.feedback.description",
    }),
  ];

  // One row per Experience edit switch and per hideable interface piece. Both
  // groups are refused below Advanced by their reducers, so the search points at
  // the level cards instead of offering an inert toggle.
  if (isAdvancedModeUseful()) {
    for (const area of EXPERIENCE_SWITCH_AREAS.filter(areaAvailable)) {
      entries.push(
        entry({
          id: `experience-manage-${area}`,
          tab: "advanced",
          anchor: `experience-manage-${area}`,
          minLevel: "advanced",
          locked: true,
          labelKey: `user_settings.experience.manage.${area}.label`,
          descriptionKey: `user_settings.experience.manage.${area}.description`,
        }),
      );
    }
    for (const piece of EXPERIENCE_UI_PIECES.filter(
      isExperienceUiPieceAvailable,
    )) {
      entries.push(
        entry({
          id: `experience-ui-${piece}`,
          tab: "advanced",
          anchor: `experience-ui-${piece}`,
          minLevel: "advanced",
          locked: true,
          labelKey: `user_settings.experience.ui.${piece}`,
        }),
      );
    }
  }

  return entries.filter(
    (item) => item.available === undefined || item.available(),
  );
}

/**
 * Case-insensitive match over the label and the description of every option. The
 * caller resolves the i18n keys, so the visible text is searched rather than the
 * key names.
 */
export function filterSettingsEntries(entries, resolveText, query) {
  const needle = String(query || "")
    .trim()
    .toLocaleLowerCase();
  if (!needle) return [];
  return entries
    .map((item) => {
      const label = resolveText(item.labelKey);
      const description = item.descriptionKey
        ? resolveText(item.descriptionKey)
        : "";
      return { ...item, label, description };
    })
    .filter(
      (item) =>
        item.label.toLocaleLowerCase().includes(needle) ||
        item.description.toLocaleLowerCase().includes(needle),
    );
}

export const isHiddenAtLevel = (entryValue, level) =>
  Boolean(entryValue.minLevel) &&
  experienceRank(level) < experienceRank(entryValue.minLevel);
