import { useEffect, useState } from "react";
import { ExternalLink, HelpCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";

import {
  selectMemoryMode,
  selectSetTitleOnce,
  selectSuggestUserPrompts,
  setMemoryMode,
  setSetTitleOnce,
  selectRenderLatex,
  selectRenderTypst,
  selectRenderGraphviz,
  selectRenderVega,
  selectRenderChartjs,
  selectCollapseReasoningWhileStreaming,
  setRenderLatex,
  setRenderTypst,
  setRenderGraphviz,
  setRenderVega,
  setRenderChartjs,
  setCollapseReasoningWhileStreaming,
  setSuggestUserPrompts,
  selectHtmlRenderMode,
  setHtmlRenderMode,
  selectHtmlLoadExternal,
  setHtmlLoadExternal,
  selectHtmlSanitization,
  setHtmlSanitization,
  selectDocumentConversionMode,
  setDocumentConversionMode,
  selectConversationSummaries,
  setConversationSummaries,
  selectShowTimestamps,
  setShowTimestamps,
  setSendWithEnter,
  setExperienceLevel,
  setExperienceManage,
  setExperienceUi,
  resetExperienceUi,
  selectMcpToolPolicy,
  setMcpToolPolicy,
  selectSkillInvocationMode,
  setSkillInvocationMode,
  selectGlobalMcpServers,
  addMcpServer,
  updateMcpServer,
} from "../../Redux/reducers/userSettingsReducer";
import { isToolsEnabled } from "../../utils/modules";
import { newId } from "../../db";
import {
  FIREFOX_EXTENSION_MCP_URL,
  chromeExtensionMcpUrl,
  chromeExtensionStoreUrl,
  configuredChromeExtensionId,
  effectiveBrowserExtensionUrl,
  isBrowserExtensionMcpUrl,
  isFirefoxBrowser,
  probeBrowserExtension,
} from "../../agent/chromeExtensionMcp";
import { normalizeMcpUrl } from "../../agent/mcpUrl";
import {
  isBrandExternalAllowed,
  isBrandLocked,
} from "../../config/brandPolicy";
import {
  EXPERIENCE_LEVELS,
  EXPERIENCE_SWITCH_AREAS,
  EXPERIENCE_UI_PIECES,
  experienceDefaults,
  experienceRank,
  isExperienceUiPieceAvailable,
} from "../../config/experience";
import { isFeatureEnabled } from "../../config/deployment";
import { useModal } from "../ModalContext";
import { useSendWithEnter } from "../../hooks/useSendWithEnter";
import { useExperience } from "../../hooks/useExperience";
import ProfilePreferenceSwitch from "./ProfilePreferenceSwitch";

const MEMORY_OPTIONS = [
  { value: 0, key: "none" },
  { value: 1, key: "recall" },
  { value: 2, key: "learn" },
];

const HTML_RENDER_OPTIONS = [
  { value: "render", key: "render" },
  { value: "code", key: "code" },
  { value: "off", key: "off" },
];

const HTML_SANITIZATION_OPTIONS = [
  { value: "strict", key: "strict" },
  { value: "relaxed", key: "relaxed" },
];

const DOCUMENT_CONVERSION_OPTIONS = [
  { value: "server", key: "server" },
  { value: "browser", key: "browser" },
  { value: "choice", key: "choice" },
];

const SKILL_MODE_OPTIONS = ["ask", "auto"];

const MCP_TOOL_POLICY_OPTIONS = [
  { value: "ask", key: "ask" },
  { value: "always", key: "always" },
  { value: "never", key: "never" },
];

export function ExperiencePreference({ userData }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { openModal } = useModal();
  const experience = useExperience(userData);
  const level = experience.requestedLevel;
  const effective = experience.level;
  const ceiling = experience.ceiling;
  const locked = experience.policy.lock === true;
  const roleLocked = experience.role === "student";
  const capped = level !== effective;
  const selectedValue = locked ? effective : level;
  // Editing advanced areas and hiding interface pieces is an Advanced
  // capability; Intermediate is a read-only preset.
  const advanced = effective === "advanced";

  // A piece the deployment or brand does not offer is not a choice at all.
  const uiAvailable = isExperienceUiPieceAvailable;

  // Arrow keys move through the level cards like a native radiogroup. The
  // disabled cards above the ceiling are skipped.
  const moveLevel = (event) => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
    if (!keys.includes(event.key)) return;
    const radios = [
      ...event.currentTarget.parentElement.querySelectorAll(
        '[role="radio"]:not([disabled])',
      ),
    ];
    if (!radios.length) return;
    event.preventDefault();
    const index = radios.indexOf(event.currentTarget);
    let next;
    if (event.key === "Home") next = radios[0];
    else if (event.key === "End") next = radios.at(-1);
    else {
      const step =
        event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
      next = radios[(index + step + radios.length) % radios.length];
    }
    next.focus();
    next.click();
  };

  return (
    <section className="flex flex-col gap-3" data-guide="profile-experience-preference">
      {/* The tab header already carries the "Experience level" title and its
          description; repeating them here printed the same heading twice. */}
      <div>
        <button
          type="button"
          data-guide="experience-compare"
          onClick={() => openModal("helpExperience")}
          className="rounded-md px-2 py-1 text-[11px] font-semibold text-accent transition hover:bg-accent/10"
        >
          {t("user_settings.experience.compare_levels")}
        </button>
      </div>

      <div
        role="radiogroup"
        aria-label={t("user_settings.experience.title")}
        className="grid gap-2 sm:grid-cols-3"
      >
        {EXPERIENCE_LEVELS.map((value) => {
          const disabled =
            locked || experienceRank(value) > experienceRank(ceiling);
          const selected = value === selectedValue;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-disabled={disabled}
              disabled={disabled}
              data-guide={`experience-level-${value}`}
              tabIndex={selected ? 0 : -1}
              onKeyDown={moveLevel}
              onClick={() => dispatch(setExperienceLevel(value))}
              className={`rounded-xl border p-3 text-left transition ${
                selected
                  ? "border-accent bg-accent/5 shadow-sm"
                  : "border-base-300 bg-base-100 hover:border-accent/40 hover:bg-base-200/40"
              } ${disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"}`}
            >
              <span className="block text-sm font-semibold text-base-content">
                {t(`user_settings.experience.levels.${value}.label`)}
              </span>
              <span className="mt-1 block text-[11px] leading-relaxed text-base-content/65">
                {t(`user_settings.experience.levels.${value}.description`)}
              </span>
            </button>
          );
        })}
      </div>

      {capped && (
        <p className="rounded-lg bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-warning">
          {t("user_settings.experience.capped", {
            level: t(`user_settings.experience.levels.${effective}.label`),
          })}
        </p>
      )}

      {advanced ? (
        <div className="flex flex-col gap-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
            {t("user_settings.experience.manage_title")}
          </p>
          <p className="text-[11px] leading-relaxed text-base-content/60">
            {t("user_settings.experience.manage_description")}
          </p>
          {EXPERIENCE_SWITCH_AREAS.map((area) => {
            const allowed = experience.policy.manage[area] && !roleLocked;
            return (
              <div key={area} data-guide={`experience-manage-${area}`}>
                <ProfilePreferenceSwitch
                  label={t(`user_settings.experience.manage.${area}.label`)}
                  description={t(
                    `user_settings.experience.manage.${area}.description`,
                  )}
                  checked={experience.manage[area]}
                  onChange={(enabled) =>
                    dispatch(setExperienceManage({ area, enabled }))
                  }
                  disabled={!allowed}
                />
                {!allowed && (
                  <p className="mt-1 text-[10px] leading-relaxed text-base-content/50">
                    {t(
                      roleLocked
                        ? "user_settings.experience.manage_role_restricted"
                        : "user_settings.experience.manage_brand_restricted",
                    )}
                  </p>
                )}
              </div>
            );
          })}

          <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-base-content/50">
            {t("user_settings.experience.ui_title")}
          </p>
          <p className="text-[11px] leading-relaxed text-base-content/60">
            {t("user_settings.experience.ui_description")}
          </p>
          {EXPERIENCE_UI_PIECES.filter(uiAvailable).map((piece) => (
            <div key={piece} data-guide={`experience-ui-${piece}`}>
              <ProfilePreferenceSwitch
                label={t(`user_settings.experience.ui.${piece}`)}
                checked={experience.ui[piece]}
                onChange={(visible) =>
                  dispatch(setExperienceUi({ piece, visible }))
                }
              />
            </div>
          ))}
          <button
            type="button"
            data-guide="experience-ui-reset"
            onClick={() => dispatch(resetExperienceUi())}
            className="mt-1 self-start rounded-md px-2 py-1 text-[11px] font-semibold text-accent transition hover:bg-accent/10"
          >
            {t("user_settings.experience.ui_reset")}
          </button>
        </div>
      ) : effective === "intermediate" ? (
        <p className="rounded-lg bg-base-200 px-3 py-2 text-[11px] leading-relaxed text-base-content/70">
          {t("user_settings.experience.manage_from_advanced")}
        </p>
      ) : null}
    </section>
  );
}

