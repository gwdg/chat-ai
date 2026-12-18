import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import {
  formatFullTimestamp,
  formatRelativeTime,
} from "../../utils/conversationDates";

import { getWhatsNew } from "../../utils/metaTools";
import {
  plainRendererComponents,
  SafeMarkdown,
} from "../Conversation/MessageAssistant/MarkdownRenderer";
import {
  META_LAST_CHECK_KEY,
  META_LAST_CHECK_RESULT_KEY,
} from "../../hooks/useMetaChatSend";
import {
  announceRightSidePanel,
  RIGHT_PANEL_TOGGLE_EVENT,
} from "../../utils/rightSidePanel";
import { usePanelLayout } from "../../hooks/usePanelLayout";

const COLLAPSED_KEY = "chatai.meta.changes-collapsed";
const WIDTH_KEY = "chatai.meta.changes-width-v2";
const DEFAULT_WIDTH = 240;
const MIN_WIDTH = 200;
const MAX_WIDTH = 1024;

const clampWidth = (value, min = MIN_WIDTH, max = MAX_WIDTH) =>
  Math.min(max, Math.max(min, value));

const readWidth = (
  storageKey = WIDTH_KEY,
  defaultWidth = DEFAULT_WIDTH,
  min = MIN_WIDTH,
  max = MAX_WIDTH,
) => {
  try {
    const value = Number(localStorage.getItem(storageKey));
    return Number.isFinite(value) && value > 0
      ? clampWidth(value, min, max)
      : defaultWidth;
  } catch {
    return defaultWidth;
  }
};

const readStoredCollapsed = (key = COLLAPSED_KEY) => {
  try {
    const stored = localStorage.getItem(key);
    if (stored === "true") return true;
    if (stored === "false") return false;
    return null;
  } catch {
    return null;
  }
};

const readCollapsed = (key = COLLAPSED_KEY, defaultCollapsed) => {
  const stored = readStoredCollapsed(key);
  if (stored !== null) return stored;
  if (typeof defaultCollapsed === "boolean") return defaultCollapsed;
  return window.innerWidth < 1280;
};

const scopedKey = (base, scopeKey) => (scopeKey ? `${base}:${scopeKey}` : base);

const tabClass = (active) =>
  `shrink-0 whitespace-nowrap rounded-md px-1 py-1 text-[11px] font-semibold ${
    active
      ? "bg-base-200 text-base-content"
      : "text-base-content/70 hover:text-base-content"
  }`;

const readStored = (scopeKey = "") => {
  try {
    const at =
      Number(localStorage.getItem(scopedKey(META_LAST_CHECK_KEY, scopeKey))) ||
      0;
    const raw = localStorage.getItem(
      scopedKey(META_LAST_CHECK_RESULT_KEY, scopeKey),
    );
    const parsed = raw ? JSON.parse(raw) : null;
    return {
      at: Number(parsed?.at) || at,
      text: typeof parsed?.text === "string" ? parsed.text : "",
    };
  } catch {
    return { at: 0, text: "" };
  }
};

