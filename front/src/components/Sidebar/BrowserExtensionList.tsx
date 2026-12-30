import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { Puzzle, ChevronDown, Info, TriangleAlert } from "lucide-react";

import Tooltip from "../Others/Tooltip";
import McpServerIcon from "../Others/McpServerIcon";
import McpTransportIndicator from "../Others/McpTransportIndicator";
import { SECTION_RHYTHM } from "./sectionSpacing";
import { useModal } from "../../modals/ModalContext";
import { useToast } from "../../hooks/useToast";
import {
  selectGlobalMcpServers,
  updateMcpServer,
} from "../../Redux/reducers/userSettingsReducer";
import {
  selectCollapsedTopics,
  toggleTopic,
} from "../../Redux/reducers/interfaceSettingsSlice";
import { getMcpServerStatus, normalizeMcpUrl, testMcpServer } from "../../agent/mcp";
import { isBrowserExtensionMcpUrl } from "../../agent/chromeExtensionMcp";
import type { GlobalMcpServer } from "../../agent/mcp";

type ExtensionStatus = "unchecked" | "checking" | "ready" | "error";

const COLLAPSE_ID = "__browser_extension__";

function seedStatuses(servers: GlobalMcpServer[]) {
  const seeded: Record<string, ExtensionStatus> = {};
  for (const server of servers) {
    const known = getMcpServerStatus(server.url);
    if (known) seeded[server.id] = known;
  }
  return seeded;
}

export default function BrowserExtensionList() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { openModal } = useModal();
  const { notifySuccess, notifyError } = useToast();
  const allServers = useSelector(selectGlobalMcpServers) as GlobalMcpServer[];
  const servers = useMemo(
    () =>
      (allServers ?? []).filter(
        (server) => server?.url && isBrowserExtensionMcpUrl(server.url),
      ),
    [allServers],
  );
  const collapsedTopicIds = useSelector(selectCollapsedTopics) ?? [];
  const collapsed = collapsedTopicIds.includes(COLLAPSE_ID);
  const [statuses, setStatuses] = useState<Record<string, ExtensionStatus>>(
    () => seedStatuses(servers),
  );

  useEffect(() => {
    setStatuses((current) => {
      const seeded = seedStatuses(servers);
      for (const server of servers) {
        if (current[server.id] === "checking" && !seeded[server.id]) {
          seeded[server.id] = "checking";
        }
      }
      return seeded;
    });
  }, [allServers]);

  useEffect(() => {
    const onStatus = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if ((!detail?.id && !detail?.url) || !detail?.status) return;
      setStatuses((current) => {
        const next = { ...current };
        let changed = false;
        for (const server of servers) {
          const match = detail.id
            ? server.id === detail.id
            : !!server.url &&
              normalizeMcpUrl(server.url) === detail.url;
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

  if (servers.length === 0) return null;

  const details = (server: GlobalMcpServer) =>
    openModal("browserExtensionDetails", { server });

  const test = async (server: GlobalMcpServer) => {
    if (statuses[server.id] === "checking") return;
    setStatuses((current) => ({ ...current, [server.id]: "checking" }));
    try {
      const result = await testMcpServer({
        url: normalizeMcpUrl(server.url),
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
      setStatuses((current) => ({ ...current, [server.id]: "error" }));
      notifyError(
        t("settings.mcp_test_failed", {
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  };

  return (
    <div className={`px-3 ${SECTION_RHYTHM}`} data-guide="browser-extension-section">
      <div className="-mx-2 mb-1 flex min-h-8 items-center gap-1 rounded-lg bg-base-200/70 px-3 py-1">
        <button
          type="button"
          onClick={() => dispatch(toggleTopic(COLLAPSE_ID))}
          className="flex min-h-6 min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-md text-left text-[11px] font-semibold uppercase tracking-wide text-base-content/70 transition hover:text-base-content"
          aria-expanded={!collapsed}
        >
          <ChevronDown
            size={12}
            className={`shrink-0 transition-transform ${collapsed ? "-rotate-90" : ""}`}
          />
          <Puzzle size={12} className="shrink-0" />
          <Tooltip
            text={t("browser_extension.tooltip")}
            className="min-w-0 flex-1"
          >
            <span className="block truncate">
              {t("browser_extension.section_title")}
            </span>
          </Tooltip>
        </button>
        <span className="text-[11px] font-normal tabular-nums text-base-content/35">
          {servers.length}
        </span>
      </div>

      {collapsed ? null : (
        <div className="space-y-0.5">
          {servers.map((server) => {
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
              <div
                key={server.id}
                data-guide="browser-extension-row"
                onDoubleClick={() => details(server)}
                className={`group flex items-center gap-1 rounded-xl px-2 py-1.5 text-base-content transition hover:bg-base-200 ${
                  server.disabled ? "opacity-55" : ""
                }`}
              >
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
                <button
                  type="button"
                  onClick={() => details(server)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  title={t("browser_extension.details_title")}
                >
                  <McpServerIcon server={server} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1">
                      <span className="min-w-0 truncate text-xs font-medium">
                        {server.name || t("mcp.browser_extension_name")}
                      </span>
                      <McpTransportIndicator server={server} size={11} />
                    </span>
                    <span className="block truncate text-[10px] text-base-content/45">
                      {t("browser_extension.section_title")} ·{" "}
                      {server.url}
                    </span>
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
                    data-guide="browser-extension-enabled"
                  />
                </label>
                <Popover className="relative shrink-0">
                  <PopoverButton
                    onDoubleClick={(event) => event.stopPropagation()}
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-base-content/40 transition hover:bg-base-300 hover:text-base-content focus:opacity-100 group-hover:opacity-100 ${
                      window.innerWidth < 1024 ? "opacity-100" : "opacity-0"
                    }`}
                    title={t("mcp.options")}
                    aria-label={t("mcp.options")}
                  >
                    <Info size={14} />
                  </PopoverButton>
                  <PopoverPanel
                    anchor="bottom end"
                    className="z-50 w-44 rounded-xl border border-base-300 bg-base-100 p-1 shadow-lg"
                  >
                    {({ close }) => (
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
