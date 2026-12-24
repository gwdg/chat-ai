import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { Loader2, RefreshCw } from "lucide-react";

import BaseModal from "../BaseModal";
import {
  selectGlobalMcpServers,
  updateMcpServer,
} from "../../Redux/reducers/userSettingsReducer";
import { listMcpServerTools, normalizeSiteRules } from "../../agent/mcp";
import { isBrowserExtensionMcpUrl } from "../../agent/chromeExtensionMcp";

const DEFAULT_EXISTING = "ask";
const DEFAULT_SELF_CREATED = "allow";

function defaultExistingPolicy() {
  return DEFAULT_EXISTING;
}

function cleanPolicies(policies) {
  const entries = Object.entries(policies).filter(([, policy]) =>
    ["ask", "allow", "never"].includes(policy),
  );
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export default function BrowserExtensionDetailsModal({
  isOpen,
  onClose,
  server,
}) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const servers = useSelector(selectGlobalMcpServers) ?? [];
  const resolved =
    server ||
    servers.find((item) => item?.url && isBrowserExtensionMcpUrl(item.url));
  const [existingPolicies, setExistingPolicies] = useState({});
  const [selfCreatedPolicies, setSelfCreatedPolicies] = useState({});
  const [blockedText, setBlockedText] = useState("");
  const [alwaysAskText, setAlwaysAskText] = useState("");
  const [tools, setTools] = useState([]);
  const [toolsLoading, setToolsLoading] = useState(false);
  const [toolsError, setToolsError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadTools = async () => {
    if (!resolved?.url || toolsLoading) return;
    setToolsLoading(true);
    setToolsError("");
    try {
      const list = await listMcpServerTools({
        url: resolved.url,
        enabled: true,
      });
      setTools(list);
    } catch (error) {
      setToolsError(
        t("mcp.load_tools_failed", {
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    } finally {
      setToolsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !resolved) return;
    setExistingPolicies({ ...(resolved.existingToolPolicies ?? {}) });
    setSelfCreatedPolicies({ ...(resolved.selfCreatedToolPolicies ?? {}) });
    setBlockedText((resolved.blockedSites ?? []).join("\n"));
    setAlwaysAskText((resolved.alwaysAskSites ?? []).join("\n"));
    setTools([]);
    setToolsError("");
    void loadTools();
    // Only reset the draft when the dialog opens for a configured extension entry.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, resolved?.id]);

  if (!resolved) return null;

  const setPolicy = (setter, toolName, value) => {
    setter((current) => ({ ...current, [toolName]: value }));
  };

  const save = () => {
    if (saving) return;
    setSaving(true);
    dispatch(
      updateMcpServer({
        id: resolved.id,
        patch: {
          trusted: undefined,
          toolPolicies: undefined,
          existingPages: undefined,
          selfCreatedPages: undefined,
          existingToolPolicies: cleanPolicies(existingPolicies),
          selfCreatedToolPolicies: cleanPolicies(selfCreatedPolicies),
          blockedSites: normalizeSiteRules(
            blockedText.split(/[\n,]+/).map((item) => item.trim()),
          ),
          alwaysAskSites: normalizeSiteRules(
            alwaysAskText.split(/[\n,]+/).map((item) => item.trim()),
          ),
        },
      }),
    );
    setSaving(false);
    onClose();
  };

  // browser_status only reports whether the extension is connected; it never
  // touches a tab and is always allowed, so it is not configurable here.
  const toolNames = [
    ...tools.map((tool) => tool.name),
    ...Object.keys(existingPolicies).filter(
      (name) => !tools.some((tool) => tool.name === name),
    ),
    ...Object.keys(selfCreatedPolicies).filter(
      (name) =>
        !tools.some((tool) => tool.name === name) &&
        !Object.prototype.hasOwnProperty.call(existingPolicies, name),
    ),
  ].filter((name) => name !== "browser_status");
  const toolDetails = new Map(tools.map((tool) => [tool.name, tool]));

  const permissionSelect = (value, onChange, label) => (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={label}
      className="select select-bordered select-sm w-full"
    >
      <option value="ask">{t("browser_extension.permission_ask")}</option>
      <option value="allow">{t("browser_extension.permission_allow")}</option>
      <option value="never">{t("browser_extension.permission_never")}</option>
    </select>
  );

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="browser_extension.details_title"
      maxWidth="max-w-2xl"
      fullScreenOnCompact
      contentClassName="min-h-0 p-0"
    >
      <div className="flex max-h-[min(82vh,760px)] min-h-0 flex-col gap-3 overflow-y-auto p-5 pt-0 text-sm">
        <p className="text-xs leading-relaxed text-base-content/70">
          {t("browser_extension.details_hint")}
        </p>

        <div className="rounded-xl border border-base-300 bg-base-200/40 p-3">
          <p className="text-xs font-medium">
            {t("browser_extension.site_rules_title")}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-base-content/55">
            {t("browser_extension.site_rules_hint")}
          </p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium">
                {t("browser_extension.blocked_sites_label")}
              </span>
              <textarea
                value={blockedText}
                onChange={(event) => setBlockedText(event.target.value)}
                rows={3}
                placeholder="bank.example.com"
                className="textarea textarea-bordered textarea-sm w-full font-mono text-xs"
                data-guide="browser-extension-blocked-sites"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium">
                {t("browser_extension.always_ask_sites_label")}
              </span>
              <textarea
                value={alwaysAskText}
                onChange={(event) => setAlwaysAskText(event.target.value)}
                rows={3}
                placeholder="intranet.example.org"
                className="textarea textarea-bordered textarea-sm w-full font-mono text-xs"
                data-guide="browser-extension-always-ask-sites"
              />
            </label>
          </div>
        </div>

        <div className="rounded-xl border border-base-300 p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium">
                {t("mcp.tool_permissions_title")}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-base-content/55">
                {t("browser_extension.permissions_hint")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadTools()}
              disabled={toolsLoading || saving}
              className="btn btn-xs shrink-0 gap-1"
              data-guide="browser-extension-load-tools"
            >
              {toolsLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              {toolsLoading
                ? t("mcp.load_tools_loading")
                : t("mcp.load_tools")}
            </button>
          </div>
          {toolsError && (
            <p className="mt-2 text-[11px] text-error">{toolsError}</p>
          )}
          {toolNames.length > 0 ? (
            <div className="mt-2 max-h-72 overflow-y-auto rounded-lg border border-base-300 bg-base-100">
              <div className="grid grid-cols-[minmax(0,1fr)_8rem_8rem] items-center gap-x-2 border-b border-base-300 bg-base-200/50 px-2.5 py-1.5 text-[11px] font-medium text-base-content/70">
                <span>{t("browser_extension.column_action")}</span>
                <span title={t("browser_extension.existing_pages_hint")}>
                  {t("browser_extension.existing_pages_label")}
                </span>
                <span title={t("browser_extension.self_created_hint")}>
                  {t("browser_extension.self_created_label")}
                </span>
              </div>
              <div className="divide-y divide-base-300">
                {toolNames.map((name) => {
                  const details = toolDetails.get(name);
                  const existing = existingPolicies[name] ?? defaultExistingPolicy(name);
                  const selfCreated =
                    selfCreatedPolicies[name] ?? DEFAULT_SELF_CREATED;
                  return (
                    <div
                      key={name}
                      className="grid grid-cols-[minmax(0,1fr)_8rem_8rem] items-center gap-x-2 px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <span className="break-all font-mono text-xs font-medium">
                          {name}
                        </span>
                        {details?.description && (
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-base-content/55">
                            {details.description}
                          </p>
                        )}
                      </div>
                      {permissionSelect(
                        existing,
                        (value) => setPolicy(setExistingPolicies, name, value),
                        `${name}: ${t("browser_extension.existing_pages_label")}`,
                      )}
                      {permissionSelect(
                        selfCreated,
                        (value) =>
                          setPolicy(setSelfCreatedPolicies, name, value),
                        `${name}: ${t("browser_extension.self_created_label")}`,
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[11px] text-base-content/55">
              {t("mcp.tool_permissions_empty")}
            </p>
          )}
        </div>

        <div className="mt-1 flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="btn btn-accent"
            onClick={save}
            disabled={saving}
          >
            {t("common.save")}
          </button>
        </div>
      </div>
    </BaseModal>
  );
}