export default function MetaChangesPanel({
  userSettings,
  scope = null,
  scopeKey = "",
  children,
  tabs = [],
  activeTab: controlledTab,
  onActiveTabChange,
  revealSignal = 0,
  expandSignal = 0,
  collapsedStorageKey = COLLAPSED_KEY,
  defaultCollapsed,
  // The global Meta chat and workspace chats show the What's new report. A
  // normal chat's Files rail has no workspace scope, so the tab is left out.
  showChanges = true,
  // A compact screen gives an open panel the whole content column; it never
  // sits beside the chat.
  fullWidth: fullWidthProp = false,
  widthStorageKey = WIDTH_KEY,
  defaultWidth = DEFAULT_WIDTH,
  minWidth = MIN_WIDTH,
  maxWidth = MAX_WIDTH,
  resizeLabel,
  collapseLabel,
  expandLabel,
  ariaLabel,
  dataGuide,
}) {
  const { t, i18n } = useTranslation();
  const { isCompact } = usePanelLayout();
  const fullWidth = fullWidthProp || isCompact;
  const resizeTitle = resizeLabel ?? t("meta_chat.resize_changes");
  const collapseTitle = collapseLabel ?? t("meta_chat.collapse_changes");
  const expandTitle = expandLabel ?? t("meta_chat.expand_changes");
  const [state, setState] = useState(() => readStored(scopeKey));
  // A caller that arrives with an expand signal (a click that opened a workspace or
  // one of its chats) starts unfolded, without waiting a frame in the rail.
  // On a compact screen the panel always starts closed: arriving at a chat must
  // land on the chat, never on Files.
  const [collapsed, setCollapsed] = useState(() =>
    isCompact
      ? true
      : expandSignal > 0
        ? false
        : readCollapsed(collapsedStorageKey, defaultCollapsed),
  );
  const [width, setWidth] = useState(() =>
    readWidth(widthStorageKey, defaultWidth, minWidth, maxWidth),
  );
  const [innerTab, setInnerTab] = useState("changes");
  const activeTab = controlledTab ?? innerTab;
  const selectTab = (id) => {
    setInnerTab(id);
    onActiveTabChange?.(id);
  };
  const widthRef = useRef(width);
  useEffect(() => {
    widthRef.current = width;
  }, [width]);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const activeContentTab = tabs.find((tab) => tab.id === activeTab) ?? null;
  const changesTitle = t("meta_chat.changes_title");

  // A Files-only rail has no changes tab to stay on. Its caller starts on
  // `files`; this covers a caller that leaves the controlled tab at the default.
  useEffect(() => {
    if (showChanges || activeTab !== "changes" || tabs.length === 0) return;
    const first = tabs[0].id;
    setInnerTab(first);
    onActiveTabChange?.(first);
  }, [showChanges, activeTab, tabs, onActiveTabChange]);

  useEffect(() => {
    setState(readStored(scopeKey));
  }, [scopeKey]);

  // A per-chat rail keeps its own fold state; switching conversations must not
  // inherit the previous one's choice. On a compact screen the panel is closed
  // on every load and after every conversation switch, so the chat comes first.
  useEffect(() => {
    if (isCompact) {
      setCollapsed(true);
      return;
    }
    setCollapsed(readCollapsed(collapsedStorageKey, defaultCollapsed));
    // `expandSignal` is deliberately not a dependency: a new arrival unfolds
    // through the effect below, not by re-reading the stored state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCompact, collapsedStorageKey, defaultCollapsed]);

  // Opening a file must show its tab, even when the panel was collapsed for the
  // narrower window — the file is the reason the panel is being looked at. On a
  // compact screen the file opens in the full-screen preview layer instead, so
  // the panel stays where it was.
  useEffect(() => {
    if (revealSignal && !isCompact) setCollapsed(false);
  }, [revealSignal, isCompact]);

  useEffect(() => {
    if (expandSignal) setCollapsed(false);
  }, [expandSignal]);

  // The phone header toggles the rail; the open state is announced so the chat
  // page can give the rail the full width.
  useEffect(() => {
    const toggle = () =>
      setCollapsed((current) => {
        const next = !current;
        // A compact open/closed choice belongs to this visit only. Writing it
        // would make the next phone load land on Files and would override the
        // desktop preference.
        if (!isCompact) {
          try {
            localStorage.setItem(collapsedStorageKey, String(next));
          } catch {}
        }
        return next;
      });
    window.addEventListener(RIGHT_PANEL_TOGGLE_EVENT, toggle);
    return () => {
      window.removeEventListener(RIGHT_PANEL_TOGGLE_EVENT, toggle);
    };
  }, [collapsedStorageKey, isCompact]);

  useEffect(() => {
    announceRightSidePanel(!collapsed);
  }, [collapsed]);

  useEffect(() => {
    // Compact is handled above (always closed). Above it, a panel without an
    // explicit choice follows the viewport: folded below 1280, open at desktop.
    if (isCompact) return undefined;
    const syncCollapsed = () => {
      if (readStoredCollapsed(collapsedStorageKey) !== null) return;
      setCollapsed(
        typeof defaultCollapsed === "boolean"
          ? defaultCollapsed
          : window.innerWidth < 1280,
      );
    };
    window.addEventListener("resize", syncCollapsed);
    return () => window.removeEventListener("resize", syncCollapsed);
  }, [isCompact, collapsedStorageKey, defaultCollapsed]);

  useEffect(() => {
    const reload = (event) => {
      if (event?.type === "storage") {
        // Only react to this panel's own keys; a scoped panel must not adopt the
        // global Meta chat result.
        const keys = [
          scopedKey(META_LAST_CHECK_KEY, scopeKey),
          scopedKey(META_LAST_CHECK_RESULT_KEY, scopeKey),
        ];
        if (event.key && !keys.includes(event.key)) return;
      } else if ((event?.detail?.scopeKey ?? "") !== scopeKey) {
        return;
      }
      setState(readStored(scopeKey));
    };
    window.addEventListener("chatai:meta-last-check", reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener("chatai:meta-last-check", reload);
      window.removeEventListener("storage", reload);
    };
  }, [scopeKey]);

  const check = async () => {
    if (checking) return;
    setChecking(true);
    setError("");
    const at = Date.now();
    const since = state.at || at - 24 * 60 * 60 * 1000;
    try {
      const text = await getWhatsNew({
        userSettings,
        since: new Date(since).toISOString(),
        scope,
      });
      const next = { at, text };
      setState(next);
      try {
        localStorage.setItem(
          scopedKey(META_LAST_CHECK_KEY, scopeKey),
          String(at),
        );
        localStorage.setItem(
          scopedKey(META_LAST_CHECK_RESULT_KEY, scopeKey),
          JSON.stringify(next),
        );
      } catch {}
      window.dispatchEvent(
        new CustomEvent("chatai:meta-last-check", {
          detail: { at, scopeKey },
        }),
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setChecking(false);
    }
  };

  const startResize = (event) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = widthRef.current;
    const onMove = (moveEvent) => {
      setWidth(
        clampWidth(
          startWidth + startX - moveEvent.clientX,
          minWidth,
          maxWidth,
        ),
      );
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      document.body.style.userSelect = "";
      try {
        localStorage.setItem(widthStorageKey, String(widthRef.current));
      } catch {}
    };
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
  };

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    // Compact choices are per visit, as above.
    if (isCompact) return;
    try {
      localStorage.setItem(collapsedStorageKey, String(next));
    } catch {}
  };

  if (collapsed) {
    // On a compact screen the folded panel takes no room at all; the top bar's
    // toggle is what opens it.
    if (isCompact) return null;
    return (
      <aside
        className="hidden h-full min-h-0 w-16 shrink-0 self-stretch flex-col items-center overflow-hidden rounded-xl border border-base-300 bg-base-100 py-2 shadow-sm md:flex"
        aria-label={ariaLabel}
        data-guide={dataGuide}
      >
        <button
          type="button"
          onClick={toggleCollapsed}
          className="flex h-8 w-8 items-center justify-center rounded-md text-base-content/60 hover:bg-base-200 hover:text-base-content"
          title={expandTitle}
          aria-label={expandTitle}
          data-guide="expand-right-side-panel"
        >
          <ChevronLeft size={16} />
        </button>
        <span
          className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-base-content/70"
          style={{ writingMode: "vertical-rl" }}
        >
          {activeContentTab ? activeContentTab.label : changesTitle}
        </span>
      </aside>
    );
  }

  return (
    <aside
      className={`relative flex h-full min-h-0 self-stretch flex-col overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-sm ${
        fullWidth ? "min-w-0 flex-1" : "shrink-0"
      }`}
      style={
        fullWidth
          ? { width: "100%", maxWidth: "100%" }
          : { width: `${width}px`, maxWidth: "calc(100vw - 4rem)" }
      }
      aria-label={ariaLabel}
      data-guide={dataGuide}
    >
      {!fullWidth && (
        <button
          type="button"
          onPointerDown={startResize}
          className="absolute inset-y-0 -left-1 z-20 w-2 cursor-col-resize touch-none"
          title={resizeTitle}
          aria-label={resizeTitle}
        />
      )}
      <div className="flex items-center gap-1.5 border-b border-base-300 px-2 py-2">
        {tabs.length > 0 ? (
          <div
            role="tablist"
            data-guide="meta-tab-strip"
            className="flex min-w-0 flex-1 flex-wrap items-center gap-0.5"
          >
            {showChanges && (
              <button
                type="button"
                role="tab"
                data-guide="meta-tab-changes"
                aria-selected={activeTab === "changes"}
                onClick={() => selectTab("changes")}
                className={tabClass(activeTab === "changes")}
              >
                {changesTitle}
              </button>
            )}
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-guide={"meta-tab-" + tab.id}
                aria-selected={activeTab === tab.id}
                onClick={() => selectTab(tab.id)}
                className={tabClass(activeTab === tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="min-w-0 flex-1 text-xs font-semibold">
            {changesTitle}
          </span>
        )}
        {showChanges && (tabs.length === 0 || activeTab === "changes") && (
          <button
            type="button"
            data-guide="meta-check-now"
            onClick={() => void check()}
            disabled={checking}
            className="btn btn-ghost btn-xs shrink-0 gap-1 px-1.5"
            title={t("meta_chat.check_now")}
            aria-label={t("meta_chat.check_now")}
          >
            <RefreshCw size={13} className={checking ? "animate-spin" : ""} />
            {t("meta_chat.check_now")}
          </button>
        )}
        <button
          type="button"
          onClick={toggleCollapsed}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-base-content/70 hover:bg-base-200 hover:text-base-content"
          title={isCompact ? t("document_panel.back_to_chat") : collapseTitle}
          aria-label={isCompact ? t("document_panel.back_to_chat") : collapseTitle}
        >
          {isCompact ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>
      {activeContentTab ? (
        <div
          className={`min-h-0 flex-1 overflow-y-auto ${
            activeContentTab.contentClassName ?? "p-2"
          }`}
        >
          {activeContentTab.content}
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {state.at > 0 && (
            <p
              data-guide="meta-last-check"
              className="mb-2 text-[10px] text-base-content/70"
              title={formatFullTimestamp(state.at, i18n.language)}
            >
              {t("meta_chat.last_checked", {
                date: formatRelativeTime(state.at, i18n.language),
              })}
            </p>
          )}
          {error ? (
            <p className="text-xs text-error">{error}</p>
          ) : state.text ? (
            <div className="text-xs leading-relaxed text-base-content/80">
              <SafeMarkdown components={plainRendererComponents}>
                {state.text}
              </SafeMarkdown>
            </div>
          ) : (
            <p className="text-xs text-base-content/60">
              {t("meta_chat.changes_empty")}
            </p>
          )}
          {children && (
            <div className="mt-3 border-t border-base-300 pt-3">{children}</div>
          )}
        </div>
      )}
    </aside>
  );
}
