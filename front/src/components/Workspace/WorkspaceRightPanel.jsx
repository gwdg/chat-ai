import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";

import { loadFile } from "../../db";
import { useFilePreview } from "../../context/FilePreviewContext";
import { useConversationFilePreview } from "../../hooks/useConversationFilePreview";
import { useLiveFilePreview } from "../../hooks/useLiveFilePreview";
import { useToast } from "../../hooks/useToast";
import { downloadBlob } from "../../utils/download";
import MetaChangesPanel from "../Meta/MetaChangesPanel";
import { useWorkspaceList } from "../../db/workspaceDb";
import { usePanelLayout } from "../../hooks/usePanelLayout";
import WorkspacePreviewTab from "./WorkspacePreviewTab";
import WorkspaceStorageTree from "./WorkspaceStorageTree";
import WorkspaceTeamPanel from "./WorkspaceTeamPanel";

const sectionHeading =
  "mb-1 truncate px-1 text-[10px] font-semibold uppercase tracking-wider text-base-content/45";

/**
 * The workspace's right-hand column: What's new, Files, Preview.
 *
 * A workspace page and a chat attached to that workspace render this same
 * component, so the column is identical in both places. A chat may belong to
 * more than one workspace; then each workspace gets its own tree and agent
 * panel under a heading with its name.
 */
function WorkspaceFilesTab({ workspaceIds, names, onPreview, conversationId }) {
  if (workspaceIds.length === 1) {
    return (
      <WorkspaceStorageTree
        workspaceId={workspaceIds[0]}
        className="min-h-0 min-w-0 flex-1"
        showTitle={false}
        onPreview={onPreview}
      />
    );
  }
  // A chat without a workspace still owns an OPFS tree; the same Files tab shows it.
  if (!workspaceIds.length && conversationId) {
    return (
      <WorkspaceStorageTree
        conversationId={conversationId}
        className="min-h-0 min-w-0 flex-1"
        showTitle={false}
        onPreview={onPreview}
      />
    );
  }
  // Several workspaces share this tab, so each tree gets its name as a grey uppercase heading and
  // a hairline above it — the only thing that tells the sections apart.
  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
      {workspaceIds.map((workspaceId, index) => (
        <section key={workspaceId} className="min-w-0">
          {index > 0 && <div className="mb-2 h-px bg-base-300" />}
          <h3 className={sectionHeading} data-testid="files-workspace-heading">
            {names.get(workspaceId) ?? ""}
          </h3>
          <WorkspaceStorageTree
            workspaceId={workspaceId}
            className="min-h-0 min-w-0"
            showTitle={false}
            onPreview={onPreview}
          />
        </section>
      ))}
    </div>
  );
}

/**
 * The Preview tab: one place that shows whatever file was clicked last, whether it
 * came from the Files tree (already read) or from a chat attachment (a stored file
 * id the tab resolves itself).
 */
export function WorkspacePreviewPane({ request, onClose, onBack }) {
  const { t } = useTranslation();
  const { notifyError } = useToast();
  const isChatFile = Boolean(request?.fileId);
  const livePreview = useLiveFilePreview(request);
  const chatPreview = useConversationFilePreview(
    request?.fileId,
    request?.name,
  );

  if (!request) {
    return null;
  }

  const preview = isChatFile
    ? { ...chatPreview, loading: !chatPreview.loaded }
    : livePreview;

  const download = async (entry) => {
    if (!isChatFile) {
      // A refused preview (too large) carries its own saver: the bytes are read on
      // this click, not while the preview was built.
      if (preview.download) {
        try {
          await preview.download();
        } catch (reason) {
          console.error("Download failed:", reason);
          notifyError(t("file_preview.save_failed"));
        }
        return;
      }
      if (preview.url) {
        const link = document.createElement("a");
        link.href = preview.url;
        link.download = entry.name;
        link.click();
        return;
      }
      if (typeof preview.text === "string") {
        downloadBlob(
          new Blob([preview.text], {
            type: entry.mime || "text/plain;charset=utf-8",
          }),
          entry.name,
        );
      }
      return;
    }
    try {
      const complete = await loadFile(request.fileId);
      if (!complete) {
        notifyError(t("file_preview.save_failed"));
        return;
      }
      downloadBlob(complete, complete.name || entry.name);
    } catch (reason) {
      console.error("Download failed:", reason);
      notifyError(t("file_preview.save_failed"));
    }
  };

  return (
    <WorkspacePreviewTab
      key={request.key ?? request.fileId ?? chatPreview.entry?.name}
      preview={preview}
      onClose={onClose}
      onBack={onBack}
      onDownload={download}
      showPdfHint={isChatFile}
      resetKey={request.key ?? request.fileId ?? chatPreview.entry.name}
    />
  );
}

