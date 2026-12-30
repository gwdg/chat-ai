import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Brain,
  ChartColumn,
  Database,
  Lock,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  X,
} from "lucide-react";

import BaseModal from "../BaseModal";
import DefaultChatSettingsSection from "./DefaultChatSettingsSection";
import ProfileSettings from "./ProfileSettings";
import TimeoutSetter from "./TimeoutSetter";
import UserMemoryContainer from "./UserMemoryContainer";
import {
  ExperiencePreference,
  BrowserExtensionPreference,
  ConversationSummaryPreference,
  DocumentConversionPreference,
  McpToolPolicyPreference,
  MemoryPreference,
  MessageDisplayPreference,
  RenderingPreferences,
  SubmissionPreference,
  SuggestionPreference,
  SkillInvocationPreference,
} from "./ChatPreferences";
import DataSettings from "./DataSettings";
import UsageSettings from "./UsageSettings";
import EncryptionSettings from "./EncryptionSettings";
import PrivacySettings from "./PrivacySettings";
import {
  isAdvancedModeUseful,
  isChoicesEnabled,
  isToolPanelAvailable,
} from "../../utils/modules";
import { isFeatureEnabled } from "../../config/deployment";
import { isBrandExternalAllowed } from "../../config/brandPolicy";
import { useBrand } from "../../config/BrandProvider";
import { brandConsentGate } from "../../config/consent";
import { isDataClassificationEnabled } from "../../config/dataClassification";
import { usePanelLayout } from "../../hooks/usePanelLayout";
import { useExperience } from "../../hooks/useExperience";
import {
  buildSettingsSearchEntries,
  filterSettingsEntries,
  isHiddenAtLevel,
} from "./settingsSearchIndex";

const PROFILE_TABS = [
  {
    id: "profile",
    icon: UserRound,
    labelKey: "user_settings.tabs.profile.label",
    titleKey: "user_settings.tabs.profile.title",
    descriptionKey: "user_settings.tabs.profile.description",
  },
  {
    id: "usage",
    icon: ChartColumn,
    labelKey: "user_settings.tabs.usage.label",
    titleKey: "user_settings.usage.title",
    descriptionKey: "user_settings.usage.description",
  },
  {
    id: "chat",
    icon: SlidersHorizontal,
    labelKey: "user_settings.tabs.chat.label",
    titleKey: "user_settings.tabs.chat.title",
    descriptionKey: "user_settings.tabs.chat.description",
  },
  {
    id: "privacy",
    icon: ShieldCheck,
    labelKey: "user_settings.tabs.privacy.label",
    titleKey: "user_settings.tabs.privacy.title",
    descriptionKey: "user_settings.tabs.privacy.description",
  },
  {
    id: "memories",
    icon: Brain,
    labelKey: "user_settings.tabs.memories.label",
    titleKey: "user_settings.tabs.memories.title",
    descriptionKey: "user_settings.tabs.memories.description",
  },
  {
    id: "encryption",
    icon: Lock,
    labelKey: "user_settings.tabs.encryption.label",
    titleKey: "user_settings.tabs.encryption.title",
    descriptionKey: "user_settings.tabs.encryption.description",
  },
  {
    id: "data",
    icon: Database,
    labelKey: "user_settings.tabs.data.label",
    titleKey: "user_settings.tabs.data.title",
    descriptionKey: "user_settings.tabs.data.description",
  },
  {
    id: "advanced",
    icon: Settings2,
    labelKey: "user_settings.tabs.advanced.label",
    titleKey: "user_settings.tabs.advanced.title",
    descriptionKey: "user_settings.tabs.advanced.description",
  },
];

const DATA_SUBSECTIONS = new Set(["manage", "backup", "sync"]);
const PROFILE_SUBSECTIONS = new Set(["user", "institution", "feedback"]);

// A tab that only holds one feature's preferences disappears with that feature,
// so a deployment or brand never shows a control whose module is switched off.
const TAB_FEATURES = {
  memories: "memories",
  encryption: "e2ee",
};

