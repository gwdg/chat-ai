import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  ChevronDown,
  ExternalLink,
  Loader2,
  LogIn,
  Plus,
  RefreshCw,
  Search,
  Server,
  TriangleAlert,
} from "lucide-react";

import { useMcpServerCatalog } from "../../hooks/useMcpServerCatalog";
import { isMcpOAuthConnected } from "../../agent/mcpOAuth";
import {
  getCatalogDescription,
  getCatalogNote,
  isCatalogEntryAdded,
  MCP_CATALOG_AUTH_KINDS,
  MCP_CATALOG_CATEGORIES,
  MCP_CATALOG_SOURCE_URL,
} from "../../utils/mcpCatalog";

const AUTH_META = {
  none: {
    labelKey: "mcp.catalog_auth_none",
    hintKey: "mcp.catalog_auth_none_hint",
  },
  "api-key": {
    labelKey: "mcp.catalog_auth_api_key",
    hintKey: "mcp.catalog_auth_api_key_hint",
  },
  token: {
    labelKey: "mcp.catalog_auth_token",
    hintKey: "mcp.catalog_auth_token_hint",
  },
  oauth: {
    labelKey: "mcp.catalog_auth_oauth",
    hintKey: "mcp.catalog_auth_oauth_hint",
  },
};

const CATEGORY_FILTERS = [
  { id: "all", labelKey: "mcp.catalog_filter_all" },
  ...MCP_CATALOG_CATEGORIES.map((category) => ({
    id: category,
    labelKey: `mcp.catalog_filter_${category}`,
  })),
];

const AUTH_FILTERS = [
  { id: "all", labelKey: "mcp.catalog_auth_filter_all" },
  { id: "none", labelKey: "mcp.catalog_auth_filter_none" },
  { id: "api-key", labelKey: "mcp.catalog_auth_filter_api_key" },
  { id: "token", labelKey: "mcp.catalog_auth_filter_token" },
  { id: "oauth", labelKey: "mcp.catalog_auth_filter_oauth" },
];

const AUTH_FILTER_STORAGE_KEY = "chatai:mcp-catalog-auth-filter";

