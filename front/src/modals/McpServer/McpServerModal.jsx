import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import {
  FlaskConical,
  Loader2,
  LogIn,
  LogOut,
  Radar,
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
import { normalizeMcpUrl, testMcpServer } from "../../agent/mcp";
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
  runMcpOAuth,
} from "../../agent/mcpOAuth";

export default function McpServerModal({ isOpen, onClose, server }) {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const { notifySuccess, notifyError } = useToast();
  const globalServers = useSelector(selectGlobalMcpServers) ?? [];
  const [name, setName] = useState(server?.name ?? "");
  const [url, setUrl] = useState(server?.url ?? "");
  const [authorization, setAuthorization] = useState(
    server?.headers?.Authorization ?? "",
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

  const oauthConnected = isMcpOAuthConnected(url);

  const headers = authorization
    ? { ...(server?.headers ?? {}), Authorization: authorization }
    : Object.fromEntries(
        Object.entries(server?.headers ?? {}).filter(
          ([key]) => key !== "Authorization",
        ),
      );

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
    const patch = {
      name: name.trim() || undefined,
      url: url.trim(),
      authMode: oauthMode ? "oauth" : undefined,
      ...(oauthMode
        ? { headers: undefined }
        : Object.keys(headers).length
          ? { headers }
          : { headers: undefined }),
    };

    setSaving(true);
    try {
      // An OAuth server is only added after the sign-in succeeded. A cancelled
      // or failed flow leaves the dialog and the global list untouched.
      if (oauthMode && !oauthConnected) {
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
    if (oauthMode && !isMcpOAuthConnected(url)) {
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
        authMode: oauthMode ? "oauth" : undefined,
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
      <label className="flex items-center justify-between gap-3 rounded-xl border border-base-300 px-3 py-2">
        <span className="min-w-0">
          <span className="block text-xs font-medium">
            {t("mcp.oauth_toggle")}
          </span>
          <span className="block text-[11px] leading-snug text-base-content/55">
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
      {oauthMode ? (
        <div className="rounded-xl border border-base-300 bg-base-100 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium">
                {oauthConnected
                  ? t("mcp.oauth_state_connected")
                  : t("mcp.oauth_state_signed_out")}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-base-content/55">
                {t("mcp.oauth_state_hint")}
              </p>
              {saving && (
                <p className="mt-0.5 text-[11px] text-base-content/55">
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
                  oauthConnected
                    ? signOut
                    : () =>
                        void runMcpOAuth(
                          {
                            name: name.trim() || undefined,
                            url,
                            authMode: "oauth",
                          },
                          { notifySuccess, notifyError },
                        ).catch(() => {})
                }
                className={`btn btn-sm shrink-0 ${
                  oauthConnected ? "btn-ghost" : "btn-accent"
                }`}
              >
                {oauthConnected ? (
                  <LogOut className="h-4 w-4" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                {oauthConnected
                  ? t("mcp.oauth_sign_out")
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
              <span className="text-[10px] text-base-content/50">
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
          </label>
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
    >
      {showTabs ? (
        <div className="flex flex-col gap-3 pb-2 text-sm">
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
                view === "catalog" ? "tab-active text-accent!" : ""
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
                view === "manual" ? "tab-active text-accent!" : ""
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
        </div>
      ) : (
        <div className="pb-2 text-sm">{manualForm}</div>
      )}
    </BaseModal>
  );
}
