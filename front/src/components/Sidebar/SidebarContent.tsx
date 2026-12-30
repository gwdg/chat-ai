import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { DragEvent } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import { createPortal } from "react-dom";
import {
  Popover,
  PopoverButton,
  PopoverPanel,
} from "@headlessui/react";

import {
  ArrangeHorizontal,
  Calendar,
  Chat,
  Checkmark,
  ChevronDown,
  ChevronLeft,
  Close,
  DataBase,
  FolderMoveTo,
  FolderTree,
  OverflowMenuVertical,
  Pin,
  PinFilled,
  Search,
  SortAscending,
} from "@carbon/icons-react";
import {
  setConversationPinned,
  setFolderPinned,
  useConversationList,
  useFolderList,
} from "../../db";
import { useModal } from "../../modals/ModalContext";

import {
  collapseTopics,
  selectCollapsedTopics,
  selectConversationGrouping,
  selectConversationSort,
  selectDarkMode,
  selectShowUsageInSidebar,
  setConversationGrouping,
  toggleSidebar,
  toggleTopic,
} from "../../Redux/reducers/interfaceSettingsSlice";
import {
  selectConversationSummaries,
} from "../../Redux/reducers/userSettingsReducer";

import { useWindowSize } from "../../hooks/useWindowSize";
import { getWorkspaceSize } from "../../agent/workspace";
import { sortConversations } from "../../utils/conversationSort";
import { formatBytes } from "../../utils/formatBytes";
import { isAgentsEnabled, isArcanasEnabled } from "../../utils/modules";
import {
  formatCompactDate,
  formatModifiedTime,
  formatRelativeTime,
  groupConversationsByCreationDate,
  groupConversationsByDate,
} from "../../utils/conversationDates";
import TopicList, {
  CREATED_TOPIC_ID,
  DATE_TOPIC_ID,
  UNSORTED_TOPIC_ID,
  dateBucketCollapseId,
} from "./TopicList";
import TopicCreateBubble from "./TopicCreateBubble";
import {
  dropConversationOnTopic,
  dropConversationOnWorkspace,
  setChatDragData,
} from "./chatDrop";
import { dropAgentSessionOnWorkspace } from "./sessionDrop";
import { rememberSidebarScroll, restoreSidebarScroll } from "./sidebarScroll";
import { useAnchoredMenuPosition } from "./useAnchoredMenuPosition";
import type { MenuAnchor } from "../../utils/menuPosition";
import { focusFirstMenuItem, handleMenuKeyDown } from "../../utils/menuKeyboard";
import { chatRowTint, neutralRowTint, topicColor } from "./topicColors";
import { SECTION_BOTTOM, SECTION_TOP } from "./sectionSpacing";
import PinnedSection from "./PinnedSection";
import { showAdvancedSidebarSections } from "./sidebarVisibility";
import SidebarUserCard from "./SidebarUserCard";
import UserContainer, { getUserInitials } from "../Header/UserContainer";
import { usePanelLayout } from "../../hooks/usePanelLayout";
import { useExperience } from "../../hooks/useExperience";
import { experienceLevelIcon } from "./experienceLevelIcon";
import AiServicesMenu from "./AiServicesMenu";
import { useToast } from "../../hooks/useToast";
import SidebarUsageSummary from "../../modals/UserSettings/SidebarUsageSummary";
import ShortcutTooltip from "./ShortcutTooltip";
import Tooltip from "../Others/Tooltip";
import ChattyLogo from "../Others/ChattyLogo";
import BrandLogo from "../Others/BrandLogo";
import ImportChatButton from "./Buttons/ImportChatButton";
import ImportPersonaButton from "./Buttons/ImportPersonaButton";
import NewChatButton from "./Buttons/NewChatButton";
import SummarizeChatButton from "./Buttons/SummarizeChatButton";
import ExportChatButton from "./Buttons/ExportChatButton";
import DeleteChatButton from "./Buttons/DeleteChatButton";
import RenameChatButton from "./Buttons/RenameChatButton";
import TutorialStatus from "../Others/TutorialStatus";
import WorkspaceList from "../Workspace/WorkspaceList";
import AgentList from "./AgentList";
import ArcanaList from "./ArcanaList";
import CourseList from "./CourseList";
import McpServerList from "./McpServerList";
import BrowserExtensionList from "./BrowserExtensionList";
import { useBrand } from "../../config/BrandProvider";
import { brandFeatureFlag } from "../../config/brandFeatures";
import { isFeatureEnabled } from "../../config/deployment";
import { isBrandExternalAllowed } from "../../config/brandPolicy";