export function MemoryPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { openModal } = useModal();
  const memoryMode = useSelector(selectMemoryMode);

  // A deployment or brand without the memories feature has no memory mode to
  // choose and no account memories to manage.
  if (!isFeatureEnabled("memories")) return null;

  const selectedMemoryOption =
    MEMORY_OPTIONS.find((option) => option.value === memoryMode) ??
    MEMORY_OPTIONS[0];

  return (
    <section className="flex flex-col gap-2" data-settings-anchor="memory-mode">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <h3
            id="global-memory-mode-label"
            className="text-sm font-medium text-base-content"
          >
            {t("user_settings.chat_preferences.memory.label")}
          </h3>
          <button
            type="button"
            onClick={() => openModal("helpMemory")}
            aria-label={t(
              "user_settings.chat_preferences.memory.help_label",
            )}
            title={t("user_settings.chat_preferences.memory.help_label")}
            className="btn btn-ghost btn-xs btn-square text-accent"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-0.5 text-xs text-base-content/70">
          {t("user_settings.chat_preferences.memory.description")}
        </p>
      </div>

      <div
        role="group"
        aria-labelledby="global-memory-mode-label"
        className="tabs tabs-box tabs-sm grid grid-cols-3"
      >
        {MEMORY_OPTIONS.map((option) => {
          const selected = option.value === memoryMode;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => dispatch(setMemoryMode(option.value))}
              className={`tab min-w-0 text-xs font-medium ${selected ? "tab-active text-accent!" : "text-base-content/70!"}`}
            >
              <span className="block truncate">
                {t(
                  `user_settings.chat_preferences.memory.options.${option.key}.label`,
                )}
              </span>
            </button>
          );
        })}
      </div>

      <p
        className="text-xs text-base-content/70"
        aria-live="polite"
      >
        {t(
          `user_settings.chat_preferences.memory.options.${selectedMemoryOption.key}.description`,
        )}
      </p>
    </section>
  );
}

