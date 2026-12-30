import { useTranslation } from "react-i18next";
import {
  Popover,
  PopoverButton,
  PopoverPanel,
} from "@headlessui/react";
import {
  Add,
  Bot,
  Checkmark,
  Edit,
  OverflowMenuVertical,
  TrashCan,
  Unlink,
} from "@carbon/icons-react";
import { CloudOff, GitBranch } from "lucide-react";

import {
  deleteAgentSession,
  formatRelativeTime,
  sessionDisplayLabel,
} from "../../agents/agentSessions";
import { useModal } from "../../modals/ModalContext";
import { useToast } from "../../hooks/useToast";
import Tooltip from "../Others/Tooltip";
import ShortcutTooltip from "../Sidebar/ShortcutTooltip";
import {
  clearAgentSessionDrag,
  setAgentSessionDragData,
} from "../Sidebar/sessionDrop";

// A session that belongs to no workspace must still read `has` safely.
const NO_WORKSPACES = new Set();

const SessionRow = ({
  session,
  agent,
  depth,
  active,
  status,
  fallbackStatus,
  lastUserAt,
  ordinal,
  summary,
  workspaces = [],
  sessionWorkspaceIds,
  dragSourceWorkspaceId = null,
  onSelect,
  onRename,
  onClose,
  onDetach,
  onToggleWorkspace,
  subLabel,
}) => {
  const { t } = useTranslation();
  const Icon = depth > 0 ? GitBranch : Bot;
  const effectiveStatus = status || fallbackStatus || "checking";
  const statusClass =
    effectiveStatus === "working"
      ? "bg-warning animate-pulse motion-reduce:animate-none"
      : effectiveStatus === "error"
        ? "bg-error"
        : effectiveStatus === "ready"
          ? "bg-success"
          : "bg-base-content/20";
  const assignedWorkspaceIds =
    sessionWorkspaceIds?.get?.(session.id) ?? NO_WORKSPACES;
  const draggable = Boolean(agent?.id && session?.id);
  const row = (
    <div
      draggable={draggable}
      onDragStart={(event) => {
        setAgentSessionDragData(
          event.dataTransfer,
          agent.id,
          session.id,
          dragSourceWorkspaceId,
        );
      }}
      onDragEnd={() => clearAgentSessionDrag()}
      className={`group flex items-center rounded-md pr-1 transition ${
        active
          ? "bg-base-200 text-base-content"
          : "text-base-content/75 hover:bg-base-200"
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect?.(session)}
        aria-current={active ? "true" : undefined}
        className={`flex min-w-0 flex-1 items-center gap-1.5 py-1 text-left text-[11px] ${
          active ? "font-medium" : ""
        }`}
        style={{ paddingLeft: `${8 + depth * 14}px` }}
        title={summary || undefined}
      >
        <span
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusClass}`}
          title={t(`agents.status_${effectiveStatus}`)}
          aria-label={t(`agents.status_${effectiveStatus}`)}
        />
        <Icon size={11} className="shrink-0 text-base-content/70" />
        <span className="min-w-0 flex-1 truncate">
          {sessionDisplayLabel(agent, session, ordinal)}
        </span>
        {lastUserAt ? (
          <span
            className="shrink-0 text-[9px] tabular-nums text-base-content/70"
            title={t("agents.last_user_message")}
          >
            {formatRelativeTime(lastUserAt)}
          </span>
        ) : null}
        {depth > 0 && (
          <span className="shrink-0 rounded bg-base-300 px-1 text-[9px] text-base-content/60">
            {subLabel}
          </span>
        )}
      </button>
      <Popover className="relative shrink-0">
        <PopoverButton
          className="flex h-5 w-5 items-center justify-center rounded text-base-content/70 opacity-0 transition hover:bg-base-300 hover:text-base-content focus-visible:opacity-100 group-hover:opacity-100 touch:opacity-100"
          title={t("agents.session_options")}
          aria-label={t("agents.session_options")}
        >
          <OverflowMenuVertical size={14} />
        </PopoverButton>
        <PopoverPanel
          anchor={{ to: "bottom end", gap: 4, padding: 8 }}
          className={`z-50 rounded-xl border border-base-300 bg-base-100 p-1 shadow-lg ${
            workspaces.length ? "max-h-72 w-56 overflow-y-auto" : "w-40"
          }`}
        >
          {({ close }) => (
            <>
              {workspaces.length > 0 && (
                <>
                  <div className="px-2 pb-0.5 pt-1 text-[10px] font-semibold uppercase tracking-wide text-base-content/70">
                    {t("agents.attach_to_workspace")}
                  </div>
                  {workspaces.map((workspace) => {
                    const attached = assignedWorkspaceIds.has(workspace.id);
                    return (
                      <button
                        key={workspace.id}
                        type="button"
                        aria-pressed={attached}
                        onClick={() => {
                          close();
                          onToggleWorkspace?.(workspace.id, session, !attached);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                      >
                        <span className="flex w-3 shrink-0 justify-center text-base-content/70">
                          {attached && <Checkmark size={12} />}
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          {workspace.name}
                        </span>
                      </button>
                    );
                  })}
                  <div className="my-1 border-t border-base-300" />
                </>
              )}
              {onDetach && (
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onDetach(session);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
                >
                  <Unlink size={13} />
                  {t("agents.detach_session")}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  close();
                  onRename?.(session);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-base-content/80 transition hover:bg-base-200"
              >
                <Edit size={13} />
                {t("agents.rename_session")}
              </button>
              <button
                type="button"
                onClick={() => {
                  close();
                  onClose?.(session);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-error transition hover:bg-error/10"
              >
                <TrashCan size={13} />
                {t("agents.close_session")}
              </button>
            </>
          )}
        </PopoverPanel>
      </Popover>
    </div>
  );
  if (!summary) return row;
  return (
    <ShortcutTooltip
      label={summary}
      position="right"
      enterDelay={350}
      multiline
      containerClassName="block"
    >
      {row}
    </ShortcutTooltip>
  );
};

export default function AgentSessionList({
  agent,
  tree,
  activeSessionId,
  statuses = {},
  fallbackStatus = "checking",
  lastUserAt = {},
  summaries = {},
  workspaces = [],
  sessionWorkspaceIds,
  /** Workspace the rows are shown in, so a drop elsewhere can move the link. */
  dragSourceWorkspaceId = null,
  onSelect,
  onCreate = undefined,
  onDetach = undefined,
  onToggleWorkspace = undefined,
  creating = false,
  showCreate = true,
  showHeader = true,
  emptyKey = "agents.no_sessions",
  className = "",
}) {
  const { t } = useTranslation();
  const { openModal, confirmAction } = useModal();
  const { notifySuccess, notifyError } = useToast();
  const subLabel = t("agents.subagent_short");
  const roots = tree?.roots ?? [];
  const children = tree?.children ?? new Map();
  const created = (session) =>
    Number(session?.time?.created ?? session?.time?.updated ?? 0);
  const rootOrdinals = new Map(
    [...roots]
      .sort((left, right) => created(left) - created(right))
      .map((session, index) => [session.id, index + 1]),
  );

  const renameSession = (session) => {
    openModal("agentSessionRename", { agent, session });
  };

  const renderSession = (session, depth = 0, ordinal = null) => (
    <div key={session.id}>
      <SessionRow
        agent={agent}
        session={session}
        depth={depth}
        ordinal={ordinal}
        active={activeSessionId === session.id}
        status={statuses[session.id]}
        fallbackStatus={fallbackStatus}
        lastUserAt={lastUserAt[session.id]}
        summary={summaries[session.id]?.summary}
        workspaces={workspaces}
        sessionWorkspaceIds={sessionWorkspaceIds}
        dragSourceWorkspaceId={dragSourceWorkspaceId}
        onSelect={onSelect}
        onRename={renameSession}
        onClose={closeSession}
        onDetach={onDetach}
        onToggleWorkspace={onToggleWorkspace}
        subLabel={subLabel}
      />
      {(children.get(session.id) || []).map((child, index) =>
        renderSession(child, depth + 1, ordinal ? `${ordinal}.${index + 1}` : null),
      )}
    </div>
  );

  const closeSession = (session) => {
    confirmAction(
      {
        warningKey: "warn_close_chat",
        messageKey: "alert.close_agent_session",
        confirmKey: "alert.close_agent_session_yes",
        danger: true,
      },
      async () => {
        try {
          await deleteAgentSession(agent, session, tree);
          notifySuccess(t("agents.session_closed"));
        } catch (reason) {
          notifyError(reason instanceof Error ? reason.message : String(reason));
        }
      },
    );
  };

  return (
    <div
      className={`rounded-lg border border-base-300/70 bg-base-100/40 p-1 ${className}`}
      data-guide="agent-session-list"
    >
      {showHeader && (
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="flex min-w-0 items-center gap-1 truncate text-[10px] font-semibold uppercase tracking-wide text-base-content/70">
            <span className="truncate">
              {t("agents.sessions")}
              {tree?.all?.length ? ` (${tree.all.length})` : ""}
            </span>
            {tree?.offline && (
              <Tooltip text={t("agents.sessions_cached")}>
                <span
                  className="flex shrink-0 items-center gap-1 font-normal normal-case tracking-normal text-warning"
                  data-testid="agent-sessions-cached"
                >
                  <CloudOff size={11} />
                  {t("agents.sessions_cached_short")}
                </span>
              </Tooltip>
            )}
          </span>
          {showCreate && (
            <button
              type="button"
              onClick={() => onCreate?.(agent)}
              disabled={creating}
              className="flex h-5 w-5 items-center justify-center rounded text-base-content/70 hover:bg-base-200 hover:text-base-content disabled:opacity-50"
              title={t("agents.new_session")}
              aria-label={t("agents.new_session")}
            >
              {creating ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                <Add size={13} />
              )}
            </button>
          )}
        </div>
      )}
      <div className="max-h-56 space-y-0.5 overflow-y-auto">
        {roots.length === 0 && (
          <p className="px-2 py-1 text-[10px] text-base-content/70">
            {t(emptyKey)}
          </p>
        )}
        {roots.map((session) =>
          renderSession(session, 0, rootOrdinals.get(session.id) ?? null),
        )}
      </div>
    </div>
  );
}
