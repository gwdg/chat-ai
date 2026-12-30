import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, DragEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router";
import {
  Add,
  BookmarkAdd,
  Calendar,
  ChevronDown,
  CollapseAll,
  Edit,
  ExpandAll,
  OverflowMenuVertical,
  Pin,
  PinFilled,
  SortAscending,
  SortingAToZ,
  Time,
  TrashCan,
} from "@carbon/icons-react";
import type { CarbonIconType } from "@carbon/icons-react";

import type { FolderRow } from "../../db/dbTypes";
import {
  groupRowTint,
  groupRuleGradient,
  neutralRowTint,
  neutralRuleGradient,
  topicColor,
  withAlpha,
} from "./topicColors";
import { isTopicIconId, topicIcon } from "./topicIcons";
import Tooltip from "../Others/Tooltip";
import { useAnchoredMenuPosition } from "./useAnchoredMenuPosition";
import type { MenuAnchor } from "../../utils/menuPosition";
import { focusFirstMenuItem, handleMenuKeyDown } from "../../utils/menuKeyboard";

import { useModal } from "../../modals/ModalContext";
import { useDelayedSingleClick } from "../../hooks/useDelayedSingleClick";
import {
  collapseTopics,
  expandTopics,
  TOPIC_SORT_VALUES,
  selectCollapsedTopics,
  selectTopicSort,
  setTopicSort,
  toggleTopic,
} from "../../Redux/reducers/interfaceSettingsSlice";

/**
 * The virtual topic holding conversations with no `folderId`. It is a UI
 * grouping only — no row for it exists in the database.
 */
export const UNSORTED_TOPIC_ID = "__unsorted__";
export const DATE_TOPIC_ID = "__by_date__";
export const CREATED_TOPIC_ID = "__by_created__";
/** Synthetic id that folds the single flat list of the storage-size grouping. */
export const SIZE_TOPIC_ID = "__by_size__";
/** Synthetic collapse id for the pinned section, stored with the topic states. */
export const PINNED_COLLAPSE_ID = "__pinned__";

type TopicRef = {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  pinned?: boolean;
  memoryGroupId?: string | null;
};
type DateGroup = { key: string; conversations: any[] };

export const dateBucketCollapseId = (parentId: string, key: string) =>
  `${parentId}:${key}`;

export type TopicSort = "created" | "activity" | "name";

const TOPIC_SORT_ICONS: Record<TopicSort, CarbonIconType> = {
  created: SortAscending,
  activity: Time,
  name: SortingAToZ,
};

// Latest change inside a topic, never earlier than the topic's creation.
export function lastActivity(topic: FolderRow, conversations: any[] = []) {
  return conversations.reduce(
    (latest, conv) => Math.max(latest, conv.lastModified ?? 0),
    topic.createdAt ?? 0,
  );
}

/**
 * "created" preserves the default folder order (a manual sortOrder when set,
 * otherwise newest-first), while the other modes sort a copy.
 */
export function sortTopics(
  topics: FolderRow[],
  topicSort: TopicSort,
  conversationsByTopic: Map<string, any[]>,
) {
  if (topicSort === "name") {
    return [...topics].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, {
        sensitivity: "base",
        numeric: true,
      }),
    );
  }
  if (topicSort === "activity") {
    return [...topics].sort(
      (a, b) =>
        lastActivity(b, conversationsByTopic.get(b.id)) -
        lastActivity(a, conversationsByTopic.get(a.id)),
    );
  }
  return topics;
}

/**
 * The trailing fold control of a list heading. Every Chats heading owns one so
 * `Topics`, `All chats by date`, `… by creation date` and `… by storage size`
 * fold their lists the same way.
 */
function SectionCollapseButton({
  collapsed,
  label,
  onClick,
  dataGuide,
}: {
  collapsed: boolean;
  label: string;
  onClick: () => void;
  dataGuide?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-guide={dataGuide}
      aria-label={label}
      title={label}
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-base-content/60 transition-colors hover:bg-base-300 hover:text-base-content"
    >
      {collapsed ? <ExpandAll size={16} /> : <CollapseAll size={16} />}
    </button>
  );
}

/**
 * A section label above the chats list. `Topics`, `All chats by date`,
 * `… by creation date` and `… by storage size` all render through this so the
 * four read the same and fold the same way.
 */