export function SuggestionPreference({ reveal = false }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const experience = useExperience();
  const suggestUserPrompts = useSelector(selectSuggestUserPrompts);
  const setTitleOnce = useSelector(selectSetTitleOnce);

  return (
    <section className="flex flex-col gap-2">
      <div data-settings-anchor="suggestions">
        <ProfilePreferenceSwitch
          label={t("user_settings.chat_preferences.suggestions.label")}
          description={t(
            "user_settings.chat_preferences.suggestions.description",
          )}
          checked={suggestUserPrompts}
          onChange={(checked) => dispatch(setSuggestUserPrompts(checked))}
        />
      </div>
      {(reveal || experienceDefaults(experience.level).titleOnce) && (
        <div data-settings-anchor="title-once">
          <ProfilePreferenceSwitch
            label={t(
              "user_settings.chat_preferences.suggestions.title_once.label",
            )}
            description={t(
              "user_settings.chat_preferences.suggestions.title_once.description",
            )}
            checked={setTitleOnce}
            onChange={(checked) => dispatch(setSetTitleOnce(checked))}
          />
        </div>
      )}
    </section>
  );
}

export function SubmissionPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const sendWithEnter = useSendWithEnter();

  const options = [
    {
      value: true,
      label: t("user_settings.chat_preferences.submission.options.enter.label"),
      description: t(
        "user_settings.chat_preferences.submission.options.enter.description",
      ),
    },
    {
      value: false,
      label: t(
        "user_settings.chat_preferences.submission.options.shift_enter.label",
      ),
      description: t(
        "user_settings.chat_preferences.submission.options.shift_enter.description",
      ),
    },
  ];
  const selectedOption =
    options.find((option) => option.value === sendWithEnter) ?? options[0];

  return (
    <section className="flex flex-col gap-2" data-settings-anchor="submission">
      <SegmentedPreference
        label={t("user_settings.chat_preferences.submission.label")}
        description={selectedOption.description}
        options={options}
        value={sendWithEnter}
        onChange={(value) => dispatch(setSendWithEnter(value))}
      />
    </section>
  );
}