export default function SidebarContent({
  localState,
  setLocalState,
  handleNewConversation,
  activeWorkspaceId = null,
  userData,
  modelsData,
}: {
  localState: any;
  setLocalState: (state: any) => void;
  handleNewConversation: (folderId?: string | null) => Promise<void>;
  /** Workspace the new-chat and import actions create their chat in. */
  activeWorkspaceId?: string | null;
  userData?: any;
  modelsData?: any;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { openModal } = useModal();
  const { t, i18n } = useTranslation();
  const { notifyError } = useToast();
  const { brand } = useBrand();
  // GAIA shows courses as a sidebar section instead of hiding them behind the
  // persona library. The flag is brand data, so a deployment that does not ship
  // the brand never renders the section.
  const showCourses = brandFeatureFlag("courses", brand);
  const currentConversationId = localState?.id;
  const showUsageInSidebar = useSelector(selectShowUsageInSidebar);
  const isDark = useSelector(selectDarkMode);
  const conversationSort = useSelector(selectConversationSort);
  const conversationGrouping = useSelector(selectConversationGrouping);
  const summariesEnabled = useSelector(selectConversationSummaries);
  // The experience level decides whether the integration areas are visible;
  // the brand/deployment/role ceilings decide the maximum, not the stored
  // preference. Edit switches are resolved per area and checked by each list.
  const experience = useExperience(userData);
  const LevelIcon = experienceLevelIcon(experience.level);
  const advancedMode = experience.seesAdvancedAreas;
  // The level decides what may appear; the Advanced interface choices can only
  // remove a piece that is already allowed. Agents stay off the sidebar until
  // Advanced, where their edit switches also live.
  const showWorkspaceSection =
    isFeatureEnabled("workspaces") &&
    experience.seesWorkspaces &&
    experience.ui.workspaces;
  const sections = showAdvancedSidebarSections(
    advancedMode,
    isAgentsEnabled(),
    isArcanasEnabled(),
  );
  const showAgents = sections.agents && experience.seesAgents && experience.ui.agents;
  const showMcpServers = sections.mcpServers && experience.ui.mcp_servers;
  const showArcanas = sections.arcanas && experience.ui.arcanas;
  const collapsedTopicIds = useSelector(selectCollapsedTopics) ?? [];
  const chatsCollapsed = collapsedTopicIds.includes("__chats__");

  const { isDesktop, windowWidth } = useWindowSize();
  const { isCompact, isShort } = usePanelLayout();
  // Below this the sidebar is an overlay drawer (see Sidebar.jsx), which leaves
  // an anchored bubble nowhere to go — those widths keep the dialog.
  const sidebarIsDocked = windowWidth >= 1081;
  const conversations = useConversationList() || [];
  const folders = useFolderList() || [];
  const [conversationSizes, setConversationSizes] = useState<
    Record<string, number>
  >({});
  const [sizeRefresh, setSizeRefresh] = useState(0);
  const conversationIds = useMemo(
    () =>
      conversations
        .map((conversation) => conversation.id)
        .sort()
        .join("|"),
    [conversations],
  );

  useEffect(() => {
    const refresh = () => setSizeRefresh((value) => value + 1);
    window.addEventListener("chatai:message-complete", refresh);
    return () =>
      window.removeEventListener("chatai:message-complete", refresh);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (conversations.length === 0) {
      setConversationSizes({});
      return;
    }
    void Promise.all(
      conversations.map(async (conversation) => {
        const size = await getWorkspaceSize(conversation.id);
        return [conversation.id, size] as const;
      }),
    ).then((entries) => {
      if (!cancelled) setConversationSizes(Object.fromEntries(entries));
    });
    return () => {
      cancelled = true;
    };
  }, [conversationIds, sizeRefresh]);

  const conversationsWithSize = useMemo(
    () =>
      conversations.map((conversation) => ({
        ...conversation,
        storageSize: conversationSizes[conversation.id] ?? 0,
      })),
    [conversations, conversationSizes],
  );

  const orderedConversations = useMemo(
    () =>
      sortConversations(
        conversationsWithSize,
        conversationGrouping === "size" ? "size_desc" : conversationSort,
        t("conversation.untitled", { defaultValue: "Untitled Chat" }),
      ),
    [conversationsWithSize, conversationSort, conversationGrouping, t],
  );

  // A course chat belongs to its course, not to the Chats section. The id lives
  // on the conversation's persona, which the course page writes when it starts
  // the chat.
  const courseConversations = useMemo(
    () =>
      orderedConversations.filter((conv) =>
        Boolean(String(conv.persona?.courseId ?? "").trim()),
      ),
    [orderedConversations],
  );
  const chatConversations = useMemo(
    () =>
      orderedConversations.filter(
        (conv) => !String(conv.persona?.courseId ?? "").trim(),
      ),
    [orderedConversations],
  );

  // Course chats grouped by their course id. CourseList renders these directly
  // under their course, including chats of courses the user no longer follows.
  const conversationsByCourse = useMemo(() => {
    const grouped = new Map<string, any[]>();
    courseConversations.forEach((conv) => {
      const courseId = String(conv.persona?.courseId ?? "").trim();
      if (!courseId) return;
      const bucket = grouped.get(courseId);
      if (bucket) bucket.push(conv);
      else grouped.set(courseId, [conv]);
    });
    return grouped;
  }, [courseConversations]);

  const pinnedConversations = useMemo(
    () => chatConversations.filter((conv) => conv.pinned),
    [chatConversations],
  );
  const groupableConversations = useMemo(
    () => chatConversations.filter((conv) => !conv.pinned),
    [chatConversations],
  );
  const pinnedTopics = useMemo(
    () => folders.filter((folder) => folder.pinned),
    [folders],
  );
  const unpinnedFolders = useMemo(
    () => folders.filter((folder) => !folder.pinned),
    [folders],
  );
  const pinnedTopicIds = useMemo(
    () => new Set(pinnedTopics.map((folder) => folder.id)),
    [pinnedTopics],
  );
  // Conversations inside a pinned topic are shown with that topic in the
  // pinned area, so they must not appear a second time in date buckets.
  const dateGroupableConversations = useMemo(
    () =>
      groupableConversations.filter(
        (conv) => !conv.folderId || !pinnedTopicIds.has(conv.folderId),
      ),
    [groupableConversations, pinnedTopicIds],
  );

  // have an own state of selected Conversation id to update the ui smoothly
  const [selectedConversationId, setSelectedConversationId] = useState(currentConversationId);
  const [hoveredId, setHoveredId] = useState(null);
  const [draggingConversationId, setDraggingConversationId] = useState<
    string | null
  >(null);
  // Set while a chat row is dragged out of a workspace row, so the drop can
  // detach it from that workspace.
  const [draggingWorkspaceId, setDraggingWorkspaceId] = useState<string | null>(
    null,
  );
  const [dragOverTopicId, setDragOverTopicId] = useState<string | null>(null);

  useEffect(() => {
    if (localState?.id) {
      setSelectedConversationId(currentConversationId);
    }
  }, [localState, currentConversationId]);

  const [searchQuery, setSearchQuery] = useState("");
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const hasSearch = normalizedSearch.length > 0;
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchVisible = searchOpen || hasSearch;

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }, []);

  const closeSearch = useCallback(() => {
    setSearchQuery("");
    setSearchOpen(false);
  }, []);

  const [activeMenu, setActiveMenu] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const menuRef = useRef(null);
  const menuButtonRefs = useRef({}); // Add refs for menu buttons
  const menuPosition = useAnchoredMenuPosition(
    menuRef,
    menuAnchor,
    Boolean(activeMenu),
  );

  // The sticky chats header only casts a shadow while the list is scrolled
  // underneath it. At rest every sidebar section then has the same flat edge.
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [chatsHeaderElevated, setChatsHeaderElevated] = useState(false);
  const syncChatsHeaderShadow = useCallback(() => {
    const container = scrollContainerRef.current;
    // Opening a topic or workspace row replaces this page, and with it this
    // component, so the offset is kept outside it (see ./sidebarScroll).
    rememberSidebarScroll(container);
    setChatsHeaderElevated((container?.scrollTop ?? 0) > 0);
  }, []);

  // The list is new after such a navigation. Restore the offset before paint,
  // and keep retrying while the first render still shows an empty list.
  const scrollRestorePending = useRef(true);
  useLayoutEffect(() => {
    if (!scrollRestorePending.current) return;
    if (!restoreSidebarScroll(scrollContainerRef.current)) return;
    scrollRestorePending.current = false;
    syncChatsHeaderShadow();
  });

  const visibleConversations = useMemo(() => {
    if (!hasSearch) return chatConversations;
    return chatConversations.filter((conv) => {
      const title =
        conv.title ||
        t("conversation.untitled", { defaultValue: "Untitled Chat" });
      return title.toLowerCase().includes(normalizedSearch);
    });
  }, [chatConversations, hasSearch, normalizedSearch, t]);

  const conversationsByTopic = useMemo(() => {
    const grouped = new Map<string, any[]>();
    folders.forEach((folder) => grouped.set(folder.id, []));
    groupableConversations.forEach((conv) => {
      const bucket = conv.folderId ? grouped.get(conv.folderId) : undefined;
      if (bucket) bucket.push(conv);
    });
    return grouped;
  }, [groupableConversations, folders]);

  // Conversations with no topic — plus any whose topic has since disappeared,
  // so a stale folderId can never hide a conversation from the sidebar.
  const unsortedConversations = useMemo(() => {
    const known = new Set(folders.map((folder) => folder.id));
    return groupableConversations.filter(
      (conv) => !conv.folderId || !known.has(conv.folderId),
    );
  }, [groupableConversations, folders]);

  // The colour a chat wears when it is the open one: its own topic's, or the
  // unsorted bucket's slate. Every list — under a topic, in a pinned group, in
  // a date bucket, in the search results — asks this map, so the selected row
  // is never the neutral grey.
  const topicHexByConversation = useMemo(() => {
    const hexByFolder = new Map<string, string>();
    folders.forEach((folder) =>
      hexByFolder.set(folder.id, topicColor(folder).hex),
    );
    const unsortedHex = isDark ? "#94A3B8" : "#64748B";
    const map = new Map<string, string>();
    orderedConversations.forEach((conv) => {
      const hex = conv.folderId ? hexByFolder.get(conv.folderId) : undefined;
      map.set(conv.id, hex ?? unsortedHex);
    });
    return map;
  }, [orderedConversations, folders, isDark]);

  const dateGroups = useMemo(
    () => groupConversationsByDate(dateGroupableConversations),
    [dateGroupableConversations],
  );

  const creationDateGroups = useMemo(
    () => groupConversationsByCreationDate(dateGroupableConversations),
    [dateGroupableConversations],
  );

  // Date-based groupings start with every bucket collapsed when the user opens
  // them, while later chat updates keep the user's expand/collapse choices.
  const collapsedGroupingRef = useRef<string | null>(null);
  useEffect(() => {
    if (conversationGrouping === "topic") {
      collapsedGroupingRef.current = null;
      return;
    }
    const groups =
      conversationGrouping === "date" ? dateGroups : creationDateGroups;
    if (groups.length === 0) return;
    if (collapsedGroupingRef.current === conversationGrouping) return;
    const parentId =
      conversationGrouping === "date" ? DATE_TOPIC_ID : CREATED_TOPIC_ID;
    dispatch(
      collapseTopics(
        groups.map((group) => dateBucketCollapseId(parentId, group.key)),
      ),
    );
    collapsedGroupingRef.current = conversationGrouping;
  }, [
    conversationGrouping,
    dateGroups,
    creationDateGroups,
    dispatch,
  ]);

  const noSearchResults = hasSearch && visibleConversations.length === 0;

  const handleConversationDragStart = useCallback(
    (event: DragEvent<HTMLDivElement>, conversationId: string) => {
      setChatDragData(event.dataTransfer, conversationId);
      setDraggingConversationId(conversationId);
      setDraggingWorkspaceId(null);
      setDragOverTopicId(null);
    },
    [],
  );

  // A chat row inside a workspace row: the same drag, but it also remembers the
  // workspace it came from so dropping it elsewhere detaches it.
  const handleWorkspaceChatDragStart = useCallback(
    (conversationId: string, workspaceId: string) => {
      setDraggingConversationId(conversationId);
      setDraggingWorkspaceId(workspaceId);
      setDragOverTopicId(null);
    },
    [],
  );

  const handleConversationDragEnd = useCallback(() => {
    setDraggingConversationId(null);
    setDraggingWorkspaceId(null);
    setDragOverTopicId(null);
  }, []);

  const handleTopicDrop = useCallback(
    async (targetId: string) => {
      if (!draggingConversationId) return;

      const conversation = orderedConversations.find(
        (conv) => conv.id === draggingConversationId,
      );
      if (!conversation) {
        setDraggingConversationId(null);
        setDraggingWorkspaceId(null);
        setDragOverTopicId(null);
        return;
      }

      // The Unsorted row is virtual, so dropping on it clears the topic.
      const nextFolderId = targetId === UNSORTED_TOPIC_ID ? null : targetId;

      try {
        await dropConversationOnTopic({
          conversationId: draggingConversationId,
          currentFolderId: conversation.folderId ?? null,
          targetFolderId: nextFolderId,
          sourceWorkspaceId: draggingWorkspaceId,
        });
      } catch (error) {
        console.error("Failed to move conversation via drag & drop", error);
        notifyError(t("folders.error_generic"));
      } finally {
        setDraggingConversationId(null);
        setDraggingWorkspaceId(null);
        setDragOverTopicId(null);
      }
    },
    [
      orderedConversations,
      draggingConversationId,
      draggingWorkspaceId,
      notifyError,
      t,
    ],
  );

  // Dropping a chat on a workspace row attaches it. A chat dragged out of
  // another workspace moves instead of being attached to both.
  const handleWorkspaceDrop = useCallback(
    async ({
      conversationId,
      targetWorkspaceId,
      sourceWorkspaceId,
    }: {
      conversationId: string;
      targetWorkspaceId: string;
      sourceWorkspaceId: string | null;
    }) => {
      try {
        await dropConversationOnWorkspace({
          conversationId,
          targetWorkspaceId,
          sourceWorkspaceId,
        });
      } catch (error) {
        console.error("Failed to attach conversation via drag & drop", error);
        notifyError(t("workspace.attach_chat_error"));
      } finally {
        setDraggingConversationId(null);
        setDraggingWorkspaceId(null);
        setDragOverTopicId(null);
      }
    },
    [notifyError, t],
  );

  // Dropping an agent session on a workspace row attaches the session there.
  // A session dragged out of another workspace moves instead of being
  // attached to both.
  const handleWorkspaceSessionDrop = useCallback(
    async ({
      agentId,
      sessionId,
      targetWorkspaceId,
      sourceWorkspaceId,
    }: {
      agentId: string;
      sessionId: string;
      targetWorkspaceId: string;
      sourceWorkspaceId: string | null;
    }) => {
      try {
        await dropAgentSessionOnWorkspace({
          agentId,
          sessionId,
          targetWorkspaceId,
          sourceWorkspaceId,
        });
      } catch (error) {
        console.error("Failed to attach session via drag & drop", error);
        notifyError(t("workspace.attach_session_error"));
      }
    },
    [notifyError, t],
  );

  function onClose() {
    dispatch(toggleSidebar());
  }

  const [createTopicAnchor, setCreateTopicAnchor] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const handleCreateFolder = (anchor: { x: number; y: number }) => {
    if (sidebarIsDocked) {
      setCreateTopicAnchor(anchor);
      return;
    }
    openModal("createFolder");
  };

  const handleRenameFolder = (folder: {
    id: string;
    name: string;
    color?: string;
    icon?: string;
    memoryGroupId?: string | null;
  }) => {
    openModal("renameFolder", {
      folderId: folder.id,
      initialName: folder.name,
      initialColor: folder.color ?? null,
      initialIcon: folder.icon ?? null,
      initialMemoryGroupId: folder.memoryGroupId ?? null,
    });
  };

  const handleDeleteFolder = (folder: { id: string; name: string }) => {
    openModal("deleteFolder", {
      folderId: folder.id,
      folderName: folder.name,
    });
  };

  // Removing every unsorted chat deletes the chats themselves, so it goes
  // through a confirmation dialog instead of acting on the menu click.
  const handleDeleteUnsortedChats = (conversations: any[]) => {
    if (!conversations?.length) return;
    openModal("deleteUnsortedChats", {
      conversations,
      currentConversationId,
    });
  };

  const handleTogglePinned = async (conv: { id: string; pinned?: boolean }) => {
    if (!conv) return;
    try {
      await setConversationPinned(conv.id, !conv.pinned);
    } catch (error) {
      console.error("Failed to update pinned state", error);
      notifyError(t("folders.error_generic"));
    }
  };

  const handleToggleTopicPinned = async (topic: {
    id: string;
    pinned?: boolean;
  }) => {
    if (!topic) return;
    try {
      await setFolderPinned(topic.id, !topic.pinned);
    } catch (error) {
      console.error("Failed to update topic pinned state", error);
      notifyError(t("folders.error_generic"));
    }
  };

  const handleGroupingChange = (
    grouping: "topic" | "date" | "created" | "size",
  ) => {
    dispatch(setConversationGrouping(grouping));
    if (grouping === "topic" || grouping === "size") return;
    const groups = grouping === "date" ? dateGroups : creationDateGroups;
    const parentId = grouping === "date" ? DATE_TOPIC_ID : CREATED_TOPIC_ID;
    dispatch(
      collapseTopics(
        groups.map((group) => dateBucketCollapseId(parentId, group.key)),
      ),
    );
  };

  const handleMoveConversation = (conv) => {
    if (!conv) return;
    openModal("moveChat", {
      conversationId: conv.id,
      conversationTitle: conv.title || "Untitled Chat",
      currentFolderId: conv.folderId ?? null,
      folders,
      localState,
      setLocalState,
    });
  };

  const highlightText = (text?: string | null) => {
    const value =
      text ||
      t("conversation.untitled", { defaultValue: "Untitled Chat" });
    if (!hasSearch) return value;
    const escapeRegExp = (str: string) =>
      str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(${escapeRegExp(normalizedSearch)})`, "ig");
    const parts = value.split(regex);
    return parts.map((part, index) => {
      if (part.toLowerCase() === normalizedSearch) {
        return (
          <mark
            key={`highlight-${index}`}
            className="bg-warning/30 text-base-content px-0.5 rounded-sm"
          >
            {part}
          </mark>
        );
      }
      return <span key={`text-${index}`}>{part}</span>;
    });
  };

  const handleSelectConversation = (id) => {
    if (id === currentConversationId) return;
    setSelectedConversationId(id); // update selected now for nicer user interaction
    // A chat that lives in a workspace opens its Files panel too; a plain chat has no panel.
    navigate(`/chat/${id}`, { state: { openWorkspacePanel: true } });
    if (!isDesktop) {
      onClose();
    }
  };

  const handleOpenTopic = (topicId: string) => {
    navigate(`/topic/${topicId}`);
    if (!isDesktop) {
      onClose();
    }
  };

  const handleTitleDoubleClick = (e, conv) => {
    e.stopPropagation(); // Prevent conversation selection
    e.preventDefault();

    // Only enable double-click rename on desktop
    if (!isDesktop) return;

    openModal("renameChat", {
      id: conv.id,
      currentTitle: conv.title || "Untitled Chat",
      localState: localState,
      setLocalState: setLocalState,
    });
  };

  const openMenu = (e, convId) => {
    e.stopPropagation();
    e.preventDefault();
    if (activeMenu === convId) {
      setActiveMenu(null);
      return;
    }

    // Get button position first (while e.currentTarget is still valid)
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuAnchor({
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      left: rect.left,
    });
    setActiveMenu(convId);
  };

  const closeMenu = () => {
    setActiveMenu(null);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Check if click is on menu or any menu button
      const clickedOnMenuButton = Object.values(menuButtonRefs.current).some(
        (ref) => ref && ref.contains(event.target),
      );

      if (
        menuRef.current &&
        !menuRef.current.contains(event.target) &&
        !clickedOnMenuButton
      ) {
        closeMenu();
      }
    };

    if (activeMenu) {
      // Use a slight delay to avoid immediate firing
      setTimeout(() => {
        document.addEventListener("mousedown", handleClickOutside);
      }, 0);

      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [activeMenu]);

  // Close menu on escape key and move focus into the menu when it opens.
  useEffect(() => {
    if (!activeMenu) return undefined;
    focusFirstMenuItem(menuRef.current);
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        closeMenu();
      }
    };
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [activeMenu]);

  const renderConversationRow = (conv, options = {}) => {
    if (!conv) return null;
    const id = conv.id;
    const isActive = id === selectedConversationId;
    const isHovered = hoveredId === id;
    const isMenuOpen = activeMenu === id;
    const isDragging = draggingConversationId === id;
    const summary = summariesEnabled ? (conv.summary ?? "").trim() : "";
    const showSummary = summary.length > 0;
    const showCreated = options.showCreated === true;
    const showDateModified = options.showModified === true;
    const leadingDash = options.leadingDash === true;
    // A chat listed under a topic or a workspace takes that group's colour, so
    // its selected state is a tint of the group, never the neutral grey. It
    // also runs edge to edge between the group's two coloured rules.
    const accentHex = options.accentHex ?? topicHexByConversation.get(id);
    // A row inside a topic's or a workspace's four-pixel rails runs edge to
    // edge between them; nowhere else has rules to sit between.
    const flush = options.flush === true;
    const accentStyle = accentHex
      ? options.neutral
        ? {
            // Chats under Unsorted Chats follow that group's near-transparent scale.
            "--chat-tint": neutralRowTint(isDark, { active: true, chat: true }),
            "--chat-tint-hover": neutralRowTint(isDark, {
              hover: true,
              chat: true,
            }),
          }
        : {
            "--chat-tint": chatRowTint(accentHex, isDark, { active: true }),
            "--chat-tint-hover": chatRowTint(accentHex, isDark, { hover: true }),
          }
      : undefined;
    const showDates =
      !showCreated &&
      (showDateModified || (isActive && options.showMetadata !== false));
    const modifiedTimestamp = conv.lastModified ?? conv.createdAt;
    const modified = showDateModified
      ? formatModifiedTime(modifiedTimestamp, i18n.language)
      : formatRelativeTime(modifiedTimestamp, i18n.language);
    const storageSize = conv.storageSize ?? conversationSizes[id] ?? 0;
    const storageLabel = storageSize > 0 ? formatBytes(storageSize) : "";
    const metadata = [
      showDates ? t("folders.modified", { date: modified }) : "",
      storageLabel,
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <ShortcutTooltip
        key={id}
        label={summary}
        position="right"
        enterDelay={350}
        multiline
        disabled={!showSummary}
        containerClassName="block w-full"
      >
        <div
          onClick={() => handleSelectConversation(id)}
          draggable
          onMouseEnter={() => setHoveredId(id)}
          onMouseLeave={() => setHoveredId(null)}
          onDragStart={(event) => handleConversationDragStart(event, id)}
          onDragEnd={handleConversationDragEnd}
          className={`sidebar-wrapper group relative px-2 py-1 touch-manipulation border border-transparent ${
            flush ? "-mx-2" : ""
          } ${flush || isActive ? "" : "rounded-xl"} ${
            isActive
              ? accentHex
                ? "bg-[var(--chat-tint)] text-base-content"
                : "bg-base-200 text-base-content"
              : accentHex
                ? "text-base-content hover:bg-[var(--chat-tint-hover)] transition-all duration-100"
                : "text-base-content hover:bg-base-200 transition-all duration-100"
          } ${isDragging ? "border-accent/60 bg-accent/10 dark:bg-accent/20" : ""}`}
          data-current={isActive ? "true" : "false"}
          style={{
            WebkitTapHighlightColor: "transparent",
            minHeight: "16px",
            ...accentStyle,
          }}
        >
          {/* Title container */}
          <div className="flex items-center h-full w-full group">
            {leadingDash && (
              // Sits exactly where a topic's collapse button sits: that row has
              // px-1 plus the button's p-1, this row has px-2, so the slot is
              // pulled 4px left and keeps the same 20px footprint.
              <span
                aria-hidden="true"
                className="-ml-1 mr-2 flex h-5 w-5 shrink-0 select-none items-center justify-center text-xs leading-none text-base-content/70"
              >
                -
              </span>
            )}
            <div
              className="flex-1 overflow-hidden min-w-0"
              title={showSummary ? undefined : conv.title || "Untitled Chat"}
              onDoubleClick={(e) => handleTitleDoubleClick(e, conv)}
              style={{ cursor: isDesktop ? "text" : "pointer" }}
            >
              <div className="flex items-center gap-2">
                <div className="truncate text-xs leading-relaxed cursor-pointer flex-1">
                  {highlightText(conv.title)}
                </div>
                {showCreated && conv.createdAt ? (
                  <span className="shrink-0 text-[10px] leading-tight text-base-content/70">
                    {formatCompactDate(conv.createdAt, i18n.language)}
                  </span>
                ) : null}
              </div>
              {metadata && (
                <div
                  className="truncate text-[10px] leading-tight text-base-content/70"
                  title={
                    storageSize > 0
                      ? t("folders.storage_size", {
                          size: formatBytes(storageSize),
                        })
                      : undefined
                  }
                >
                  {metadata}
                </div>
              )}
            </div>

            {/* Dropdown Menu Button */}
            <div
              className={`transition-opacity duration-200 focus-within:opacity-100 touch:opacity-100 ${
                window.innerWidth < 1024 || isHovered || isActive || isMenuOpen
                  ? "opacity-100"
                  : "opacity-0"
              } group-hover:opacity-100`}
            >
              <button
                type="button"
                ref={(el) => (menuButtonRefs.current[id] = el)}
                onClick={(e) => openMenu(e, id)}
                data-guide="conversation-menu"
                aria-label={t("folders.conversation_options")}
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                aria-controls={isMenuOpen ? `conversation-menu-${id}` : undefined}
                className={`p-1.5 hover:bg-base-300 rounded-lg transition-all duration-200 touch-manipulation flex items-center justify-center 
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 hover:scale-110 active:scale-95 cursor-pointer`}
                style={{
                  WebkitTapHighlightColor: "transparent",
                }}
              >
                <OverflowMenuVertical size={16} className="text-base-content/70" />
              </button>
            </div>
          </div>
        </div>
      </ShortcutTooltip>
    );
  };

  const activeConversation = orderedConversations.find(
    (conv) => conv.id === activeMenu,
  );

  // Shared by the pinned section and the chats list; each renders its own half.
  const topicListProps = {
    topics: unpinnedFolders,
    pinnedTopics,
    pinnedConversations,
    conversationsByTopic,
    unsortedConversations,
    sizeConversations: dateGroupableConversations,
    onCreateTopic: handleCreateFolder,
    onRenameTopic: handleRenameFolder,
    onDeleteTopic: handleDeleteFolder,
    onToggleTopicPinned: handleToggleTopicPinned,
    onDeleteUnsortedChats: handleDeleteUnsortedChats,
    onOpenTopic: handleOpenTopic,
    onNewConversation: handleNewConversation,
    draggingConversationId,
    dragOverTopicId,
    onDragEnterTopic: setDragOverTopicId,
    onDragLeaveTopic: (topicId: string) =>
      setDragOverTopicId((current) => (current === topicId ? null : current)),
    onDropTopic: handleTopicDrop,
    renderConversationRow,
    dateGroups,
    creationDateGroups,
    isDark,
    grouping: conversationGrouping,
  };

  // The landscape sheet keeps the brand, the user and Chatty on the left and
  // centres the content actions (new chat and the two imports) in the rest of
  // the bar.
  const compactUserButton = (
    <button
      type="button"
      onClick={() =>
        openModal("userSettings", { localState, userData, modelsData })
      }
      aria-label={[
        t("user_settings.title"),
        getUserInitials(userData?.username),
      ]
        .filter(Boolean)
        .join(": ")}
      title={t("user_settings.title")}
      data-guide="user-settings"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
    >
      <UserContainer
        localState={localState}
        userData={userData}
        modelsData={modelsData}
        interactive={false}
      />
    </button>
  );

  const compactLevelButton = (
    <button
      type="button"
      data-guide="experience-level-button"
      onClick={() =>
        openModal("userSettings", {
          localState,
          userData,
          modelsData,
          initialTab: "advanced",
        })
      }
      aria-label={t("user_settings.experience.open_settings")}
      title={t("user_settings.experience.open_settings")}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base-content/60 transition-colors hover:bg-base-200 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
    >
      <LevelIcon size={16} aria-hidden="true" />
    </button>
  );

  const compactLeftActions = (
    <>
      {compactUserButton}
      {compactLevelButton}
      {isFeatureEnabled("meta_chat") && (
        <Tooltip text={t("meta_chat.help_tooltip")}>
          <button
            type="button"
            onClick={() => navigate("/meta")}
            data-guide="meta-chat"
            aria-label={t("meta_chat.help_label")}
            title={t("meta_chat.help_label")}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
              location.pathname === "/meta"
                ? "bg-accent/10 text-accent"
                : "text-base-content/80 hover:bg-base-200 hover:text-base-content"
            }`}
          >
            <ChattyLogo className="h-5 w-5" />
          </button>
        </Tooltip>
      )}
    </>
  );

  const compactActions = (
    <div
      data-guide="sidebar-compact-actions"
      className="flex min-w-0 flex-1 items-center justify-center gap-0.5"
    >
      <NewChatButton
        topicId={localState?.folderId}
        variant="icon"
        onNewConversation={handleNewConversation}
      />
      <ImportPersonaButton
        topicId={localState?.folderId}
        workspaceId={activeWorkspaceId}
        variant="icon"
      />
      <ImportChatButton
        topicId={localState?.folderId}
        workspaceId={activeWorkspaceId}
        variant="icon"
      />
    </div>
  );

  return (
    <div
      className="flex flex-col select-none h-full w-full transition-all duration-200 ease-in-out"
      style={{
        WebkitTapHighlightColor: "transparent",
      }}
    >
      {/* Header with close button. A landscape short sheet puts the brand,
          help, new chat, imports and the user in this same row; the list gets
          the rest of the height. */}
      <div
        className={`flex items-center justify-between gap-1 ${
          isShort ? "px-1.5 py-1" : "gap-2 px-3 pb-2 pt-3"
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-0.5">
          {/* The compact top bar no longer carries the brand mark, so the sheet
              owns it. On desktop the Ai services menu takes the same slot. */}
          {isDesktop && !isShort ? (
            <AiServicesMenu />
          ) : (
            <BrandLogo
              variant="mark"
              className={`w-auto shrink-0 object-contain ${
                isShort ? "h-6 max-w-[6rem]" : "h-8 max-w-[9rem]"
              }`}
            />
          )}
          {isCompact && compactLeftActions}
          {isCompact && compactActions}
        </div>
        <ShortcutTooltip
          label={t("sidebar.close_sidebar")}
          position="left"
          enterDelay={150}
        >
          <button
            type="button"
            onClick={onClose}
            data-guide="close-sidebar"
            aria-label={t("sidebar.close_sidebar")}
            className={`cursor-pointer hover:bg-base-300 rounded-2xl transition-all duration-200 flex items-center justify-center text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 ${
              isShort ? "p-1.5" : "p-2.5"
            }`}
          >
            <ChevronLeft size={20} />
          </button>
        </ShortcutTooltip>
      </div>

      {!isCompact && (
        <>
          {isFeatureEnabled("meta_chat") && (
            <div className="px-1 pb-1">
              <Tooltip text={t("meta_chat.help_tooltip")}>
                <button
                  type="button"
                  onClick={() => navigate("/meta")}
                  data-guide="meta-chat"
                  className={`flex min-h-8 w-full items-center gap-1.5 rounded-lg py-1 pl-4 pr-1.5 text-left text-xs transition ${
                    location.pathname === "/meta"
                      ? "bg-accent/10 text-accent"
                      : "text-base-content/80 hover:bg-base-200 hover:text-base-content"
                  }`}
                >
                  <ChattyLogo className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 truncate font-medium">
                    {t("meta_chat.help_label")}
                  </span>
                </button>
              </Tooltip>
            </div>
          )}

          <div className="flex items-center justify-between gap-1 px-3 pb-0">
            <NewChatButton
              topicId={localState?.folderId}
              variant={"sidebar"}
              onNewConversation={handleNewConversation}
            />
            <div className="flex items-center justify-between gap-1">
              <ImportPersonaButton
                topicId={localState?.folderId}
                workspaceId={activeWorkspaceId}
                variant={"sidebar"}
              />
              <ImportChatButton
                topicId={localState?.folderId}
                workspaceId={activeWorkspaceId}
                variant={"sidebar"}
              />
            </div>
          </div>
        </>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        {isFeatureEnabled("tutorials") && (
          <div className="px-3 pb-1">
            <TutorialStatus />
          </div>
        )}
        <div
          ref={scrollContainerRef}
          onScroll={syncChatsHeaderShadow}
          data-guide="sidebar-list"
          className="flex-1 overflow-y-auto overflow-x-hidden"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {!hasSearch && experience.ui.pinned && (
            <PinnedSection
              chatCount={pinnedTopics.length + pinnedConversations.length}
              showAgents={showAgents}
              showWorkspaces={showWorkspaceSection}
            >
              <TopicList {...topicListProps} variant="pinned" />
              {showWorkspaceSection && (
                <WorkspaceList
                  variant="pinned"
                  onNavigate={onClose}
                  draggingConversationId={draggingConversationId}
                  onChatDragStart={handleWorkspaceChatDragStart}
                  onChatDragEnd={handleConversationDragEnd}
                  onChatDrop={handleWorkspaceDrop}
                  onSessionDrop={handleWorkspaceSessionDrop}
                />
              )}
              {showAgents && <AgentList variant="pinned" />}
            </PinnedSection>
          )}
          <div
            className={`sticky top-0 z-20 bg-base-100 px-3 ${SECTION_TOP} ${
              chatsCollapsed && !hasSearch ? SECTION_BOTTOM : "pb-0"
            } ${
              chatsHeaderElevated
                ? "shadow-[0_2px_6px_rgba(15,23,42,0.08)] dark:shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
                : ""
            }`}
          >
          <div className="-mx-2 mb-1 flex min-h-8 items-center gap-1 rounded-lg bg-base-200/70 px-3 py-1">
            <button
              type="button"
              onClick={() => dispatch(toggleTopic("__chats__"))}
              className="flex min-h-6 min-w-0 flex-1 cursor-pointer items-center gap-1 rounded-md text-left text-[11px] font-semibold uppercase tracking-wide text-base-content/70 transition hover:text-base-content"
              aria-expanded={!chatsCollapsed}
            >
              <ChevronDown
                size={12}
                className={`shrink-0 transition-transform ${chatsCollapsed ? "-rotate-90" : ""}`}
              />
              <Chat size={12} className="shrink-0" />
              <span className="truncate">{t("folders.title")}</span>
            </button>
            <span className="text-[11px] font-normal tabular-nums text-base-content/70">
              {chatConversations.length}
            </span>
            {!(chatsCollapsed && !hasSearch) && (
            <div className="flex items-center gap-1">
              <Popover className="relative">
                <PopoverButton
                  aria-label={t("folders.sort_label")}
                  title={t("folders.sort_label")}
                  data-guide="sort-chats"
                  className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-base-content/60 transition hover:bg-base-200 hover:text-base-content"
                >
                  {conversationGrouping === "date" ? (
                    <Calendar size={16} />
                  ) : conversationGrouping === "created" ? (
                    <SortAscending size={16} />
                  ) : (
                    <FolderTree size={16} />
                  )}
                </PopoverButton>
                <PopoverPanel
                  anchor={{ to: "bottom end", gap: 4, padding: 8 }}
                  role="region"
                  aria-label={t("folders.sort_label")}
                  data-guide="sort-menu"
                  className="z-50 w-64 rounded-xl border border-base-300 bg-base-100 p-1 shadow-lg"
                >
                  {({ close }) => (
                    <div role="menu" aria-label={t("folders.sort_label")}>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={conversationGrouping === "topic"}
                        onClick={() => {
                          handleGroupingChange("topic");
                          close();
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                      >
                        <FolderTree size={14} className="shrink-0" />
                        <span className="flex-1 truncate">
                          {t("folders.sort_by_topic")}
                        </span>
                        {conversationGrouping === "topic" && (
                          <Checkmark
                            size={14}
                            className="shrink-0 text-accent"
                          />
                        )}
                      </button>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={conversationGrouping === "date"}
                        onClick={() => {
                          handleGroupingChange("date");
                          close();
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                      >
                        <Calendar size={14} className="shrink-0" />
                        <span className="flex-1 truncate">
                          {t("folders.sort_by_date")}
                        </span>
                        {conversationGrouping === "date" && (
                          <Checkmark
                            size={14}
                            className="shrink-0 text-accent"
                          />
                        )}
                      </button>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={conversationGrouping === "created"}
                        onClick={() => {
                          handleGroupingChange("created");
                          close();
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                      >
                        <SortAscending size={14} className="shrink-0" />
                        <span className="flex-1 truncate">
                          {t("folders.sort_by_created")}
                        </span>
                        {conversationGrouping === "created" && (
                          <Checkmark
                            size={14}
                            className="shrink-0 text-accent"
                          />
                        )}
                      </button>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={conversationGrouping === "size"}
                        onClick={() => {
                          handleGroupingChange("size");
                          close();
                        }}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                      >
                        <DataBase size={14} className="shrink-0" />
                        <span className="flex-1 truncate">
                          {t("folders.sort_by_size")}
                        </span>
                        {conversationGrouping === "size" && (
                          <Checkmark
                            size={14}
                            className="shrink-0 text-accent"
                          />
                        )}
                      </button>
                    </div>
                  )}
                </PopoverPanel>
              </Popover>
              <button
                type="button"
                onClick={() =>
                  openModal("organizeChats", {
                    conversations: chatConversations,
                    folders,
                    localState,
                    setLocalState,
                  })
                }
                data-guide="sort-organize"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-base-content/60 transition hover:bg-base-200 hover:text-base-content"
                aria-label={t("sorter.button")}
                title={t("sorter.button")}
              >
                <ArrangeHorizontal size={16} />
              </button>
              <button
                type="button"
                onClick={openSearch}
                data-guide="search-chats"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-base-content/60 hover:text-base-content hover:bg-base-200 transition cursor-pointer ${
                  searchVisible ? "opacity-0 pointer-events-none" : "opacity-100"
                }`}
                aria-label={t("folders.search_label")}
              >
                <Search size={16} />
              </button>
            </div>
            )}
          </div>
          {(!chatsCollapsed || hasSearch) && (
          <div
            className={`relative overflow-hidden transform-gpu transition-[max-height,opacity,transform,padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              searchVisible
                ? "max-h-16 opacity-100 pt-3 pb-1 translate-y-0"
                : "max-h-0 opacity-0 pt-0 pb-0 -translate-y-1 pointer-events-none"
            }`}
          >
            <div className="relative rounded-xl border border-base-300 bg-base-200 transition">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/70 pointer-events-none" />
              <input
                ref={searchInputRef}
                data-guide="search-input"
                type="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Escape") return;
                  e.preventDefault();
                  if (hasSearch) {
                    setSearchQuery("");
                  } else {
                    setSearchOpen(false);
                  }
                }}
                aria-label={t("folders.search_placeholder")}
                placeholder={t("folders.search_placeholder")}
                className="w-full bg-transparent pl-9 pr-9 py-2 text-xs text-base-content placeholder:text-base-content/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              />
              {searchQuery.length > 0 ? (
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center pr-2 text-base-content/70 hover:text-base-content/70"
                  aria-label={t("folders.clear_search")}
                  onClick={() => setSearchQuery("")}
                >
                  <Close size={16} />
                </button>
              ) : (
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center pr-2 text-base-content/70 hover:text-base-content/70"
                  aria-label={t("common.cancel")}
                  onClick={closeSearch}
                >
                  <Close size={16} />
                </button>
              )}
            </div>
          </div>
          )}
        </div>

          {/* Conversations, grouped by topic */}
          {(!chatsCollapsed || hasSearch) && (
          <div className="pl-3 pr-2 pb-1 space-y-1">
            {hasSearch ? (
              <div className="space-y-1">
                {noSearchResults ? (
                  <div className="text-center text-xs text-base-content/70 py-4">
                    <Trans
                      i18nKey="folders.search_no_results"
                      values={{ query: searchQuery }}
                    />
                  </div>
                ) : (
                  visibleConversations.map((conv) => renderConversationRow(conv))
                )}
              </div>
            ) : (
              <TopicList {...topicListProps} />
            )}
          </div>
          )}
          {!hasSearch && (
            <>
              {showCourses && (
                <CourseList
                  conversationsByCourse={conversationsByCourse}
                  renderConversationRow={renderConversationRow}
                />
              )}
              {showWorkspaceSection && (
                <>
                  <WorkspaceList
                    onNavigate={onClose}
                    draggingConversationId={draggingConversationId}
                    onChatDragStart={handleWorkspaceChatDragStart}
                    onChatDragEnd={handleConversationDragEnd}
                    onChatDrop={handleWorkspaceDrop}
                    onSessionDrop={handleWorkspaceSessionDrop}
                  />
                </>
              )}
              {showArcanas && <ArcanaList />}
              {/* Agents and MCP servers are independent advanced sections. Nesting
                  AgentList inside the MCP gate made the Agents list disappear on a
                  deployment (or brand) that switched MCP servers off. */}
              {showAgents && <AgentList />}
              {showMcpServers &&
                isFeatureEnabled("mcp_servers") &&
                isBrandExternalAllowed("mcp") && <McpServerList />}
              <BrowserExtensionList />
            </>
          )}
        </div>

        {/* Pinned footer: the user block. The short layout already shows the
            avatar in its compact action row, so it does not repeat it here. */}
        {!isCompact && (
          <>
            <div className="mx-2 my-1.5 border-t border-base-300" />
            <div className="bg-base-100 pb-4">
              <div className="flex flex-col gap-1.5 mx-1">
                {showUsageInSidebar && userData && (
                  <SidebarUsageSummary
                    data={userData}
                    onOpenUsage={() =>
                      openModal("userSettings", {
                        localState,
                        userData,
                        modelsData,
                        initialTab: "usage",
                      })
                    }
                  />
                )}
                <SidebarUserCard
                  localState={localState}
                  userData={userData}
                  modelsData={modelsData}
                />
              </div>
            </div>
          </>
        )}
      </div>

      <TopicCreateBubble
        isOpen={createTopicAnchor !== null}
        onClose={() => setCreateTopicAnchor(null)}
        anchor={createTopicAnchor ?? { x: 0, y: 0 }}
      />

      {/* MENU RENDERED OUTSIDE - PORTAL STYLE */}
      {activeMenu &&
        createPortal(
        <div
          ref={menuRef}
          id={`conversation-menu-${activeMenu}`}
          role="menu"
          aria-label={t("folders.conversation_options")}
          onKeyDown={(event) =>
            handleMenuKeyDown(event, {
              onClose: closeMenu,
              trigger: menuButtonRefs.current[activeMenu],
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
          {/* Solid background overlay to hide text */}
          <div
            className="absolute inset-0 bg-base-100 rounded-lg"
            style={{ zIndex: -1 }}
          />

          <div className="p-1 bg-base-100 rounded-lg relative">
            {/* Pin/unpin chat menu item */}
            {activeConversation && (
              <button
                type="button"
                role="menuitem"
                data-guide="pin-chat-menu-item"
                onClick={(e) => {
                  e.stopPropagation();
                  handleTogglePinned(activeConversation);
                  closeMenu();
                }}
                className="group flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-base-content transition-colors hover:bg-base-300"
              >
                {activeConversation.pinned ? (
                  <PinFilled size={14} />
                ) : (
                  <Pin size={14} />
                )}
                {activeConversation.pinned
                  ? t("folders.unpin_action")
                  : t("folders.pin_action")}
              </button>
            )}
            {/* Rename chat menu item */}
            <RenameChatButton
              localState={localState}
              setLocalState={setLocalState}
              variant={"menu"}
              closeMenu={closeMenu}
              convId={activeMenu}
              conversations={orderedConversations}
            />
            {/* Move chat menu item */}
            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                const conv = orderedConversations.find((c) => c.id === activeMenu);
                if (conv) {
                  handleMoveConversation(conv);
                  closeMenu();
                }
              }}
              className="group flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-base-content transition-colors hover:bg-base-300"
            >
              <FolderMoveTo size={14} />
              <Trans i18nKey="folders.move_action" />
            </button>

            {/* Export chat menu item */}
            <ExportChatButton
              localState={localState}
              setLocalState={setLocalState}
              variant={"menu"}
              closeMenu={closeMenu}
              convId={activeMenu}
            />

            {/* Summarize chat menu item - only if active chat */}
            {localState.id == activeMenu && (
              <SummarizeChatButton
                variant={"menu"}
                localState={localState}
                setLocalState={setLocalState}
                closeMenu={closeMenu}
              />
            )}
            
            {/* Delete chat menu item */}
            <DeleteChatButton
              localState={localState}
              setLocalState={setLocalState}
              variant={"menu"}
              closeMenu={closeMenu}
              convId={activeMenu}
              conversations={orderedConversations}
            />
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