function GroupHeading({
  label,
  collapseIds,
  collapsedIds,
  onToggle,
  actions,
  expandLabel,
  collapseLabel,
  dataGuide,
}: {
  label: string;
  collapseIds: string[];
  collapsedIds: string[];
  onToggle: (ids: string[], allCollapsed: boolean) => void;
  actions?: ReactNode;
  expandLabel?: string;
  collapseLabel?: string;
  dataGuide?: string;
}) {
  const { t } = useTranslation();
  const allCollapsed =
    collapseIds.length > 0 &&
    collapseIds.every((id) => collapsedIds.includes(id));
  return (
    <div className="flex items-center justify-between gap-2 px-2 pt-0 pb-1">
      <span className="min-w-0 truncate text-[10px] font-semibold uppercase tracking-wider text-base-content/70">
        {label}
      </span>
      <div className="flex items-center gap-0.5">
        {actions}
        {collapseIds.length > 0 && (
          <SectionCollapseButton
            collapsed={allCollapsed}
            label={
              allCollapsed
                ? expandLabel ?? t("folders.expand_all_chats")
                : collapseLabel ?? t("folders.collapse_all_chats")
            }
            dataGuide={dataGuide}
            onClick={() => onToggle(collapseIds, allCollapsed)}
          />
        )}
      </div>
    </div>
  );
}

