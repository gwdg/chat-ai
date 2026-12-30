import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import {
  FlaskConical,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Radar,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

import BaseModal from "../BaseModal";
import McpCatalogSection from "./McpCatalogSection";
import { newId } from "../../db";
import {
  addMcpServer,
  removeMcpServer,
  selectGlobalMcpServers,
  updateMcpServer,
} from "../../Redux/reducers/userSettingsReducer";
import {
  getMcpTransportSecurity,
  listMcpServerTools,
  normalizeMcpAuthorization,
  normalizeMcpHeaders,
  normalizeMcpUrl,
  testMcpServer,
} from "../../agent/mcp";
import McpTransportIndicator from "../../components/Others/McpTransportIndicator";
import {
  LOCAL_MCP_SCAN_FIRST_PORT,
  LOCAL_MCP_SCAN_LAST_PORT,
  scanLocalMcpServers,
} from "../../agent/mcpScan";
import { useToast } from "../../hooks/useToast";
import { isFeatureEnabled } from "../../config/deployment";
import { isBrandExternalAllowed } from "../../config/brandPolicy";
import { getCatalogNote } from "../../utils/mcpCatalog";
import {
  clearMcpOAuth,
  inspectMcpOAuth,
  isMcpOAuthConnected,
  mcpOAuthStatus,
  runMcpOAuth,
} from "../../agent/mcpOAuth";
import { usePanelLayout } from "../../hooks/usePanelLayout";
import { isChromeExtensionMcpUrl } from "../../agent/chromeExtensionMcp";

export default function McpServerModal({ isOpen, onClose, server }) {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const { isCompact } = usePanelLayout();
  const { notifySuccess, notifyError } = useToast();
  const globalServers = useSelector(selectGlobalMcpServers) ?? [];
  const [name, setName] = useState(server?.name ?? "");
  const [url, setUrl] = useState(server?.url ?? "");
  const [authorization, setAuthorization] = useState(
    normalizeMcpAuthorization(server?.headers?.Authorization ?? ""),
  );
  const [testing, setTesting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(null);
  const [catalogHint, setCatalogHint] = useState(null);
  const [oauthMode, setOauthMode] = useState(server?.authMode === "oauth");
  const [oauthProvider, setOauthProvider] = useState(null);
  const [oauthProviderError, setOauthProviderError] = useState(null);
  const [oauthProviderLoading, setOauthProviderLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [trusted, setTrusted] = useState(server?.trusted === true);
  const [toolPolicies, setToolPolicies] = useState(() => ({
    ...(server?.toolPolicies ?? {}),
  }));
  const [availableTools, setAvailableTools] = useState([]);
  const [toolsLoading, setToolsLoading] = useState(false);
  const [toolsError, setToolsError] = useState("");
  const [toolFilter, setToolFilter] = useState("");
  const [customHeaders, setCustomHeaders] = useState(() =>
    Object.entries(server?.headers ?? {})
      .filter(([key]) => !/^authorization$/i.test(key))
      .map(([key, value]) => ({ key, value: String(value ?? "") })),
  );
  const [view, setView] = useState("catalog");
  const [, setOauthTick] = useState(0);
  const scanController = useRef(null);
  const authInput = useRef(null);
  const catalogOAuthAdds = useRef(new Set());
  const catalogAllowed =
    isFeatureEnabled("mcp_servers") && isBrandExternalAllowed("mcp");

  // Closing the dialog while the ports are still being probed stops the scan.
  useEffect(() => () => scanController.current?.abort(), []);

  // isMcpOAuthConnected reads localStorage; the event tells the dialog when a sign-in
  // finished or a sign-out removed the tokens.
  useEffect(() => {
    const onChange = () => setOauthTick((value) => value + 1);
    window.addEventListener("chatai:mcp-oauth-changed", onChange);
    return () => window.removeEventListener("chatai:mcp-oauth-changed", onChange);
  }, []);

  const oauthStatus = mcpOAuthStatus(url);
  const oauthConnected = oauthStatus.connected;
  const oauthNeedsSignIn = !oauthStatus.connected || oauthStatus.expired;

  const transportSecurity = getMcpTransportSecurity(url);
  const trustAllowed =
    transportSecurity === "https" ||
    transportSecurity === "http-local" ||
    transportSecurity === "extension";
  const extensionTransport =
    transportSecurity === "extension" || isChromeExtensionMcpUrl(url);
  const normalizedAuthorization = normalizeMcpAuthorization(authorization);
  const extraHeaders = Object.fromEntries(
    customHeaders
      .map(({ key, value }) => [key.trim(), value])
      .filter(([key]) => key && !/^authorization$/i.test(key)),
  );
  const headers =
    normalizeMcpHeaders({
      ...extraHeaders,
      ...(normalizedAuthorization
        ? { Authorization: normalizedAuthorization }
        : {}),
    }) ?? {};

  useEffect(() => {
    if (!trustAllowed) setTrusted(false);
  }, [trustAllowed]);

  const toolPermission = (toolName) => {
    const raw =
      toolPolicies[toolName] ??
      (trustAllowed && trusted ? "allow" : "ask");
    return !trustAllowed && raw === "allow" ? "ask" : raw;
  };

  const setToolPermission = (toolName, permission) => {
    setToolPolicies((current) => ({
      ...current,
      [toolName]: permission,
    }));
  };

  const addCustomHeader = () => {
    setCustomHeaders((current) => [...current, { key: "", value: "" }]);
  };

  const updateCustomHeader = (index, patch) => {
    setCustomHeaders((current) =>
      current.map((header, headerIndex) =>
        headerIndex === index ? { ...header, ...patch } : header,
      ),
    );
  };

  const removeCustomHeader = (index) => {
    setCustomHeaders((current) =>
      current.filter((_, headerIndex) => headerIndex !== index),
    );
  };

  const loadTools = async () => {
    if (toolsLoading) return;
    if (!url.trim() || !normalizeMcpUrl(url)) {
      setToolsError(t("settings.mcp_test_invalid_url"));
      return;
    }
    setToolsLoading(true);
    setToolsError("");
    try {
      const tools = await listMcpServerTools({
        url: url.trim(),
        headers,
        authMode: oauthMode ? "oauth" : undefined,
      });
      setAvailableTools(tools);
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

  const checkOAuthProvider = async () => {
    if (!url.trim()) return;
    setOauthProviderLoading(true);
    setOauthProviderError(null);
    try {
      const info = await inspectMcpOAuth({ url });
      setOauthProvider(info);
      if (!info) setOauthProviderError(t("mcp.oauth_provider_not_found"));
    } catch (error) {
      setOauthProvider(null);
      setOauthProviderError(
        t("mcp.oauth_provider_failed", {
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    } finally {
      setOauthProviderLoading(false);
    }
  };

  const save = async () => {
    if (saving) return;
    if (!url.trim()) {
      notifyError(t("settings.mcp_test_invalid_url"));
      return;
    }
    if (!normalizeMcpUrl(url)) {
      notifyError(t("settings.mcp_test_invalid_url"));
      return;
    }
    const cleanedToolPolicies = Object.fromEntries(
      Object.entries(toolPolicies)
        .filter(
          ([, policy]) =>
            policy === "ask" || policy === "allow" || policy === "never",
        )
        .map(([name, policy]) => [
          name,
          !trustAllowed && policy === "allow" ? "ask" : policy,
        ]),
    );
    const patch = {
      name: name.trim() || undefined,
      url: url.trim(),
      authMode: !extensionTransport && oauthMode ? "oauth" : undefined,
      ...(!extensionTransport && oauthMode
        ? { headers: undefined }
        : Object.keys(headers).length
          ? { headers }
          : { headers: undefined }),
      trusted: trustAllowed && trusted ? true : undefined,
      toolPolicies: Object.keys(cleanedToolPolicies).length
        ? cleanedToolPolicies
        : undefined,
    };

    setSaving(true);
    try {
      // An OAuth server is only added after the sign-in succeeded. A cancelled
      // or failed flow leaves the dialog and the global list untouched.
      if (!extensionTransport && oauthMode && !oauthConnected) {
        await runMcpOAuth(
          { name: name.trim() || undefined, url: url.trim(), authMode: "oauth" },
          { notifySuccess, notifyError },
        );
      }
      if (server?.id) {
        if (normalizeMcpUrl(server.url) !== normalizeMcpUrl(url)) {
          clearMcpOAuth(server.url);
        }
        dispatch(updateMcpServer({ id: server.id, patch }));
      } else {
        dispatch(addMcpServer({ id: newId(), ...patch }));
      }
      onClose();
    } catch {
      // runMcpOAuth already reported the failure; keep the dialog open.
    } finally {
      setSaving(false);
    }
  };

  /** A catalog entry without a credential is added in one click. */
  const addCatalogEntry = (entry) => {
    const entryUrl = normalizeMcpUrl(entry?.url);
    if (!entryUrl) return;
    if (
      globalServers.some(
        (configured) => normalizeMcpUrl(configured?.url) === entryUrl,
      )
    ) {
      return;
    }
    const oauth = entry.auth === "oauth";
    const server = {
      id: newId(),
      name: entry.name,
      url: entry.url,
      ...(oauth ? { authMode: "oauth" } : {}),
    };
    if (!oauth) {
      dispatch(addMcpServer(server));
      notifySuccess(t("mcp.catalog_added_toast", { name: entry.name }));
      return;
    }
    // The catalog OAuth row only adds the server once the popup sign-in
    // succeeded; closing or failing the popup changes nothing.
    if (catalogOAuthAdds.current.has(entry.id)) return;
    catalogOAuthAdds.current.add(entry.id);
    void runMcpOAuth(
      { name: entry.name, url: entry.url, authMode: "oauth" },
      { notifySuccess, notifyError },
    )
      .then(() => dispatch(addMcpServer(server)))
      .catch(() => {})
      .finally(() => catalogOAuthAdds.current.delete(entry.id));
  };

  const signInCatalogEntry = (entry) => {
    // A server added before OAuth support has no authMode yet; mark it so later
    // connections attach the tokens instead of treating it as one without an Authorization header.
    const entryUrl = normalizeMcpUrl(entry.url);
    const configured = globalServers.find(
      (server) => normalizeMcpUrl(server?.url) === entryUrl,
    );
    if (configured && configured.authMode !== "oauth") {
      dispatch(
        updateMcpServer({
          id: configured.id,
          patch: { authMode: "oauth", headers: undefined },
        }),
      );
    }
    void runMcpOAuth(
      { name: entry.name, url: entry.url, authMode: "oauth" },
      { notifySuccess, notifyError },
    ).catch(() => {});
  };

  const signOut = () => {
    if (!url.trim()) return;
    clearMcpOAuth(url);
    notifySuccess(t("mcp.oauth_signed_out"));
  };

  const removeCatalogEntry = (entry) => {
    const entryUrl = normalizeMcpUrl(entry?.url);
    if (!entryUrl) return;
    const matches = globalServers.filter(
      (server) => normalizeMcpUrl(server?.url) === entryUrl,
    );
    if (matches.length === 0) return;
    for (const server of matches) {
      clearMcpOAuth(server.url);
      dispatch(removeMcpServer(server.id));
    }
    notifySuccess(t("mcp.catalog_removed_toast", { name: entry.name }));
  };

  /** A credential-gated entry fills the form so the key is saved with it. */
  const prefillCatalogEntry = (entry) => {
    setName(entry.name);
    setUrl(entry.url);
    setAuthorization(entry.authValuePrefix || "");
    setCatalogHint(entry);
    setView("manual");
    const focusAuth = () => {
      const input = authInput.current;
      if (!input) return;
      input.focus();
      // Keep the "Bearer " prefix: a paste appends to it instead of replacing it.
      const end = input.value.length;
      input.setSelectionRange?.(end, end);
    };
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(focusAuth);
    } else {
      focusAuth();
    }
  };

  const test = async () => {
    if (testing) return;
    if (!extensionTransport && oauthMode && !isMcpOAuthConnected(url)) {
      try {
        await runMcpOAuth(
          { name: name.trim() || undefined, url, authMode: "oauth" },
          { notifySuccess, notifyError },
        );
      } catch {
        // The flow already reports its failure through the toast.
      }
      return;
    }
    setTesting(true);
    try {
      const result = await testMcpServer({
        url: url.trim(),
        headers,
        authMode: !extensionTransport && oauthMode ? "oauth" : undefined,
      });
      if (result.name) setName(result.name);
      notifySuccess(
        t("settings.mcp_test_success", {
          name: result.name,
          count: result.toolCount,
        }),
      );
    } catch (error) {
      notifyError(
        t("settings.mcp_test_failed", {
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    } finally {
      setTesting(false);
    }
  };

  const remove = () => {
    if (!server?.id) return;
    clearMcpOAuth(server.url);
    dispatch(removeMcpServer(server.id));
    onClose();
  };

  const cancelScan = () => scanController.current?.abort();

  const scan = async () => {
    if (scanning) return;
    const controller = new AbortController();
    scanController.current = controller;
    const total = LOCAL_MCP_SCAN_LAST_PORT - LOCAL_MCP_SCAN_FIRST_PORT + 1;
    setScanning(true);
    setScanProgress({ scanned: 0, total, found: 0 });
    try {
      // Servers that are already configured stay untouched, also when the scan finds them.
      const known = new Set(
        globalServers
          .filter((item) => item?.url)
          .map((item) => normalizeMcpUrl(item.url))
          .filter(Boolean),
      );
      const ownPort = Number(window.location.port);
      let added = 0;
      const addFound = (entry) => {
        if (entry.port === ownPort) return;
        const entryUrl = normalizeMcpUrl(entry.url);
        if (!entryUrl || known.has(entryUrl)) return;
        known.add(entryUrl);
        dispatch(
          addMcpServer({
            id: newId(),
            name: t("mcp.scan_server_name", { port: entry.port }),
            url: entryUrl,
          }),
        );
        added += 1;
      };
      await scanLocalMcpServers({
        signal: controller.signal,
        onProgress: setScanProgress,
        onFound: addFound,
      });
      if (added) {
        notifySuccess(t("mcp.scan_done", { servers: added }));
      } else if (!controller.signal.aborted) {
        notifyError(t("mcp.scan_empty"), { autoClose: 4000 });
      }
    } catch (error) {
      notifyError(
        t("mcp.scan_failed", {
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    } finally {
      scanController.current = null;
      setScanning(false);
      setScanProgress(null);
    }
  };

  const toolDetails = new Map(availableTools.map((tool) => [tool.name, tool]));
  const query = toolFilter.trim().toLowerCase();
  const toolNames = [
    ...availableTools.map((tool) => tool.name),
    ...Object.keys(toolPolicies).filter(
      (name) => !availableTools.some((tool) => tool.name === name),
    ),
  ].filter((name) => {
    if (!query) return true;
    const details = toolDetails.get(name);
    return [name, details?.title, details?.description]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });

  const manualForm = (
    <div className="flex min-w-0 flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-base-content/70">
          {t("mcp.name_label")}
        </span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("mcp.name_placeholder")}
          className="input input-bordered w-full"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-base-content/70">
          {t("mcp.url_label")}
        </span>
        <input
          data-guide="mcp-input"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            if (catalogHint) setCatalogHint(null);
            setOauthProvider(null);
            setOauthProviderError(null);
          }}
          placeholder={t("settings.placeholder_mcp_url")}
          className="input input-bordered w-full"
        />
      </label>
      {transportSecurity !== "none" && (
        <div
          data-guide="mcp-transport-status"
          className={`-mt-1 flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug ${
            transportSecurity === "http-insecure"
              ? "border-warning/40 bg-warning/10 text-warning"
              : transportSecurity === "https" ||
                  transportSecurity === "extension"
                ? "border-success/30 bg-success/10 text-success"
                : "border-base-300 bg-base-200/40 text-base-content/60"
          }`}
        >
          <McpTransportIndicator url={url} size={13} className="mt-0.5" />
          <span>
            {transportSecurity === "extension"
              ? t("mcp.transport_extension_hint")
              : transportSecurity === "https"
                ? t("mcp.transport_https_hint")
                : transportSecurity === "http-insecure"
                  ? t("mcp.transport_http_insecure_hint")
                  : t("mcp.transport_http_local")}
          </span>
        </div>
      )}
      {!extensionTransport && (
      <label className="flex items-center justify-between gap-3 rounded-xl border border-base-300 px-3 py-2">
        <span className="min-w-0">
          <span className="block text-xs font-medium">
            {t("mcp.oauth_toggle")}
          </span>
          <span className="block text-[11px] leading-snug text-base-content/70">
            {t("mcp.oauth_toggle_hint")}
          </span>
        </span>
        <input
          type="checkbox"
          className="toggle toggle-sm shrink-0"
          checked={oauthMode}
          onChange={(event) => {
            const checked = event.target.checked;
            setOauthMode(checked);
            setCatalogHint(null);
            setOauthProvider(null);
            setOauthProviderError(null);
            if (checked && url.trim()) void checkOAuthProvider();
          }}
          data-guide="mcp-oauth-toggle"
        />
      </label>
      )}
      {extensionTransport ? null : oauthMode ? (
        <div className="rounded-xl border border-base-300 bg-base-100 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium" data-guide="mcp-oauth-status">
                {oauthConnected
                  ? oauthStatus.expired
                    ? t("mcp.oauth_state_expired")
                    : t("mcp.oauth_state_connected")
                  : t("mcp.oauth_state_signed_out")}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-base-content/70">
                {oauthStatus.expiresAt
                  ? t("mcp.oauth_expires_at", {
                      date: new Date(oauthStatus.expiresAt).toLocaleString(
                        i18n.language,
                      ),
                    })
                  : t("mcp.oauth_state_hint")}
              </p>
              {saving && (
                <p className="mt-0.5 text-[11px] text-base-content/70">
                  {t("mcp.oauth_pending")}
                </p>
              )}
            </div>
            {url.trim() && (
              <button
                type="button"
                data-guide="mcp-oauth-connect"
                disabled={saving}
                onClick={
                  oauthNeedsSignIn
                    ? () =>
                        void runMcpOAuth(
                          {
                            name: name.trim() || undefined,
                            url,
                            authMode: "oauth",
                          },
                          { notifySuccess, notifyError },
                        ).catch(() => {})
                    : signOut
                }
                className={`btn btn-sm shrink-0 ${
                  oauthNeedsSignIn ? "btn-accent" : "btn-ghost"
                }`}
              >
                {oauthNeedsSignIn ? (
                  <LogIn className="h-4 w-4" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                {oauthConnected && !oauthStatus.expired
                  ? t("mcp.oauth_sign_out")
                  : oauthStatus.expired
                    ? t("mcp.oauth_sign_in_again")
                    : t("mcp.oauth_sign_in")}
              </button>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={checkOAuthProvider}
              disabled={oauthProviderLoading || saving || !url.trim()}
              className="btn btn-xs gap-1"
            >
              {oauthProviderLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <ShieldCheck className="h-3 w-3" />
              )}
              {t("mcp.oauth_check_provider")}
            </button>
            {oauthProvider && (
              <span className="text-[10px] text-base-content/70">
                {t("mcp.oauth_provider_label", {
                  provider: (() => {
                    try {
                      return new URL(oauthProvider.issuer).host;
                    } catch {
                      return oauthProvider.issuer;
                    }
                  })(),
                })}
              </span>
            )}
          </div>
          {oauthProvider &&
            (oauthProvider.scopes.length > 0 ||
              !oauthProvider.registration) && (
              <div className="mt-2 rounded-lg border border-base-300 p-2 text-[11px] text-base-content/65">
                {oauthProvider.scopes.length > 0 && (
                  <p>
                    {t("mcp.oauth_provider_scopes", {
                      scopes: oauthProvider.scopes.join(", "),
                    })}
                  </p>
                )}
                {!oauthProvider.registration && (
                  <p className="text-warning">
                    {t("mcp.oauth_provider_no_registration")}
                  </p>
                )}
              </div>
            )}
          {oauthProviderError && (
            <p className="mt-2 text-[11px] text-error">
              {oauthProviderError}
            </p>
          )}
        </div>
      ) : (
        <>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-base-content/70">
              {t("mcp.auth_label")}
            </span>
            <input
              ref={authInput}
              type="password"
              autoComplete="off"
              value={authorization}
              onChange={(event) => setAuthorization(event.target.value)}
              placeholder={t("settings.placeholder_mcp_auth")}
              className="input input-bordered w-full"
            />
            <span className="text-[11px] leading-snug text-base-content/70">
              {t("mcp.auth_bearer_hint")}
            </span>
          </label>
          <div className="rounded-xl border border-base-300 p-3" data-guide="mcp-custom-headers">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium">
                  {t("mcp.custom_headers_title")}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-base-content/70">
                  {t("mcp.custom_headers_hint")}
                </p>
              </div>
              <button
                type="button"
                onClick={addCustomHeader}
                className="btn btn-xs shrink-0"
                data-guide="mcp-add-header"
              >
                <Plus className="h-3 w-3" />
                {t("mcp.add_header")}
              </button>
            </div>
            {customHeaders.length > 0 && (
              <div className="mt-2 max-h-40 space-y-2 overflow-y-auto pr-1">
                {customHeaders.map((header, index) => (
                  <div key={index} className="flex items-center gap-1.5">
                    <input
                      value={header.key}
                      onChange={(event) =>
                        updateCustomHeader(index, { key: event.target.value })
                      }
                      placeholder={t("mcp.header_name")}
                      aria-label={t("mcp.header_name")}
                      className="input input-bordered input-sm min-w-0 flex-1"
                    />
                    <input
                      type="password"
                      autoComplete="off"
                      value={header.value}
                      onChange={(event) =>
                        updateCustomHeader(index, { value: event.target.value })
                      }
                      placeholder={t("mcp.header_value")}
                      aria-label={t("mcp.header_value")}
                      className="input input-bordered input-sm min-w-0 flex-[1.4]"
                    />
                    <button
                      type="button"
                      onClick={() => removeCustomHeader(index)}
                      className="btn btn-ghost btn-xs btn-square shrink-0"
                      title={t("mcp.remove_header")}
                      aria-label={t("mcp.remove_header")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {catalogHint && (
            <p className="-mt-1 text-[11px] leading-snug text-base-content/60">
              {getCatalogNote(catalogHint, "authHint", i18n.language) ||
                t("mcp.catalog_key_hint", { name: catalogHint.name })}{" "}
              {catalogHint.authUrl && (
                <a
                  href={catalogHint.authUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent hover:underline"
                >
                  {t("mcp.catalog_get_key")}
                </a>
              )}
            </p>
          )}
        </>
      )}
      <label
        className={`flex items-center justify-between gap-3 rounded-xl border border-base-300 px-3 py-2 ${
          trustAllowed ? "" : "opacity-70"
        }`}
      >
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-xs font-medium">
            <ShieldCheck
              className={`h-3.5 w-3.5 ${
                trustAllowed ? "text-success" : "text-base-content/70"
              }`}
              aria-hidden="true"
            />
            {t("mcp.trusted_label")}
          </span>
          <span className="block text-[11px] leading-snug text-base-content/70">
            {trustAllowed
              ? t("mcp.trusted_hint")
              : t("mcp.trusted_requires_secure")}
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-checked={trustAllowed && trusted}
          aria-label={t("mcp.trusted_label")}
          className="toggle toggle-sm shrink-0"
          checked={trustAllowed && trusted}
          disabled={!trustAllowed}
          onChange={(event) => setTrusted(event.target.checked)}
          data-guide="mcp-trusted"
        />
      </label>

      <div
        className="rounded-xl border border-base-300 p-3"
        data-guide="mcp-tool-permissions"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium">
              {t("mcp.tool_permissions_title")}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-base-content/70">
              {t("mcp.tool_permissions_hint")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadTools()}
            disabled={toolsLoading || saving || !url.trim()}
            className="btn btn-xs shrink-0 gap-1"
            data-guide="mcp-load-tools"
          >
            {toolsLoading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <RefreshCw className="h-3 w-3" />
            )}
            {toolsLoading ? t("mcp.load_tools_loading") : t("mcp.load_tools")}
          </button>
        </div>
        {toolsError && (
          <p className="mt-2 text-[11px] text-error">{toolsError}</p>
        )}
        {availableTools.length > 0 || Object.keys(toolPolicies).length > 0 ? (
          <>
            <input
              value={toolFilter}
              onChange={(event) => setToolFilter(event.target.value)}
              placeholder={t("mcp.tool_filter_placeholder")}
              aria-label={t("mcp.tool_filter_placeholder")}
              className="input input-bordered input-sm mt-2 w-full"
              data-guide="mcp-tool-filter"
            />
            {toolNames.length === 0 ? (
              <p className="mt-2 text-[11px] text-base-content/70">
                {t("mcp.tool_filter_empty")}
              </p>
            ) : (
              <div className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-base-300 bg-base-100">
                <div className="divide-y divide-base-300">
                  {toolNames.map((toolName) => {
                    const details = toolDetails.get(toolName);
                    const permission = toolPermission(toolName);
                    return (
                      <div
                        key={toolName}
                        className="flex flex-col gap-2 px-2.5 py-2 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span className="break-all font-mono text-xs font-medium">
                              {toolName}
                            </span>
                            {details?.title && details.title !== toolName && (
                              <span className="truncate text-[11px] text-base-content/70">
                                {details.title}
                              </span>
                            )}
                          </div>
                          {details?.description && (
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-base-content/70">
                              {details.description}
                            </p>
                          )}
                        </div>
                        <select
                          value={permission}
                          onChange={(event) =>
                            setToolPermission(toolName, event.target.value)
                          }
                          aria-label={`${toolName}: ${t("mcp.tool_permission_label")}`}
                          className="select select-bordered select-sm w-full shrink-0 sm:mt-0.5 sm:w-32"
                          data-guide="mcp-tool-permission"
                        >
                          <option value="ask">{t("mcp.confirm_required")}</option>
                          <option value="allow" disabled={!trustAllowed}>
                            {t("mcp.confirm_auto")}
                          </option>
                          <option value="never">{t("mcp.tool_never")}</option>
                        </select>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="mt-2 text-[11px] text-base-content/70">
            {t("mcp.tool_permissions_empty")}
          </p>
        )}
      </div>

      {!server?.id && (
        <details
          data-guide="mcp-scan"
          className="rounded-xl border border-base-300"
        >
          <summary className="cursor-pointer px-3 py-2 text-xs font-semibold">
            {t("mcp.scan_title")}
          </summary>
          <div className="border-t border-base-300 p-3">
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 text-[11px] leading-snug text-base-content/60">
                {t("mcp.scan_hint")}
              </p>
              <button
                type="button"
                onClick={scanning ? cancelScan : scan}
                className="btn btn-sm shrink-0"
              >
                {scanning ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Radar className="h-4 w-4" />
                )}
                {scanning ? t("mcp.scan_cancel") : t("mcp.scan_action")}
              </button>
            </div>
            {scanning && scanProgress && (
              <div className="mt-2">
                <progress
                  className="progress progress-accent w-full"
                  value={scanProgress.scanned}
                  max={scanProgress.total || 1}
                />
                <p className="mt-1 text-[11px] text-base-content/60">
                  {t("mcp.scan_progress", {
                    scanned: scanProgress.scanned,
                    total: scanProgress.total,
                    found: scanProgress.found,
                  })}
                </p>
              </div>
            )}
          </div>
        </details>
      )}
      <div className="mt-1 flex flex-wrap justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={test}
            disabled={testing || saving || !url.trim()}
            className="btn btn-sm"
          >
            {testing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FlaskConical className="h-4 w-4" />
            )}
            {t("mcp.test")}
          </button>
          {server?.id && (
            <button
              type="button"
              onClick={remove}
              className="btn btn-sm btn-error"
            >
              <Trash2 className="h-4 w-4" />
              {t("mcp.remove")}
            </button>
          )}
        </div>
        <div className="flex gap-2">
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
    </div>
  );

  const addMode = !server?.id;
  const showTabs = addMode && catalogAllowed;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey={server?.id ? "mcp.edit_title" : "mcp.add"}
      maxWidth={showTabs ? "max-w-3xl" : "max-w-md"}
      fullScreenOnCompact
      contentClassName="min-h-0 p-0"
    >
      <div
        className={`flex min-h-0 flex-col ${
          isCompact ? "h-full" : "max-h-[min(82vh,760px)]"
        }`}
      >
        <div
          className={`min-h-0 flex-1 overflow-y-auto ${
            isCompact ? "p-4 pt-0" : "p-5 pt-0"
          } ${showTabs ? "flex flex-col gap-3 pb-3 text-sm" : "pb-2 text-sm"}`}
        >
          {showTabs ? (
            <>
              <div
                role="tablist"
                className="tabs tabs-box tabs-sm grid grid-cols-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "catalog"}
                  data-guide="mcp-tab-public"
                  onClick={() => setView("catalog")}
                  className={`tab h-auto min-w-0 whitespace-normal px-2 py-2 text-center text-xs font-medium leading-tight ${
                    view === "catalog" ? "tab-active text-accent!" : "text-base-content/70!"
                  }`}
                >
                  {t("mcp.tab_public")}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === "manual"}
                  data-guide="mcp-tab-manual"
                  onClick={() => setView("manual")}
                  className={`tab h-auto min-w-0 whitespace-normal px-2 py-2 text-center text-xs font-medium leading-tight ${
                    view === "manual" ? "tab-active text-accent!" : "text-base-content/70!"
                  }`}
                >
                  {t("mcp.tab_manual")}
                </button>
              </div>
              {view === "catalog" ? (
                <>
                  <McpCatalogSection
                    configured={globalServers}
                    onAdd={addCatalogEntry}
                    onPrefill={prefillCatalogEntry}
                    onSignIn={signInCatalogEntry}
                    onRemove={removeCatalogEntry}
                  />
                  <div className="flex justify-end">
                    <button type="button" className="btn" onClick={onClose}>
                      {t("common.close")}
                    </button>
                  </div>
                </>
              ) : (
                <div className="mx-auto w-full max-w-lg">{manualForm}</div>
              )}
            </>
          ) : (
            manualForm
          )}
        </div>
      </div>
    </BaseModal>
  );
}
