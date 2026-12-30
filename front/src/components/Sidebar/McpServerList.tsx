import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import {
  Popover,
  PopoverButton,
  PopoverPanel,
} from "@headlessui/react";
import {
  Add,
  Edit,
  OverflowMenuVertical,
  ServerDns,
  TrashCan,
} from "@carbon/icons-react";
import {
  ChevronDown,
  Info,
  LogIn,
  LogOut,
  TriangleAlert,
} from "lucide-react";

import Tooltip from "../Others/Tooltip";
import McpServerIcon from "../Others/McpServerIcon";
import McpTransportIndicator from "../Others/McpTransportIndicator";
import { SECTION_RHYTHM } from "./sectionSpacing";

import { useModal } from "../../modals/ModalContext";
import { useToast } from "../../hooks/useToast";
import { useExperience } from "../../hooks/useExperience";
import { useDelayedSingleClick } from "../../hooks/useDelayedSingleClick";
import {
  removeMcpServer,
  selectGlobalMcpServers,
  updateMcpServer,
} from "../../Redux/reducers/userSettingsReducer";
import {
  selectCollapsedTopics,
  toggleTopic,
} from "../../Redux/reducers/interfaceSettingsSlice";
import { normalizeMcpUrl, getMcpServerStatus, testMcpServer } from "../../agent/mcp";
import { isBrowserExtensionMcpUrl } from "../../agent/chromeExtensionMcp";
import {
  clearMcpOAuth,
  isMcpOAuthConnected,
  mcpOAuthStatus,
  runMcpOAuth,
} from "../../agent/mcpOAuth";
import type { GlobalMcpServer } from "../../agent/mcp";

type McpListStatus = "unchecked" | "checking" | "ready" | "error";

/** Statuses already learned for these servers, so a working one starts green. */
const seedStatuses = (servers: GlobalMcpServer[]) => {
  const seeded: Record<string, McpListStatus> = {};
  for (const server of servers) {
    const known = getMcpServerStatus(server.url);
    if (known) seeded[server.id] = known;
  }
  return seeded;
};