export default function TopicList({
  topics,
  pinnedTopics,
  pinnedConversations,
  conversationsByTopic,
  unsortedConversations,
  sizeConversations,
  onCreateTopic,
  onRenameTopic,
  onDeleteTopic,
  onToggleTopicPinned,
  onDeleteUnsortedChats,
  onOpenTopic,
  onNewConversation,
  draggingConversationId,
  dragOverTopicId,
  onDragEnterTopic,
  onDragLeaveTopic,
  onDropTopic,
  renderConversationRow,
  dateGroups,
  creationDateGroups,
  isDark,
  grouping,
  variant = "all",
}: {
  topics: FolderRow[];
  pinnedTopics: FolderRow[];
  pinnedConversations: any[];
  conversationsByTopic: Map<string, any[]>;
  unsortedConversations: any[];
  sizeConversations: any[];
  onCreateTopic: (anchor: { x: number; y: number }) => void;
  onRenameTopic: (topic: TopicRef) => void;
  onDeleteTopic: (topic: TopicRef) => void;
  onToggleTopicPinned: (topic: TopicRef) => void;
  /** Remove every chat in the Unsorted Chats bucket, after confirmation. */
  onDeleteUnsortedChats?: (conversations: any[]) => void;
  onOpenTopic: (topicId: string) => void;
  onNewConversation?: (topicId: string | null) => void | Promise<void>;
  draggingConversationId: string | null;
  dragOverTopicId: string | null;
  onDragEnterTopic: (topicId: string) => void;
  onDragLeaveTopic: (topicId: string) => void;
  onDropTopic: (topicId: string) => void;
  renderConversationRow: (
    conv: any,
    options?: {
      showMetadata?: boolean;
      showModified?: boolean;
      showCreated?: boolean;
      /** Colour of the topic the chat sits under, for its selected state. */
      accentHex?: string;
      /** The row runs edge to edge between the topic's two rules. */
      flush?: boolean;
    },
  ) => ReactNode;
  dateGroups: DateGroup[];
  creationDateGroups: DateGroup[];
  isDark: boolean;
  grouping: "topic" | "date" | "created" | "size";
  /**
   * "pinned" renders only the pinned topics and chats, for the top-level
   * pinned section (the section itself owns the collapse state and header).
   * The default renders the chats section without them.
   */
  variant?: "all" | "pinned";
}) {
  const { t } = useTranslation();
  const createButtonRef = useRef<HTMLButtonElement | null>(null);
  const { openModal } = useModal();
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const activeTopicId = pathname.startsWith("/topic/")
    ? decodeURIComponent(pathname.slice("/topic/".length))
    : null;

  const collapsedTopicIds = useSelector(selectCollapsedTopics) || [];
  const topicSort = useSelector(selectTopicSort) as TopicSort;

  const cycleTopicSort = () => {
    const next = TOPIC_SORT_VALUES[
      (TOPIC_SORT_VALUES.indexOf(topicSort) + 1) % TOPIC_SORT_VALUES.length
    ];
    dispatch(setTopicSort(next));
  };

  const TopicSortIcon = TOPIC_SORT_ICONS[topicSort] ?? SortAscending;
  const topicSortLabel = `${t("folders.sort_topics_label")}: ${t(`folders.sort_${topicSort}`)}`;

  const sortedTopics = useMemo(
    () => sortTopics(topics, topicSort, conversationsByTopic),
    [topics, conversationsByTopic, topicSort],
  );
  const sortedPinnedTopics = useMemo(
    () => sortTopics(pinnedTopics, topicSort, conversationsByTopic),
    [pinnedTopics, conversationsByTopic, topicSort],
  );

  const [menuTopicId, setMenuTopicId] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuPosition = useAnchoredMenuPosition(
    menuRef,
    menuAnchor,
    Boolean(menuTopicId),
  );

  const toggleTopicCollapse = useCallback((topicId: string) => {
    dispatch(toggleTopic(topicId));
  }, []);

  // Clicking a topic opens its page, which mounts another sidebar and so
  // destroys this row. Wait out a possible second click before navigating,
  // otherwise a double click never reaches the row to fold it.
  const { schedule: scheduleOpenTopic, cancel: cancelOpenTopic } =
    useDelayedSingleClick();

  // The ids the collapse-all control acts on: pinned topics, regular topics and
  // the unsorted bucket once it holds chats. Sections, date buckets, workspaces
  // and agents share the same collapse state and must stay untouched.
  const topicCollapseIds = useMemo(() => {
    const ids = [
      ...pinnedTopics.map((topic) => topic.id),
      ...topics.map((topic) => topic.id),
    ];
    if (unsortedConversations.length > 0) ids.push(UNSORTED_TOPIC_ID);
    return ids;
  }, [pinnedTopics, topics, unsortedConversations]);

  // The grouping headings above the dated and sized lists are the same kind of
  // label as TOPICS, so they wear the same type and carry the same collapse-all
  // control. Each ids list is exactly what that heading folds.
  const bucketCollapseIds = useMemo(() => {
    const parentId = grouping === "created" ? CREATED_TOPIC_ID : DATE_TOPIC_ID;
    const groups = grouping === "created" ? creationDateGroups : dateGroups;
    return groups.map((group) => dateBucketCollapseId(parentId, group.key));
  }, [dateGroups, creationDateGroups, grouping]);

  const sizeCollapseIds = sizeConversations.length > 0 ? [SIZE_TOPIC_ID] : [];

  const toggleGroup = useCallback((ids: string[], allCollapsed: boolean) => {
    dispatch(allCollapsed ? expandTopics(ids) : collapseTopics(ids));
  }, []);

  const closeTopicMenu = useCallback(() => {
    setMenuTopicId(null);
  }, []);

  const toggleTopicMenu = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>, topicId: string) => {
      event.stopPropagation();
      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      const anchor: MenuAnchor = {
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
      };
      setMenuTopicId((previous) => {
        if (previous === topicId) return null;
        setMenuAnchor(anchor);
        return topicId;
      });
    },
    [],
  );

  useEffect(() => {
    if (!menuTopicId) return;
    focusFirstMenuItem(menuRef.current);

    const handleClickOutside = (event: MouseEvent) => {
      const clickedOnButton = Object.values(menuButtonRefs.current).some(
        (ref) => ref && ref.contains(event.target as Node),
      );
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        !clickedOnButton
      ) {
        closeTopicMenu();
      }
    };

    const timer = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 0);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuTopicId, closeTopicMenu]);

  const renderRow = (options: {
    id: string;
    label: string;
    conversations: any[];
    hex: string;
    Icon?: ReturnType<typeof topicIcon> | null;
    emoji?: string | null;
    topic?: TopicRef;
  }) => {
    const { id, label, conversations, hex, Icon, emoji, topic } = options;
    const isCollapsed = collapsedTopicIds.includes(id);
    const isDropTarget =
      draggingConversationId !== null && dragOverTopicId === id;
    const isActiveTopic = activeTopicId === id;
    const count = conversations.length;
    // Unsorted Chats is the only group without a colour: it must not wear a grey
    // wash that reads as a section band, so it sits a step from the sidebar itself
    // and draws no colour swatch of its own.
    const neutral = id === UNSORTED_TOPIC_ID;

    return (
      <div 
        key={id} 
        className="group"
        onDragEnter={(e) => {
          if (!draggingConversationId) return;
          e.preventDefault();
          onDragEnterTopic(id);
        }}
        onDragOver={(e) => {
          if (!draggingConversationId) return;
          e.preventDefault();
        }}
        onDragLeave={() => {
          if (!draggingConversationId) return;
        }}
        onDrop={(e: DragEvent<HTMLDivElement>) => {
          if (!draggingConversationId) return;
          e.preventDefault();
          onDropTopic(id);
        }} 
      >
        <div
          data-guide="topic-row"
          className={`group flex min-h-9 items-center gap-2 rounded-lg px-1 text-xs transition bg-[var(--group-tint)] hover:bg-[var(--group-tint-hover)] ${
            isActiveTopic ? "text-accent topic-row-open" : "text-base-content"
          } ${isDropTarget ? "ring-2 ring-accent/60" : ""}`}
          style={
            {
              "--group-tint": neutral
                ? neutralRowTint(isDark, { active: isActiveTopic })
                : groupRowTint(hex, isDark, {
                    active: isActiveTopic,
                  }),
              "--group-tint-hover": neutral
                ? neutralRowTint(isDark, {
                    active: isActiveTopic,
                    hover: true,
                  })
                : groupRowTint(hex, isDark, {
                    active: isActiveTopic,
                    hover: true,
                  }),
            } as CSSProperties
          }
        >
          <button
            type="button"
            onClick={() => toggleTopicCollapse(id)}
            aria-expanded={!isCollapsed}
            aria-label={
              isCollapsed
                ? t("folders.expand_topic")
                : t("folders.collapse_topic")
            }
            className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md text-base-content/70 transition-colors hover:bg-base-300"
          >
            <ChevronDown
              size={12}
              aria-hidden="true"
              className={`pointer-events-none transition-transform duration-200 ${
                isCollapsed ? "-rotate-90" : "rotate-0"
              }`}
            />
          </button>

          <button
            type="button"
            role="button"
            aria-current={isActiveTopic ? "page" : undefined}
            onClick={(e) => {
              // The second click of a double click folds the topic instead of
              // opening it.
              if (e.detail > 1) {
                cancelOpenTopic();
                return;
              }
              scheduleOpenTopic(() => onOpenTopic(id));
            }}
            onDoubleClick={(e) => {
              e.preventDefault();
              cancelOpenTopic();
              toggleTopicCollapse(id);
            }}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            {neutral ? null : (
              <span
                aria-hidden="true"
                className="flex h-6 w-6 flex-shrink-0 items-center justify-center pointer-events-none"
              >
                {emoji ? (
                  <span
                    className="text-sm leading-none"
                    style={{ color: hex }}
                  >
                    {emoji}
                  </span>
                ) : Icon ? (
                  <Icon size={16} style={{ color: hex }} />
                ) : (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: withAlpha(hex, isDark ? 0.7 : 0.5) }}
                  />
                )}
              </span>
            )}

            <span
              className="min-w-0 flex-1 truncate select-none pointer-events-none font-medium"
              title={label}
            >
              {label}
            </span>

            <span className="mr-1 flex-shrink-0 select-none pointer-events-none text-[11px] tabular-nums font-semibold text-base-content/70">
              {count > 999 ? "999+" : count}
            </span>
          </button>

          {topic && onNewConversation ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void onNewConversation(topic.id);
              }}
              data-guide="topic-new-chat"
              aria-label={t("folders.new_chat")}
              title={t("folders.new_chat")}
              className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md transition hover:bg-base-300 focus-visible:opacity-100 touch:opacity-100 ${
                menuTopicId === id || window.innerWidth < 1024
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100"
              }`}
            >
              <Add size={14} aria-hidden="true" className="text-base-content/70" />
            </button>
          ) : null}

          {topic ? (
            <button
              type="button"
              ref={(el) => {
                menuButtonRefs.current[id] = el;
              }}
              onClick={(e) => toggleTopicMenu(e, id)}
              data-guide="topic-menu"
              aria-label={t("folders.topic_options")}
              aria-haspopup="menu"
              aria-expanded={menuTopicId === id}
              className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md transition hover:bg-base-300 focus-visible:opacity-100 touch:opacity-100 ${
                menuTopicId === id || window.innerWidth < 1024
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100"
              }`}
            >
              <OverflowMenuVertical
                size={16}
                aria-hidden="true"
                className="text-base-content/70"
              />
            </button>
          ) : neutral && count > 0 ? (
            <button
              type="button"
              ref={(el) => {
                menuButtonRefs.current[id] = el;
              }}
              onClick={(e) => toggleTopicMenu(e, id)}
              data-guide="unsorted-menu"
              aria-label={t("folders.unsorted_options")}
              aria-haspopup="menu"
              aria-expanded={menuTopicId === id}
              className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md transition hover:bg-base-300 focus-visible:opacity-100 touch:opacity-100 ${
                menuTopicId === id || window.innerWidth < 1024
                  ? "opacity-100"
                  : "opacity-0 group-hover:opacity-100"
              }`}
            >
              <OverflowMenuVertical
                size={16}
                aria-hidden="true"
                className="text-base-content/70"
              />
            </button>
          ) : (
            <span
              aria-hidden="true"
              className="h-6 w-6 flex-shrink-0"
            />
          )}
        </div>

        {!isCollapsed && (
          <div
            data-guide="topic-chats"
            className="relative ml-2 mr-1 flex flex-col gap-1 px-2"
          >
            <span
              aria-hidden="true"
              data-guide="group-rule"
              data-side="left"
              className="pointer-events-none absolute inset-y-0 left-0 w-0.5"
              style={{
                background: neutral
                  ? neutralRuleGradient(isDark)
                  : groupRuleGradient(hex, isDark),
              }}
            />
            <span
              aria-hidden="true"
              data-guide="group-rule"
              data-side="right"
              className="pointer-events-none absolute inset-y-0 right-0 w-0.5"
              style={{
                background: neutral
                  ? neutralRuleGradient(isDark)
                  : groupRuleGradient(hex, isDark),
              }}
            />
            {count > 0 && (
              conversations.map((conv) =>
                renderConversationRow(conv, {
                  accentHex: hex,
                  flush: true,
                  neutral,
                }),
              )
            ) }
          </div>
        )}
      </div>
    );
  };

  // One menu for both variants: the pinned section renders its own TopicList,
  // and a folded variant that never mounted the menu left its "…" dead.
  const renderTopicMenu = () => {
    if (!menuTopicId) return null;
    // The Unsorted Chats bucket is virtual, so it has no topic row to act on.
    // Its menu only offers the destructive bulk action.
    if (menuTopicId === UNSORTED_TOPIC_ID) {
      return createPortal(
        <div
          ref={menuRef}
          role="menu"
          aria-label={t("folders.unsorted_options")}
          onKeyDown={(event) =>
            handleMenuKeyDown(event, {
              onClose: closeTopicMenu,
              trigger: menuButtonRefs.current[UNSORTED_TOPIC_ID],
            })
          }
          className="fixed w-44 overflow-y-auto rounded-lg border border-base-300 bg-base-100 shadow-2xl ring-1 ring-black/10 dark:ring-white/10"
          style={{
            left: `${menuPosition.left}px`,
            top: `${menuPosition.top}px`,
            ...(menuPosition.maxHeight > 0
              ? { maxHeight: `${menuPosition.maxHeight}px` }
              : {}),
            zIndex: 999999,
          }}
        >
          <div
            className="absolute inset-0 bg-base-100 rounded-lg"
            style={{ zIndex: -1 }}
          />
          <div className="p-1 bg-base-100 rounded-lg relative">
            <button
              type="button"
              role="menuitem"
              data-guide="remove-all-unsorted"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteUnsortedChats?.(unsortedConversations);
                closeTopicMenu();
              }}
              className="group flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-error transition-colors hover:bg-error/10"
            >
              <TrashCan size={14} />
              {t("folders.remove_all_unsorted")}
            </button>
          </div>
        </div>,
        document.body,
      );
    }
    const topic =
      pinnedTopics.find((item) => item.id === menuTopicId) ||
      topics.find((item) => item.id === menuTopicId);
    if (!topic) return null;
    return createPortal(
      <div
        ref={menuRef}
        role="menu"
        aria-label={t("folders.topic_options")}
        onKeyDown={(event) =>
          handleMenuKeyDown(event, {
            onClose: closeTopicMenu,
            trigger: menuButtonRefs.current[menuTopicId],
          })
        }
        className="fixed w-40 overflow-y-auto rounded-lg border border-base-300 bg-base-100 shadow-2xl ring-1 ring-black/10 dark:ring-white/10"
        style={{
          left: `${menuPosition.left}px`,
          top: `${menuPosition.top}px`,
          ...(menuPosition.maxHeight > 0
            ? { maxHeight: `${menuPosition.maxHeight}px` }
            : {}),
          zIndex: 999999,
        }}
      >
        <div
          className="absolute inset-0 bg-base-100 rounded-lg"
          style={{ zIndex: -1 }}
        />
        <div className="p-1 bg-base-100 rounded-lg relative">
          <button
            type="button"
            role="menuitem"
            data-guide="pin-topic-menu-item"
            onClick={(e) => {
              e.stopPropagation();
              onToggleTopicPinned({
                id: topic.id,
                name: topic.name,
                color: topic.color,
                icon: topic.icon,
                pinned: topic.pinned,
              });
              closeTopicMenu();
            }}
            className="group flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-base-content transition-colors hover:bg-base-300"
          >
            {topic.pinned ? <PinFilled size={14} /> : <Pin size={14} />}
            {topic.pinned
              ? t("folders.unpin_topic_action")
              : t("folders.pin_topic_action")}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={(e) => {
              e.stopPropagation();
              onRenameTopic({
                id: topic.id,
                name: topic.name,
                color: topic.color,
                icon: topic.icon,
                memoryGroupId: topic.memoryGroupId ?? null,
              });
              closeTopicMenu();
            }}
            className="group flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-base-content transition-colors hover:bg-base-300"
          >
            <Edit size={14} />
            {t("folders.edit_title")}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteTopic({ id: topic.id, name: topic.name });
              closeTopicMenu();
            }}
            className="group flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-error transition-colors hover:bg-error/10"
          >
            <TrashCan size={14} />
            {t("common.delete")}
          </button>
        </div>
      </div>,
      document.body,
    );
  };

  // Pinned topics and chats are rendered by the top-level pinned section, which
  // owns their collapse state through `PINNED_COLLAPSE_ID`.
  if (variant === "pinned") {
    return (
      <div className="flex flex-col gap-1" data-guide="pinned-items">
        {sortedPinnedTopics.map((topic) => {
          const color = topicColor(topic);
          const emoji =
            topic.icon && !isTopicIconId(topic.icon) ? topic.icon : null;
          return renderRow({
            id: topic.id,
            label: topic.name,
            conversations: conversationsByTopic.get(topic.id) ?? [],
            hex: color.hex,
            Icon: emoji ? null : topicIcon(topic),
            emoji,
            topic,
          });
        })}
        {pinnedConversations.map((conv) =>
          // Pinned chats are not groups: they get a dash where a group shows
          // its chevron, instead of ">" or a vertical connector line.
          renderConversationRow(conv, {
            showModified: true,
            leadingDash: true,
          }),
        )}
        {renderTopicMenu()}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5" data-guide="topic-list">
      {grouping === "topic" && (
        <>
          <GroupHeading
            label={t("folders.topics_label")}
            collapseIds={topicCollapseIds}
            collapsedIds={collapsedTopicIds}
            onToggle={toggleGroup}
            expandLabel={t("folders.expand_all_topics")}
            collapseLabel={t("folders.collapse_all_topics")}
            dataGuide="collapse-all-topics"
            actions={
              <>
                <Tooltip text={topicSortLabel}>
                  <button
                    type="button"
                    onClick={cycleTopicSort}
                    data-guide="sort-topics"
                    title={topicSortLabel}
                    aria-label={topicSortLabel}
                    className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-base-content/60 transition-colors hover:bg-base-300 hover:text-base-content"
                  >
                    <TopicSortIcon size={16} />
                  </button>
                </Tooltip>
                <button
                  type="button"
                  ref={createButtonRef}
                  onClick={() => {
                    const rect = createButtonRef.current?.getBoundingClientRect();
                    onCreateTopic({ x: rect?.right ?? 0, y: rect?.top ?? 0 });
                  }}
                  data-guide="create-topic"
                  aria-label={t("folders.create_button")}
                  title={t("folders.create_button")}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-base-300 dark:text-primary"
                >
                  <BookmarkAdd size={16} />
                </button>
              </>
            }
          />
      {sortedTopics.map((topic) => {
        const color = topicColor(topic);
        const emoji =
          topic.icon && !isTopicIconId(topic.icon) ? topic.icon : null;
        return renderRow({
          id: topic.id,
          label: topic.name,
          conversations: conversationsByTopic.get(topic.id) ?? [],
          hex: color.hex,
          Icon: emoji ? null : topicIcon(topic),
          emoji,
          topic,
        });
      })}

      {renderRow({
        id: UNSORTED_TOPIC_ID,
        label: t("folders.uncategorized"),
        conversations: unsortedConversations,
        hex: isDark ? "#94A3B8" : "#64748B",
        Icon: null,
      })}
        </>
      )}

      {(grouping === "date" || grouping === "created") && (
        <div className="flex flex-col gap-1">
          <GroupHeading
            label={t(
              grouping === "created" ? "folders.by_created" : "folders.by_date",
            )}
            collapseIds={bucketCollapseIds}
            collapsedIds={collapsedTopicIds}
            onToggle={toggleGroup}
          />
          {(() => {
            const isCreated = grouping === "created";
            const parentId = isCreated ? CREATED_TOPIC_ID : DATE_TOPIC_ID;
            const groups = isCreated ? creationDateGroups : dateGroups;
            const ParentIcon = isCreated ? SortAscending : Calendar;
            return groups.map((group) => {
              const bucketId = dateBucketCollapseId(parentId, group.key);
              const bucketCollapsed = collapsedTopicIds.includes(bucketId);
              const bucketCount = group.conversations.length;
              return (
                <div key={group.key}>
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={!bucketCollapsed}
                    onClick={() => toggleTopicCollapse(bucketId)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleTopicCollapse(bucketId);
                      }
                    }}
                    className="group flex items-center gap-2 rounded-lg px-1 py-2 text-xs transition cursor-pointer border border-transparent text-base-content hover:bg-base-200"
                  >
                    <ParentIcon
                      size={14}
                      className="flex-shrink-0 pointer-events-none text-base-content/70"
                    />
                    <span className="flex-1 truncate select-none pointer-events-none font-semibold uppercase tracking-wide text-[10px] text-base-content/70">
                      {t(`folders.dateBuckets.${group.key}`)}
                    </span>
                    <span className="text-[11px] select-none pointer-events-none font-semibold text-base-content/70">
                      {bucketCount > 999 ? "999+" : bucketCount}
                    </span>
                    <ChevronDown
                      size={12}
                      className={`flex-shrink-0 pointer-events-none text-base-content/70 transition-transform duration-200 ${
                        bucketCollapsed ? "-rotate-90" : "rotate-0"
                      }`}
                    />
                  </div>
                  {!bucketCollapsed && (
                    <div className="flex flex-col gap-1">
                      {group.conversations.map((conv) =>
                        renderConversationRow(conv, {
                          showMetadata: false,
                          ...(isCreated
                            ? { showCreated: true }
                            : { showModified: true }),
                        }),
                      )}
                    </div>
                  )}
                </div>
              );
            });
          })()}
        </div>
      )}

      {grouping === "size" && (
        <div className="flex flex-col gap-1">
          <GroupHeading
            label={t("folders.by_size")}
            collapseIds={sizeCollapseIds}
            collapsedIds={collapsedTopicIds}
            onToggle={toggleGroup}
          />
          {!collapsedTopicIds.includes(SIZE_TOPIC_ID) &&
            sizeConversations.map((conv) =>
              renderConversationRow(conv, { showModified: true }),
            )}
        </div>
      )}

      {renderTopicMenu()}
    </div>
  );
}