export default function WorkspaceRightPanel({
  workspaceIds,
  conversationId,
  userSettings,
  scope,
  scopeKey,
  modelsData = [],
  localState = null,
  userData = null,
}) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    preview: filePreview,
    openFilePreview,
    closeFilePreview,
    registerPreviewHost,
  } = useFilePreview();
  const { isCompact } = usePanelLayout();
  // On a compact screen the panel replaces the chat, so it must not claim the
  // docked preview: the full-screen preview layer above the panel owns it.
  const wide = !isCompact;
  // Entering a workspace, or one of its chats, lands on the Files tab: that is what
  // the workspace is for. What's New stays one click away in the strip.
  const [activeTab, setActiveTab] = useState("files");
  // The tab a file was opened from, so the chevron can put the user back there.
  const [originTab, setOriginTab] = useState("files");
  // A click in the sidebar asks for the panel, not just the files: the intent rides
  // on the router state of the selection that brought the user here. On a compact
  // screen that intent is ignored, so a chat or workspace always opens its content
  // first; the top bar's toggle is the only way to the panel there.
  const hasArrivalIntent = Boolean(location.state?.openWorkspacePanel);
  const openOnArrive = hasArrivalIntent && !isCompact;
  const [expandSignal, setExpandSignal] = useState(openOnArrive ? 1 : 0);
  const arrivalRef = useRef(location.key);
  const activeTabRef = useRef(activeTab);
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);
  const workspaces = useWorkspaceList() ?? [];

  // Moving to another chat keeps this component mounted, so a later arrival has to put
  // the panel back on Files and unfold it on its own; the mount above already did.
  useEffect(() => {
    if (arrivalRef.current === location.key || !hasArrivalIntent) return;
    arrivalRef.current = location.key;
    if (isCompact) return;
    setActiveTab("files");
    setOriginTab("files");
    setExpandSignal((value) => value + 1);
  }, [location.key, hasArrivalIntent, isCompact]);

  // The intent is spent on the arrival it rode in with: a reload or a Back must not
  // unfold the panel again over a rail the user folded themselves. It is consumed on
  // a compact screen too, so rotating later cannot unfold it.
  useEffect(() => {
    if (!hasArrivalIntent) return;
    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: { ...(location.state ?? {}), openWorkspacePanel: false },
    });
  }, [location.key, hasArrivalIntent, navigate]);

  const ids = useMemo(
    () => [...new Set((workspaceIds ?? []).filter(Boolean))],
    [workspaceIds],
  );
  const names = useMemo(
    () => new Map(workspaces.map((workspace) => [workspace.id, workspace.name])),
    [workspaces],
  );

  // Newest click wins: switch to the Preview tab whenever a file arrives. On a
  // compact screen the file opens in the full-screen preview layer above the
  // panel, so the panel stays on the list the user came from.
  useEffect(() => {
    if (!filePreview?.key || isCompact) return;
    const previous = activeTabRef.current;
    if (previous && previous !== "preview") setOriginTab(previous);
    setActiveTab("preview");
  }, [filePreview?.key, isCompact]);

  // Back only leaves the Preview tab — the file stays open so the tab is still there to return to.
  const backToOrigin = useCallback(() => {
    setActiveTab(originTab);
  }, [originTab]);

  // The X closes the file itself, which is what removes the tab.
  const closePreview = useCallback(() => {
    closeFilePreview();
    setActiveTab(originTab);
  }, [closeFilePreview, originTab]);

  // Without a file there is no Preview tab, so nothing may stay selected on it.
  useEffect(() => {
    if (!filePreview && activeTab === "preview") setActiveTab(originTab);
  }, [filePreview, activeTab, originTab]);

  // The panel only hosts the preview while it is actually on screen.
  useLayoutEffect(() => {
    if ((!ids.length && !conversationId) || !wide) return undefined;
    return registerPreviewHost();
  }, [ids.length, conversationId, wide, registerPreviewHost]);

  const tabs = useMemo(() => {
    const list = [
      {
        id: "files",
        label: t("workspace.files_tab"),
        content: (
          <WorkspaceFilesTab
            workspaceIds={ids}
            names={names}
            onPreview={openFilePreview}
            conversationId={conversationId}
          />
        ),
        contentClassName:
          ids.length === 1 || (!ids.length && conversationId)
            ? "flex flex-col"
            : undefined,
      },
    ];
    // The team belongs to the workspace, so it appears exactly where the
    // workspace's files do — and not for a chat that owns only its own OPFS tree.
    if (ids.length > 0) {
      list.push({
        id: "team",
        label: t("team.tab"),
        content: (
          <WorkspaceTeamPanel
            workspaceIds={ids}
            names={names}
            conversationId={conversationId}
            modelsData={modelsData}
            localState={localState}
            userData={userData}
          />
        ),
        contentClassName: "flex flex-col",
      });
    }
    // The tab only exists while there is a file in it.
    if (filePreview) {
      list.push({
        id: "preview",
        label: t("workspace.preview_tab"),
        content: (
          <WorkspacePreviewPane
            request={filePreview}
            onClose={closePreview}
            onBack={backToOrigin}
          />
        ),
        contentClassName: "flex flex-col",
      });
    }
    return list;
  }, [
    ids,
    names,
    conversationId,
    t,
    openFilePreview,
    filePreview,
    backToOrigin,
    closePreview,
    localState,
    userData,
  ]);

  if (!ids.length && !conversationId) return null;

  // A chat's own files start folded: the chat is the main view, and the rail is
  // one click away. Its choice is remembered per conversation, not by the shared
  // workspace key.
  const chatCollapsedKey = conversationId
    ? `chatai.chat.files-collapsed:${conversationId}`
    : undefined;

  return (
    <MetaChangesPanel
      userSettings={userSettings}
      scope={scope}
      scopeKey={scopeKey}
      tabs={tabs}
      activeTab={activeTab}
      onActiveTabChange={setActiveTab}
      revealSignal={isCompact ? 0 : filePreview?.key ?? 0}
      expandSignal={expandSignal}
      collapsedStorageKey={chatCollapsedKey}
      defaultCollapsed={ids.length ? undefined : true}
      showChanges={ids.length > 0}
    />
  );
}