export function ConversationSummaryPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const conversationSummaries = useSelector(selectConversationSummaries);

  return (
    <section
      className="flex flex-col gap-2"
      data-settings-anchor="conversation-summaries"
    >
      <ProfilePreferenceSwitch
        label={t("user_settings.chat_preferences.summaries.label")}
        description={t(
          "user_settings.chat_preferences.summaries.description",
        )}
        checked={conversationSummaries}
        onChange={(checked) => dispatch(setConversationSummaries(checked))}
      />
    </section>
  );
}

export function MessageDisplayPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const showTimestamps = useSelector(selectShowTimestamps);

  return (
    <section
      className="flex flex-col gap-2"
      data-settings-anchor="message-timestamps"
    >
      <div data-guide="message-timestamps-preference">
        <ProfilePreferenceSwitch
          label={t("user_settings.chat_preferences.messages.timestamps.label")}
          description={t(
            "user_settings.chat_preferences.messages.timestamps.description",
          )}
          checked={showTimestamps}
          onChange={(checked) => dispatch(setShowTimestamps(checked))}
        />
      </div>
    </section>
  );
}

export function HtmlRenderPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const htmlRenderMode = useSelector(selectHtmlRenderMode);
  const htmlLoadExternal = useSelector(selectHtmlLoadExternal);
  const htmlSanitization = useSelector(selectHtmlSanitization);

  // A brand may fix all three HTML rendering preferences (GAIA does). Their
  // effective values then come from the deployment defaults, and the controls
  // are removed like a locked tool panel; Profile → Institution names the lock.
  if (isBrandLocked("html_rendering")) return null;
  const selectedOption =
    HTML_RENDER_OPTIONS.find((option) => option.value === htmlRenderMode) ??
    HTML_RENDER_OPTIONS[0];
  const selectedSanitizationOption =
    HTML_SANITIZATION_OPTIONS.find(
      (option) => option.value === htmlSanitization,
    ) ?? HTML_SANITIZATION_OPTIONS[0];

  return (
    <section className="flex flex-col gap-2">
      <div data-settings-anchor="html-render">
        <SegmentedPreference
          label={t("user_settings.chat_preferences.html_render.label")}
          description={t(
            `user_settings.chat_preferences.html_render.options.${selectedOption.key}.description`,
          )}
          options={HTML_RENDER_OPTIONS.map((option) => ({
            value: option.value,
            label: t(
              `user_settings.chat_preferences.html_render.options.${option.key}.label`,
            ),
          }))}
          value={htmlRenderMode}
          onChange={(value) => dispatch(setHtmlRenderMode(value))}
        />
      </div>

      <div className="ml-4 flex flex-col gap-2">
        {isBrandExternalAllowed("external_references") && (
          <div data-settings-anchor="html-external-references">
            <ProfilePreferenceSwitch
              label={t(
                "user_settings.chat_preferences.html_render.external_references.label",
              )}
              description={t(
                "user_settings.chat_preferences.html_render.external_references.description",
              )}
              checked={htmlLoadExternal}
              onChange={(checked) => dispatch(setHtmlLoadExternal(checked))}
            />
          </div>
        )}

        <div data-settings-anchor="html-sanitization">
          <SegmentedPreference
            label={t(
              "user_settings.chat_preferences.html_render.sanitization.label",
            )}
            description={t(
              `user_settings.chat_preferences.html_render.sanitization.options.${selectedSanitizationOption.key}.description`,
            )}
            options={HTML_SANITIZATION_OPTIONS.map((option) => ({
              value: option.value,
              label: t(
                `user_settings.chat_preferences.html_render.sanitization.options.${option.key}.label`,
              ),
            }))}
            value={htmlSanitization}
            onChange={(value) => dispatch(setHtmlSanitization(value))}
          />
        </div>
      </div>
    </section>
  );
}