export default function McpServerList() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { openModal } = useModal();
  const { canManage } = useExperience();
  const canManageServers = canManage("mcp_servers");
  const { notifySuccess, notifyError } = useToast();
  const { schedule, cancel } = useDelayedSingleClick();
  // The browser extension has its own sidebar section.
  const allServers = useSelector(selectGlobalMcpServers) as GlobalMcpServer[];
  const servers = useMemo(
    () =>
      (allServers ?? []).filter(
        (server) => !isBrowserExtensionMcpUrl(server.url),
      ),
    [allServers],
  );
  const collapsedTopicIds = useSelector(selectCollapsedTopics) ?? [];
  const collapsed = collapsedTopicIds.includes("__mcp_servers__");
  const [statuses, setStatuses] = useState<Record<string, McpListStatus>>(() =>
    seedStatuses(servers),
  );
  const [, setOauthTick] = useState(0);

  // isMcpOAuthConnected reads localStorage; the event tells the list when a sign-in
  // finished or a sign-out removed the tokens.
  useEffect(() => {
    const onChange = () => setOauthTick((value) => value + 1);
    window.addEventListener("chatai:mcp-oauth-changed", onChange);
    return () => window.removeEventListener("chatai:mcp-oauth-changed", onChange);
  }, []);

  // A server that worked stays green after the list is re-created, not "not tested" again.
  useEffect(() => {
    setStatuses((current) => {
      const seeded = seedStatuses(servers);
      // A test that is still running keeps its pulsing light.
      for (const server of servers) {
        if (current[server.id] === "checking" && !seeded[server.id]) {
          seeded[server.id] = "checking";
        }
      }
      return seeded;
    });
  }, [servers]);

  useEffect(() => {
    const onStatus = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if ((!detail?.id && !detail?.url) || !detail?.status) return;
      setStatuses((current) => {
        const next = { ...current };
        let changed = false;
        for (const server of servers) {
          // Ids come from the Meta chat, URLs from a test or a connection made by the agent.
          const match = detail.id
            ? server.id === detail.id
            : !!server.url && normalizeMcpUrl(server.url) === detail.url;
          if (match && next[server.id] !== detail.status) {
            next[server.id] = detail.status;
            changed = true;
          }
        }
        return changed ? next : current;
      });
    };
    window.addEventListener("chatai:mcp-status", onStatus);
    return () => window.removeEventListener("chatai:mcp-status", onStatus);
  }, [servers]);

  const edit = (server?: GlobalMcpServer) =>
    openModal("mcpServerEdit", { server });

  const details = (server: GlobalMcpServer) => {
    cancel();
    openModal("mcpServerDetails", { server });
  };

  const test = async (server: GlobalMcpServer) => {
    if (statuses[server.id] === "checking") return;
    setStatuses((current) => ({ ...current, [server.id]: "checking" }));
    try {
      const result = await testMcpServer({
        url: normalizeMcpUrl(server.url),
        headers: server.headers,
        authMode: server.authMode,
        enabled: true,
      });
      setStatuses((current) => ({ ...current, [server.id]: "ready" }));
      notifySuccess(
        t("settings.mcp_test_success", {
          name: result.name,
          count: result.toolCount,
        }),
      );
    } catch (error) {
      if ((error as { code?: string })?.code === "OAUTH_LOGIN_REQUIRED") {
        setStatuses((current) => ({ ...current, [server.id]: "unchecked" }));
        notifyError(t("mcp.oauth_sign_in_first"));
        return;
      }
      setStatuses((current) => ({ ...current, [server.id]: "error" }));
      notifyError(
        t("settings.mcp_test_failed", {
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  };

  // One click tests the server, a double click shows its details: let the second click cancel
  // the test rather than running it twice behind the dialog.
  const testSoon = (server: GlobalMcpServer) => {
    schedule(() => void test(server));
  };

  const oauthStatusFor = (server: GlobalMcpServer) =>
    server.authMode === "oauth" || isMcpOAuthConnected(server.url)
      ? mcpOAuthStatus(server.url)
      : null;

  return (
    <div className={`px-3 ${SECTION_RHYTHM}`}>
      <div className="-mx-2 mb-1 flex min-h-8 items-center gap-1 rounded-lg bg-base-200/70 px-3 py-1">
        <button
          type="button"
          onClick={() => dispatch(toggleTopic("__mcp_servers__"))}
          className="flex min-h-6 min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-md text-left text-[11px] font-semibold uppercase tracking-wide text-base-content/70 transition hover:text-base-content"
          aria-expanded={!collapsed}
        >
          <ChevronDown
            size={12}
            className={`shrink-0 transition-transform ${collapsed ? "-rotate-90" : ""}`}
          />
          <ServerDns size={12} className="shrink-0" />
          <Tooltip text={t("mcp.tooltip")} className="min-w-0 flex-1">
            <span className="block truncate">{t("mcp.section_title")}</span>
          </Tooltip>
        </button>
        <span className="text-[11px] font-normal tabular-nums text-base-content/70">
          {servers.length}
        </span>
        {!canManageServers && (
          <span
            className="rounded-full bg-base-200 px-1.5 py-0.5 text-[10px] font-semibold text-base-content/55"
            title={t("user_settings.experience.read_only_until_advanced")}
          >
            {t("arcanas.role_reader")}
          </span>
        )}
        {canManageServers && (
          <button
            type="button"
            onClick={() => edit()}
            data-guide="mcp-servers-add"
            className="flex h-6 w-6 items-center justify-center rounded-md text-base-content/70 transition hover:bg-base-200 hover:text-accent"
            title={t("mcp.add")}
            aria-label={t("mcp.add")}
          >
            <Add size={15} />
          </button>
        )}
      </div>

      {collapsed ? null : servers.length === 0 ? (
        canManageServers ? (
          <button
            type="button"
            onClick={() => edit()}
            data-guide="mcp-servers-add-empty"
            className="flex w-full items-center gap-1.5 rounded-xl border border-dashed border-base-300 px-3 py-2 text-left text-xs text-base-content/60 transition hover:border-accent/40 hover:bg-base-200/60"
          >
            {t("mcp.add_empty")}
          </button>
        ) : (
          <p className="px-2 py-1 text-xs text-base-content/50">
            {t("mcp.no_servers")}
          </p>
        )
      ) : (
        <div className="space-y-0.5">
          {servers.map((server) => {
            const oauthStatus = oauthStatusFor(server);
            const needsSignIn = Boolean(
              oauthStatus && (!oauthStatus.connected || oauthStatus.expired),
            );
            return (
            <div
              key={server.id}
              data-guide="mcp-server-details"
              onDoubleClick={() => details(server)}
              className={`group flex items-center gap-1 rounded-xl px-2 py-1.5 text-base-content transition hover:bg-base-200 ${
                server.disabled ? "opacity-55" : ""
              }`}
            >
              {(() => {
                const status = statuses[server.id] ?? "unchecked";
                const statusLabel = t(`mcp.status_${status}`);
                const dotClass =
                  status === "ready"
                    ? "bg-success"
                    : status === "checking"
                      ? "bg-base-content/25 animate-pulse"
                      : status === "error"
                        ? "bg-error"
                        : "bg-warning";
                return (
                  <button
                    type="button"
                    onClick={() => void test(server)}
                    onDoubleClick={(event) => event.stopPropagation()}
                    disabled={status === "checking"}
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                    title={statusLabel}
                    aria-label={`${server.name || server.url}: ${statusLabel}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() => testSoon(server)}
                disabled={statuses[server.id] === "checking"}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
                title={t("mcp.test")}
              >
                <McpServerIcon server={server} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1">
                    <span className="min-w-0 truncate text-xs font-medium">
                      {server.name || server.url}
                    </span>
                    <McpTransportIndicator server={server} size={11} />
                  </span>
                  {server.name && (
                    <span className="block truncate text-[10px] text-base-content/70">
                      {server.url}
                    </span>
                  )}
                </span>
                {!normalizeMcpUrl(server.url) && (
                  <span
                    className="shrink-0 text-warning"
                    title={t("mcp.invalid_url")}
                    aria-label={t("mcp.invalid_url")}
                  >
                    <TriangleAlert size={13} />
                  </span>
                )}
              </button>
              {needsSignIn && (
                <button
                  type="button"
                  onClick={() =>
                    void runMcpOAuth(server, {
                      notifySuccess,
                      notifyError,
                    }).catch(() => {})
                  }
                  onDoubleClick={(event) => event.stopPropagation()}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-warning transition hover:bg-base-300"
                  title={
                    oauthStatus?.expired
                      ? t("mcp.oauth_sign_in_again")
                      : t("mcp.oauth_sign_in")
                  }
                  aria-label={`${server.name || server.url}: ${
                    oauthStatus?.expired
                      ? t("mcp.oauth_sign_in_again")
                      : t("mcp.oauth_sign_in")
                  }`}
                >
                  <LogIn size={14} />
                </button>
              )}
              <label
                className="flex shrink-0 cursor-pointer items-center"
                title={
                  server.disabled
                    ? t("mcp.enable_server")
                    : t("mcp.disable_server")
                }
                onDoubleClick={(event) => event.stopPropagation()}
              >
                <input
                  type="checkbox"
                  role="switch"
                  aria-checked={!server.disabled}
                  aria-label={`${server.name || server.url}: ${
                    server.disabled
                      ? t("mcp.enable_server")
                      : t("mcp.disable_server")
                  }`}
                  className="toggle toggle-success toggle-xs"
                  checked={!server.disabled}
                  onChange={(event) =>
                    dispatch(
                      updateMcpServer({
                        id: server.id,
                        patch: {
                          disabled: event.target.checked ? undefined : true,
                        },
                      }),
                    )
                  }
                  data-guide="mcp-server-enabled"
                />
              </label>
              <Popover className="relative shrink-0">
                <PopoverButton
                  onDoubleClick={(event) => event.stopPropagation()}
                  className={`flex h-6 w-6 items-center justify-center rounded-md text-base-content/70 transition hover:bg-base-300 hover:text-base-content focus-visible:opacity-100 group-hover:opacity-100 touch:opacity-100 ${
                    window.innerWidth < 1024 ? "opacity-100" : "opacity-0"
                  }`}
                  title={t("mcp.options")}
                  aria-label={t("mcp.options")}
                >
                  <OverflowMenuVertical size={16} />
                </PopoverButton>
                <PopoverPanel
                  anchor={{ to: "bottom end", gap: 4, padding: 8 }}
                  className="z-50 w-44 rounded-xl border border-base-300 bg-base-100 p-1 shadow-lg"
                >
                  {({ close }) => (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          close();
                          details(server);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                      >
                        <Info size={14} />
                        {t("mcp.details")}
                      </button>
                      {canManageServers && oauthStatus && (
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            if (needsSignIn) {
                              void runMcpOAuth(server, {
                                notifySuccess,
                                notifyError,
                              }).catch(() => {});
                            } else {
                              clearMcpOAuth(server.url);
                              notifySuccess(t("mcp.oauth_signed_out"));
                            }
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                        >
                          {needsSignIn ? (
                            <LogIn size={14} />
                          ) : (
                            <LogOut size={14} />
                          )}
                          {needsSignIn
                            ? oauthStatus.expired
                              ? t("mcp.oauth_sign_in_again")
                              : t("mcp.oauth_sign_in")
                            : t("mcp.oauth_sign_out")}
                        </button>
                      )}
                      {canManageServers && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              edit(server);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                          >
                            <Edit size={14} />
                            {t("common.edit")}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              clearMcpOAuth(server.url);
                              dispatch(removeMcpServer(server.id));
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-error transition hover:bg-error/10"
                          >
                            <TrashCan size={14} />
                            {t("mcp.remove")}
                          </button>
                        </>
                      )}
                    </>
                  )}
                </PopoverPanel>
              </Popover>
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