function CatalogRow({
  entry,
  language,
  configured,
  onAdd,
  onPrefill,
  onSignIn,
}) {
  const { t } = useTranslation();
  const added = isCatalogEntryAdded(configured, entry);
  const connected = entry.auth === "oauth" && isMcpOAuthConnected(entry.url);
  const description = getCatalogDescription(entry, language);
  const note = getCatalogNote(entry, "authNote", language);
  const host = (() => {
    try {
      return new URL(entry.url).host;
    } catch {
      return entry.url;
    }
  })();

  let action = null;
  if (entry.auth === "oauth") {
    if (added && connected) {
      action = (
        <span className="badge badge-success badge-sm shrink-0 gap-1">
          <Check className="h-3 w-3" />
          {t("mcp.catalog_signed_in")}
        </span>
      );
    } else {
      action = (
        <button
          type="button"
          data-guide="mcp-oauth-connect"
          onClick={() => (added ? onSignIn(entry) : onAdd(entry))}
          className="btn btn-accent btn-xs shrink-0 gap-1"
          title={t("mcp.catalog_oauth_action_hint")}
        >
          <LogIn className="h-3 w-3" />
          {added ? t("mcp.catalog_sign_in") : t("mcp.catalog_add_oauth")}
        </button>
      );
    }
  } else if (added) {
    action = (
      <span className="badge badge-success badge-sm shrink-0 gap-1">
        <Check className="h-3 w-3" />
        {t("mcp.catalog_added")}
      </span>
    );
  } else {
    const prefills = entry.auth !== "none";
    action = (
      <button
        type="button"
        data-guide="mcp-catalog-add"
        onClick={() => (prefills ? onPrefill(entry) : onAdd(entry))}
        className="btn btn-accent btn-xs shrink-0 gap-1"
        title={
          prefills ? t("mcp.catalog_use_hint") : t("mcp.catalog_add_hint")
        }
      >
        <Plus className="h-3 w-3" />
        {prefills ? t("mcp.catalog_use") : t("mcp.catalog_add")}
      </button>
    );
  }

  return (
    <li className="flex items-start gap-2 rounded-xl border border-base-300/70 bg-base-100 p-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-base-200 text-base-content/55">
        <Server className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-xs font-semibold">{entry.name}</span>
          {entry.verified && (
            <span className="text-[10px] text-base-content/30">
              {t("mcp.catalog_verified", { date: entry.verified })}
            </span>
          )}
          <TriangleAlert
            className="h-3 w-3 shrink-0 text-warning"
            aria-label={t("mcp.catalog_external")}
            title={t("mcp.catalog_external_hint")}
          />
        </div>
        {description && (
          <p className="mt-0.5 text-[11px] leading-snug text-base-content/65">
            {description}
          </p>
        )}
        {note && (
          <p className="mt-1 text-[10px] leading-snug text-base-content/45">
            {note}
          </p>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-base-content/45">
          <span className="truncate">{host}</span>
          {entry.homepage && (
            <a
              href={entry.homepage}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 text-accent hover:underline"
            >
              {t("mcp.catalog_website")}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          )}
          {entry.authUrl && (
            <a
              href={entry.authUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 text-accent hover:underline"
            >
              {t("mcp.catalog_get_key")}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          )}
        </div>
      </div>
      <div className="self-center">{action}</div>
    </li>
  );
}

export default function McpCatalogSection({
  configured = [],
  onAdd,
  onPrefill,
  onSignIn,
  defaultOpen = true,
}) {
  const { t, i18n } = useTranslation();
  const language = i18n.language || "en";
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [authFilter, setAuthFilter] = useState(() => {
    try {
      const stored = sessionStorage.getItem(AUTH_FILTER_STORAGE_KEY);
      return AUTH_FILTERS.some((filter) => filter.id === stored) ? stored : "all";
    } catch {
      return "all";
    }
  });
  const { servers, loading, error, partial, reload } = useMcpServerCatalog();

  useEffect(() => {
    try {
      sessionStorage.setItem(AUTH_FILTER_STORAGE_KEY, authFilter);
    } catch {
      // Session storage can be unavailable.
    }
  }, [authFilter]);

  // isMcpOAuthConnected reads localStorage; the event tells the rows when a sign-in
  // finished or a sign-out removed the tokens.
  const [, setOauthTick] = useState(0);
  useEffect(() => {
    const onChange = () => setOauthTick((value) => value + 1);
    window.addEventListener("chatai:mcp-oauth-changed", onChange);
    return () => window.removeEventListener("chatai:mcp-oauth-changed", onChange);
  }, []);

  const authCounts = useMemo(() => {
    const counts = { all: servers.length };
    for (const entry of servers) {
      counts[entry.auth] = (counts[entry.auth] || 0) + 1;
    }
    return counts;
  }, [servers]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return servers.filter((entry) => {
      if (authFilter !== "all" && entry.auth !== authFilter) return false;
      if (category !== "all" && !entry.categories.includes(category)) return false;
      if (!needle) return true;
      const haystack = [
        entry.name,
        entry.url,
        getCatalogDescription(entry, language),
        getCatalogNote(entry, "authNote", language),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [servers, authFilter, category, query, language]);

  const groups = useMemo(
    () =>
      MCP_CATALOG_AUTH_KINDS.map((auth) => ({
        auth,
        entries: visible.filter((entry) => entry.auth === auth),
      })).filter((group) => group.entries.length > 0),
    [visible],
  );

  return (
    <section
      data-guide="mcp-catalog"
      className="rounded-xl border border-base-300 bg-base-200/40 p-3"
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-1.5 text-left"
        aria-expanded={open}
      >
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${
            open ? "" : "-rotate-90"
          }`}
        />
        <span className="text-xs font-semibold">{t("mcp.catalog_title")}</span>
        {servers.length > 0 && (
          <span className="badge badge-sm tabular-nums">{servers.length}</span>
        )}
        <TriangleAlert className="h-3.5 w-3.5 text-warning" />
        <span className="ml-auto hidden text-[10px] text-base-content/45 sm:inline">
          {t("mcp.catalog_toggle_hint")}
        </span>
      </button>

      {open && (
        <div className="mt-2">
          <div className="flex gap-2 rounded-xl border border-warning/40 bg-warning/10 p-2.5 text-[11px] leading-snug text-base-content/75">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            <p>{t("mcp.catalog_warning")}</p>
          </div>

          {loading ? (
            <div className="mt-3 flex items-center gap-2 text-[11px] text-base-content/55">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t("mcp.catalog_loading")}
            </div>
          ) : error ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-base-content/60">
              <span>{t("mcp.catalog_error")}</span>
              <button type="button" onClick={reload} className="btn btn-xs">
                <RefreshCw className="h-3 w-3" />
                {t("mcp.catalog_retry")}
              </button>
            </div>
          ) : servers.length === 0 ? (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-base-content/60">
              <span>{t("mcp.catalog_no_servers")}</span>
              <button type="button" onClick={reload} className="btn btn-xs">
                <RefreshCw className="h-3 w-3" />
                {t("mcp.catalog_retry")}
              </button>
            </div>
          ) : (
            <>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <span className="mr-1 text-[10px] font-semibold uppercase tracking-wide text-base-content/45">
                  {t("mcp.catalog_show")}
                </span>
                {AUTH_FILTERS.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setAuthFilter(filter.id)}
                    aria-pressed={authFilter === filter.id}
                    aria-label={t(filter.labelKey)}
                    className={`btn btn-xs ${
                      authFilter === filter.id ? "btn-accent" : "btn-ghost"
                    }`}
                  >
                    {t(filter.labelKey)}
                    <span className="tabular-nums text-base-content/40">
                      {authCounts[filter.id] ?? 0}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {CATEGORY_FILTERS.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setCategory(filter.id)}
                    aria-pressed={category === filter.id}
                    className={`btn btn-xs ${
                      category === filter.id ? "btn-accent" : "btn-ghost"
                    }`}
                  >
                    {t(filter.labelKey)}
                  </button>
                ))}
                <div className="relative ml-auto min-w-40 flex-1 sm:max-w-56">
                  <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-base-content/40" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t("mcp.catalog_search")}
                    aria-label={t("mcp.catalog_search")}
                    className="input input-bordered input-xs w-full pl-7"
                  />
                </div>
                <button
                  type="button"
                  onClick={reload}
                  className="btn btn-ghost btn-xs gap-1"
                  title={t("mcp.catalog_reload")}
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              </div>

              {partial && (
                <p className="mt-2 text-[10px] text-warning">
                  {t("mcp.catalog_partial")}
                </p>
              )}

              {groups.length === 0 ? (
                <p className="mt-3 text-[11px] text-base-content/55">
                  {t("mcp.catalog_empty")}
                </p>
              ) : (
                <div className="mt-2 max-h-[26rem] space-y-2 overflow-y-auto pr-1">
                  {groups.map((group) => {
                    const meta = AUTH_META[group.auth];
                    return (
                      <div key={group.auth}>
                        <div className="flex flex-wrap items-baseline gap-1.5 px-1 py-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wide text-base-content/55">
                            {t(meta.labelKey)}
                          </span>
                          <span className="text-[10px] text-base-content/40">
                            {t(meta.hintKey)}
                          </span>
                        </div>
                        <ul className="space-y-1">
                          {group.entries.map((entry) => (
                            <CatalogRow
                              key={entry.id}
                              entry={entry}
                              language={language}
                              configured={configured}
                              onAdd={onAdd}
                              onPrefill={onPrefill}
                              onSignIn={onSignIn}
                            />
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-base-content/40">
                <a
                  href={MCP_CATALOG_SOURCE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-accent hover:underline"
                >
                  {t("mcp.catalog_source")}
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
                <span>{t("mcp.catalog_source_hint")}</span>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