function SegmentedPreference({ label, description, options, value, onChange }) {
  return (
    <div className="flex min-h-14 w-full items-center justify-between gap-4 rounded-lg px-2 py-2">
      <div className="min-w-0">
        <span className="block text-sm font-medium text-base-content">
          {label}
        </span>
        {description && (
          <span className="mt-0.5 block text-xs text-base-content/70">
            {description}
          </span>
        )}
      </div>
      <div
        role="group"
        aria-label={label}
        className="tabs tabs-box tabs-xs shrink-0"
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`tab text-xs font-medium ${selected ? "tab-active text-accent!" : "text-base-content/70!"}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DocumentConversionPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const documentConversionMode = useSelector(selectDocumentConversionMode);
  const selectedOption =
    DOCUMENT_CONVERSION_OPTIONS.find(
      (option) => option.value === documentConversionMode,
    ) ?? DOCUMENT_CONVERSION_OPTIONS[2];

  return (
    <section
      className="flex flex-col gap-2"
      data-settings-anchor="document-conversion"
    >
      <SegmentedPreference
        label={t("user_settings.chat_preferences.document_conversion.label")}
        description={t(
          `user_settings.chat_preferences.document_conversion.options.${selectedOption.key}.description`,
        )}
        options={DOCUMENT_CONVERSION_OPTIONS.map((option) => ({
          value: option.value,
          label: t(
            `user_settings.chat_preferences.document_conversion.options.${option.key}.label`,
          ),
        }))}
        value={documentConversionMode}
        onChange={(value) => dispatch(setDocumentConversionMode(value))}
      />
    </section>
  );
}

export function BrowserExtensionPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const servers = useSelector(selectGlobalMcpServers) ?? [];
  const chromeId = configuredChromeExtensionId();
  const chromeUrl = chromeId ? chromeExtensionMcpUrl(chromeId) : "";
  const firefox = isFirefoxBrowser();
  const candidateUrl = chromeUrl || (firefox ? FIREFOX_EXTENSION_MCP_URL : "");
  const existing =
    servers.find(
      (server) =>
        candidateUrl &&
        normalizeMcpUrl(server.url) === normalizeMcpUrl(candidateUrl),
    ) ??
    servers.find((server) => isBrowserExtensionMcpUrl(server.url));
  const shouldProbe = Boolean(chromeId || firefox);
  const [probeResult, setProbeResult] = useState(shouldProbe ? null : false);

  useEffect(() => {
    if (!shouldProbe) {
      setProbeResult((current) => (current === false ? current : false));
      return undefined;
    }
    let cancelled = false;
    setProbeResult(null);
    void probeBrowserExtension().then((response) => {
      if (!cancelled) setProbeResult(response ?? false);
    });
    return () => {
      cancelled = true;
    };
  }, [shouldProbe, chromeId, firefox]);

  if (!chromeId && !firefox && !existing) return null;

  const serverUrl =
    probeResult?.url ||
    candidateUrl ||
    effectiveBrowserExtensionUrl(existing?.url || "") ||
    existing?.url ||
    "";
  if (!serverUrl) return null;
  const enabled = Boolean(existing && existing.disabled !== true);
  const detected = Boolean(probeResult);
  const paused = Boolean(probeResult?.status?.paused);
  const statusKey = probeResult === null
    ? "checking"
    : detected
      ? paused
        ? "paused"
        : "ready"
      : shouldProbe
        ? "not_detected"
        : "not_configured";
  const installUrl =
    !firefox && statusKey === "not_detected"
      ? chromeExtensionStoreUrl(chromeId)
      : "";

  const handleChange = (next) => {
    if (next) {
      if (existing) {
        const patch = { disabled: false };
        if (normalizeMcpUrl(existing.url) !== normalizeMcpUrl(serverUrl)) {
          patch.url = serverUrl;
        }
        dispatch(updateMcpServer({ id: existing.id, patch }));
      } else {
        dispatch(
          addMcpServer({
            id: newId(),
            name: t("mcp.browser_extension_name"),
            url: serverUrl,
          }),
        );
      }
      return;
    }
    if (existing) {
      dispatch(updateMcpServer({ id: existing.id, patch: { disabled: true } }));
    }
  };

  return (
    <section
      className="flex flex-col gap-1"
      data-guide="browser-extension-preference"
    >
      <ProfilePreferenceSwitch
        label={t(
          "user_settings.chat_preferences.browser_extension.label",
        )}
        description={t(
          `user_settings.chat_preferences.browser_extension.${statusKey}`,
        )}
        checked={enabled}
        onChange={handleChange}
      />
      {installUrl && (
        <a
          href={installUrl}
          target="_blank"
          rel="noreferrer noopener"
          data-guide="browser-extension-install"
          className="inline-flex w-fit items-center gap-1.5 px-2 text-xs font-medium text-accent underline-offset-2 hover:underline"
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {t("user_settings.chat_preferences.browser_extension.install")}
        </a>
      )}
      {enabled && statusKey !== "ready" && statusKey !== "paused" && (
        <p className="px-2 text-xs text-base-content/70">
          {t("user_settings.chat_preferences.browser_extension.inactive_hint")}
        </p>
      )}
    </section>
  );
}

export function McpToolPolicyPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const policy = useSelector(selectMcpToolPolicy);

  // The policy only concerns the MCP servers the user added; without the tools
  // module or the MCP feature there is no MCP UI at all.
  if (!isToolsEnabled() || !isFeatureEnabled("mcp_servers")) return null;

  const selectedOption =
    MCP_TOOL_POLICY_OPTIONS.find((option) => option.value === policy) ??
    MCP_TOOL_POLICY_OPTIONS[0];

  return (
    <section className="flex flex-col gap-2" data-guide="mcp-tool-policy">
      <SegmentedPreference
        label={t("user_settings.chat_preferences.mcp_tools.label")}
        description={t(
          `user_settings.chat_preferences.mcp_tools.options.${selectedOption.key}.description`,
        )}
        options={MCP_TOOL_POLICY_OPTIONS.map((option) => ({
          value: option.value,
          label: t(
            `user_settings.chat_preferences.mcp_tools.options.${option.key}.label`,
          ),
        }))}
        value={policy}
        onChange={(value) => dispatch(setMcpToolPolicy(value))}
      />
      <p className="px-2 text-xs text-base-content/70">
        {t("user_settings.chat_preferences.mcp_tools.note")}
      </p>
    </section>
  );
}

export function SkillInvocationPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const mode = useSelector(selectSkillInvocationMode);
  if (!isFeatureEnabled("skills")) return null;

  return (
    <section className="flex flex-col gap-2" data-guide="skill-invocation-preference">
      <SegmentedPreference
        label={t("user_settings.chat_preferences.skills.label")}
        description={t(
          `user_settings.chat_preferences.skills.options.${mode}.description`,
        )}
        options={SKILL_MODE_OPTIONS.map((value) => ({
          value,
          label: t(`user_settings.chat_preferences.skills.options.${value}.label`),
        }))}
        value={mode}
        onChange={(value) => dispatch(setSkillInvocationMode(value))}
      />
    </section>
  );
}

export function RenderingPreferences() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const renderTypst = useSelector(selectRenderTypst);
  const renderLatex = useSelector(selectRenderLatex);
  const renderGraphviz = useSelector(selectRenderGraphviz);
  const renderVega = useSelector(selectRenderVega);
  const renderChartjs = useSelector(selectRenderChartjs);
  const collapseReasoningWhileStreaming = useSelector(
    selectCollapseReasoningWhileStreaming,
  );

  return (
    <section className="flex flex-col gap-2">
      <h3 className="px-2 text-sm font-medium text-base-content">
        {t("user_settings.chat_preferences.rendering.label")}
      </h3>
      <div
        data-guide="reasoning-streaming-preference"
        data-settings-anchor="reasoning-streaming"
      >
        <ProfilePreferenceSwitch
          label={t(
            "user_settings.chat_preferences.reasoning_streaming.label",
          )}
          description={t(
            "user_settings.chat_preferences.reasoning_streaming.description",
          )}
          checked={collapseReasoningWhileStreaming}
          onChange={(checked) =>
            dispatch(setCollapseReasoningWhileStreaming(checked))
          }
        />
      </div>
      <div data-settings-anchor="render-typst">
        <ProfilePreferenceSwitch
          label={t("user_settings.chat_preferences.typst.label")}
          description={t("user_settings.chat_preferences.typst.description")}
          checked={renderTypst}
          onChange={(checked) => dispatch(setRenderTypst(checked))}
        />
      </div>
      <div data-settings-anchor="render-latex">
        <ProfilePreferenceSwitch
          label={t("user_settings.chat_preferences.latex.label")}
          description={t("user_settings.chat_preferences.latex.description")}
          checked={renderLatex}
          onChange={(checked) => dispatch(setRenderLatex(checked))}
        />
      </div>
      <div data-settings-anchor="render-graphviz">
        <ProfilePreferenceSwitch
          label={t("user_settings.chat_preferences.graphviz.label")}
          description={t("user_settings.chat_preferences.graphviz.description")}
          checked={renderGraphviz}
          onChange={(checked) => dispatch(setRenderGraphviz(checked))}
        />
      </div>
      <div data-settings-anchor="render-vega">
        <ProfilePreferenceSwitch
          label={t("user_settings.chat_preferences.vega.label")}
          description={t("user_settings.chat_preferences.vega.description")}
          checked={renderVega}
          onChange={(checked) => dispatch(setRenderVega(checked))}
        />
      </div>
      <div data-settings-anchor="render-chartjs">
        <ProfilePreferenceSwitch
          label={t("user_settings.chat_preferences.chartjs.label")}
          description={t("user_settings.chat_preferences.chartjs.description")}
          checked={renderChartjs}
          onChange={(checked) => dispatch(setRenderChartjs(checked))}
        />
      </div>
      <HtmlRenderPreference />
    </section>
  );
}