/**
 * `"data"` opens the Data tab; `"data/backup"` also picks a section. The Profile
 * tab works the same way (`"profile/institution"`), so a link can land on the
 * institution screen directly.
 */
const parseInitialTab = (tab) => {
  if (typeof tab !== "string") return { tab: null, section: null };
  const [section, sub] = tab.split("/");
  if (!sub) return { tab: section, section: null };
  if (section === "data") {
    return { tab: "data", section: DATA_SUBSECTIONS.has(sub) ? sub : null };
  }
  if (section === "profile") {
    // Consents moved from Profile to the Privacy tab; keep the old deep link
    // working instead of dropping the reader on the profile screen.
    if (sub === "consents") return { tab: "privacy", section: null };
    return {
      tab: "profile",
      section: PROFILE_SUBSECTIONS.has(sub) ? sub : null,
    };
  }
  return { tab: section, section: null };
};

export default function UserSettingsModal({
  isOpen,
  onClose,
  userData,
  modelsData,
  localState,
  initialTab = null,
}) {
  const { t } = useTranslation();
  const { isCompact } = usePanelLayout();
  const { brand } = useBrand();
  const experience = useExperience(userData);
  const beginner = !experience.showsConfiguration;
  const choicesModule = isChoicesEnabled();
  // Advanced mode toggles the sidebar's Agents, MCP Servers and Arcanas sections.
  // Offer the switch while at least one of them can appear.
  const advancedModeUseful = isAdvancedModeUseful();
  // Privacy exists while there is something to put in it: the data
  // classification preference, or the brand's voluntary consents (GAIA).
  const privacyAvailable =
    isDataClassificationEnabled() || Boolean(brandConsentGate(brand));
  const availableTabs = PROFILE_TABS.filter((tab) => {
    if (tab.id === "privacy") return privacyAvailable;
    // A Beginner has no configuration surfaces: no rendering options and no
    // encryption keys. Both return with Intermediate.
    if (tab.id === "encryption")
      return !beginner && isFeatureEnabled("e2ee");
    // Data management (import/export, backup, sync) is an Intermediate surface;
    // Beginner is the simple chat view.
    if (tab.id === "data") return !beginner;
    const feature = TAB_FEATURES[tab.id];
    return !feature || isFeatureEnabled(feature);
  });
  const resolveTab = (tab) =>
    availableTabs.some((entry) => entry.id === tab) ? tab : "profile";
  const initialSelection = parseInitialTab(initialTab);
  const [editingChatPreset, setEditingChatPreset] = useState(false);
  const [activeTab, setActiveTab] = useState(() =>
    resolveTab(initialSelection.tab),
  );
  useEffect(() => {
    if (activeTab !== "chat") setEditingChatPreset(false);
  }, [activeTab]);
  // The active tab's own section, if it has one: Profile (`user`/`institution`)
  // or Data (`manage`/`backup`/`sync`). Each screen ignores a value that is not
  // one of its own, so one state is enough for both.
  const [section, setSection] = useState(initialSelection.section);
  const [highlightActiveTab, setHighlightActiveTab] = useState(false);
  // The search reaches every option the deployment offers, including the ones the
  // experience level hides. Selecting one opens its area in reveal mode.
  const [query, setQuery] = useState("");
  const [revealHidden, setRevealHidden] = useState(false);
  const [focusAnchor, setFocusAnchor] = useState(null);
  const highlightTimer = useRef(null);
  const searchEntries = useMemo(() => buildSettingsSearchEntries(), []);
  const searchResults = useMemo(
    () => filterSettingsEntries(searchEntries, (key) => t(key), query),
    // `t` changes with the language, which the labels follow.
    [searchEntries, query, t],
  );
  const activeTabConfig =
    PROFILE_TABS.find((tab) => tab.id === activeTab) ?? availableTabs[0];
  const activeTabHidden = !availableTabs.some((tab) => tab.id === activeTab);

  const openSearchResult = (result) => {
    // The two Experience switch groups refuse a change below Advanced, so their
    // results land on the level cards instead of an inert control.
    const locked = result.locked === true;
    setActiveTab(locked ? "advanced" : result.tab);
    setSection(locked ? null : (result.section ?? null));
    setRevealHidden(!locked && isHiddenAtLevel(result, experience.level));
    setFocusAnchor(locked ? "experience-levels" : result.anchor);
    setHighlightActiveTab(false);
    setQuery("");
  };

  const selectTab = (id) => {
    setActiveTab(id);
    setRevealHidden(false);
    setFocusAnchor(null);
    setHighlightActiveTab(false);
  };

  // Scroll to the option a search result named and flash it, so the reader sees
  // where the dialog moved.
  useEffect(() => {
    if (!focusAnchor) return undefined;
    const element = document.querySelector(
      `[data-settings-anchor="${focusAnchor}"]`,
    );
    if (!element) return undefined;
    if (typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    element.classList.add("rounded-lg", "ring-2", "ring-accent", "ring-offset-2");
    window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => {
      element.classList.remove(
        "rounded-lg",
        "ring-2",
        "ring-accent",
        "ring-offset-2",
      );
    }, 2000);
    setFocusAnchor(null);
    return undefined;
  }, [focusAnchor]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const selection = parseInitialTab(initialTab);
    setActiveTab(resolveTab(selection.tab));
    setSection(selection.section);
    setHighlightActiveTab(Boolean(initialTab));
    if (!initialTab) return undefined;
    const timer = setTimeout(() => setHighlightActiveTab(false), 1800);
    return () => clearTimeout(timer);
  }, [isOpen, initialTab]);

  const renderTabContent = () => {
    if (activeTab === "profile") {
      return (
        <ProfileSettings
          userData={userData}
          modelsData={modelsData}
          initialSection={section}
        />
      );
    }

    if (activeTab === "usage") {
      return <UsageSettings userData={userData} />;
    }

    if (activeTab === "privacy") {
      return <PrivacySettings />;
    }

    if (activeTab === "advanced") {
      const mcpPolicyUseful =
        !beginner &&
        experience.ui.mcp_servers &&
        isToolPanelAvailable() &&
        isFeatureEnabled("mcp_servers") &&
        isBrandExternalAllowed("mcp");
      return (
        <div className="flex flex-col gap-5">
          {advancedModeUseful && <ExperiencePreference userData={userData} />}
          {mcpPolicyUseful && (
            <div className="border-t border-base-300 pt-5">
              <McpToolPolicyPreference />
            </div>
          )}
        </div>
      );
    }

    if (activeTab === "chat") {
      return (
        <div className="flex flex-col gap-5">
          <DefaultChatSettingsSection
            modelsData={modelsData}
            onEditingChange={setEditingChatPreset}
          />
          {!editingChatPreset && (
            <>
              <BrowserExtensionPreference />
              <div data-guide="submission-preference">
                <SubmissionPreference />
              </div>
              <ConversationSummaryPreference />
              <MessageDisplayPreference />
              {(!beginner || revealHidden) && (
                <div data-guide="rendering-preference">
                  <RenderingPreferences />
                </div>
              )}
              {(!beginner || revealHidden) && (
                <div data-guide="document-conversion-preference">
                  <DocumentConversionPreference />
                </div>
              )}
              {choicesModule && <SuggestionPreference reveal={revealHidden} />}
              <SkillInvocationPreference />
              {(!beginner || revealHidden) && <TimeoutSetter />}
            </>
          )}
        </div>
      );
    }

    if (activeTab === "memories") {
      return (
        <div className="flex flex-col gap-5">
          <MemoryPreference />
          <div className="border-t border-base-300 pt-5">
            <UserMemoryContainer
              localState={localState}
              reveal={revealHidden}
            />
          </div>
        </div>
      );
    }

    if (activeTab === "encryption" && isFeatureEnabled("e2ee")) {
      return <EncryptionSettings modelsData={modelsData} />;
    }

    if (activeTab === "data") {
      return (
        <DataSettings userData={userData} initialSection={section} />
      );
    }

    return null;
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="user_settings.title"
      maxWidth="max-w-5xl"
      fullScreenOnCompact
      contentClassName="min-h-0 p-0"
    >
      <div
        className={`flex min-h-0 flex-col overflow-hidden border-t border-base-300 ${
          isCompact ? "h-full" : "h-[min(72dvh,650px)] md:flex-row"
        }`}
      >
        <nav
          aria-label={t("user_settings.tabs.navigation_label")}
          className={
            isCompact
              ? "flex shrink-0 flex-col gap-1 border-b border-base-300 bg-base-200 p-2"
              : "flex shrink-0 flex-col gap-1 border-b border-base-300 bg-base-200 p-2 md:w-56 md:border-r md:border-b-0 md:p-3"
          }
        >
          <div className="relative shrink-0" data-guide="settings-search">
            <Search
              className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-base-content/50"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("user_settings.search.placeholder")}
              aria-label={t("user_settings.search.label")}
              className="input input-sm w-full pl-8 pr-8 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t("user_settings.search.clear")}
                className="btn btn-ghost btn-xs btn-square absolute right-1 top-1/2 -translate-y-1/2"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          {query.trim() ? (
            <ul
              className={
                isCompact
                  ? "max-h-56 overflow-y-auto"
                  : "min-h-0 flex-1 overflow-y-auto md:-mx-1"
              }
              aria-label={t("user_settings.search.results_label")}
            >
              {searchResults.length === 0 && (
                <li className="px-2 py-2 text-xs text-base-content/60">
                  {t("user_settings.search.no_results", {
                    query: query.trim(),
                  })}
                </li>
              )}
              {searchResults.map((result) => (
                <li key={result.id}>
                  <button
                    type="button"
                    onClick={() => openSearchResult(result)}
                    data-guide={`settings-search-result-${result.id}`}
                    className="flex w-full flex-col gap-0.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-base-100"
                  >
                    <span className="flex items-center gap-1.5 text-xs font-medium text-base-content">
                      <span className="truncate">{result.label}</span>
                      {isHiddenAtLevel(result, experience.level) && (
                        <span className="badge badge-xs shrink-0 border-base-300 text-base-content/60">
                          {t("user_settings.search.hidden_at_level", {
                            level: t(
                              `user_settings.experience.levels.${result.minLevel}.label`,
                            ),
                          })}
                        </span>
                      )}
                    </span>
                    <span className="truncate text-[10px] text-base-content/55">
                      {t(
                        PROFILE_TABS.find((tab) => tab.id === result.tab)
                          ?.labelKey ?? "user_settings.tabs.profile.label",
                      )}
                      {result.description ? ` · ${result.description}` : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div
              className={
                isCompact
                  ? "flex gap-1 overflow-x-auto"
                  : "flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
              }
            >
              {availableTabs.map((tab) => {
                const Icon = tab.icon;
                const selected = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    aria-pressed={selected}
                    data-guide={`settings-tab-${tab.id}`}
                    className={`flex min-h-10 min-w-max items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 md:w-full ${
                      selected
                        ? "bg-base-100 text-accent shadow-sm"
                        : "text-base-content/70 hover:bg-base-100/70 hover:text-base-content"
                    } ${
                      selected && highlightActiveTab
                        ? "ring-2 ring-accent ring-offset-2 ring-offset-base-200"
                        : ""
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t(tab.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </nav>

        <section
          key={activeTab}
          aria-label={t(activeTabConfig.titleKey)}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-base-100"
        >
          <div className="mx-auto w-full max-w-3xl p-4 sm:p-6">
            <header className="border-b border-base-300 pb-4">
              <h2 className="text-base font-semibold text-base-content">
                {t(activeTabConfig.titleKey)}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-base-content/70">
                {t(activeTabConfig.descriptionKey)}
              </p>
            </header>
            {(activeTabHidden || revealHidden) && (
              <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-warning">
                {t("user_settings.search.level_hint", {
                  level: t(
                    `user_settings.experience.levels.${experience.level}.label`,
                  ),
                })}
              </p>
            )}
            <div className="pt-5">{renderTabContent()}</div>
          </div>
        </section>
      </div>
    </BaseModal>
  );
}
