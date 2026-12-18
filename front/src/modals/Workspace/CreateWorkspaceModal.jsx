import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Pencil } from "lucide-react";

import BaseModal from "../BaseModal";
import { usePanelLayout } from "../../hooks/usePanelLayout";
import AddSourceModal from "./AddSourceModal";
import CreateEntryModal from "./CreateEntryModal";
import WorkspaceStorageManager from "../../components/Workspace/WorkspaceStorageManager";
import IconColorPicker from "../../components/Sidebar/IconColorPicker";
import {
  createWorkspace,
  deleteWorkspace,
  updateWorkspace,
  useWorkspaceList,
} from "../../db/workspaceDb";
import { topicIconById } from "../../components/Sidebar/topicIcons";
import {
  TOPIC_COLORS,
  topicColorById,
  withAlpha,
} from "../../components/Sidebar/topicColors";

const DEFAULT_WORKSPACE_ICON = "rocket";

const errorMessage = (error) =>
  error instanceof Error ? error.message : String(error);

const placeholderName = (workspaces, base) => {
  const used = new Set(
    workspaces.map((workspace) => workspace.name.trim().toLowerCase()),
  );
  if (!used.has(base.toLowerCase())) return base;
  let index = 2;
  while (used.has(`${base} ${index}`.toLowerCase())) index += 1;
  return `${base} ${index}`;
};

/**
 * The create dialog, and — given a `workspaceId` — the editor for a workspace
 * that already exists. Both render the same tile, the same name field and the
 * same `WorkspaceStorageManager`, because a workspace's storage is its own row:
 * in edit mode the manager simply points at the real one instead of a draft.
 * Create writes the name at the end and deletes an abandoned draft; edit stages
 * name, icon and colour and writes them on "Apply changes", while storage picks
 * are written as they are made (that is what the manager does).
 */
export default function CreateWorkspaceModal({
  isOpen,
  onClose,
  workspaceId = null,
}) {
  const { t } = useTranslation();
  const { isCompact } = usePanelLayout();
  const navigate = useNavigate();
  const workspaces = useWorkspaceList();
  const editing = Boolean(workspaceId);
  const titleKey = editing ? "workspace.edit_title" : "workspace.create_title";
  const applyLabel = editing
    ? t("workspace.apply_changes")
    : t("workspace.create_workspace");
  const applyingLabel = editing
    ? t("workspace.apply_applying")
    : t("workspace.create_applying");

  const [draftId, setDraftId] = useState(null);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState(DEFAULT_WORKSPACE_ICON);
  const [color, setColor] = useState(TOPIC_COLORS[0].id);
  const [iconOpen, setIconOpen] = useState(false);
  const [addSourceKind, setAddSourceKind] = useState(null);
  const [createEntry, setCreateEntry] = useState(null);
  const [nameBlurred, setNameBlurred] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const draftIdRef = useRef(null);
  const startedRef = useRef(false);
  const settledRef = useRef(false);
  const sessionRef = useRef(0);
  const loadedRef = useRef(null);
  const pendingPatchRef = useRef({});
  const pickerSnapshotRef = useRef({
    icon: DEFAULT_WORKSPACE_ICON,
    color: TOPIC_COLORS[0].id,
  });

  // The draft row exists while the modal is open, so every panel below reads
  // the real workspace data; one effect starts it exactly once per open.
  useEffect(() => {
    if (!isOpen) {
      startedRef.current = false;
      sessionRef.current += 1;
      loadedRef.current = null;
      return;
    }
    if (editing) return;
    if (startedRef.current) return;
    startedRef.current = true;
    settledRef.current = false;
    const session = sessionRef.current;
    const placeholder = placeholderName(
      workspaces,
      t("workspace.new_workspace"),
    );
    createWorkspace(placeholder)
      .then((id) => {
        if (sessionRef.current !== session) {
          void deleteWorkspace(id);
          return;
        }
        draftIdRef.current = id;
        setDraftId(id);
        const pending = pendingPatchRef.current;
        pendingPatchRef.current = {};
        if (pending.icon) void updateWorkspace(id, { icon: pending.icon });
        if (pending.color) void updateWorkspace(id, { color: pending.color });
      })
      .catch((event) => {
        setError(
          errorMessage(event).includes("already exists")
            ? t("workspace.name_taken")
            : t("workspace.create_error"),
        );
      });
  }, [isOpen, editing, workspaces, t]);

  // The editor reads the row it edits once per open: storage, name, icon and
  // colour are the workspace's own, so no draft is needed.
  useEffect(() => {
    if (!isOpen || !workspaceId) return;
    if (loadedRef.current === workspaceId) return;
    const row = workspaces.find((workspace) => workspace.id === workspaceId);
    if (!row) return;
    loadedRef.current = workspaceId;
    draftIdRef.current = row.id;
    setDraftId(row.id);
    setName(row.name ?? "");
    setIcon(row.icon ?? DEFAULT_WORKSPACE_ICON);
    setColor(row.color ?? TOPIC_COLORS[0].id);
  }, [isOpen, workspaceId, workspaces]);

  const resetDraftState = () => {
    setName("");
    setIcon(DEFAULT_WORKSPACE_ICON);
    setColor(TOPIC_COLORS[0].id);
    setIconOpen(false);
    setNameBlurred(false);
    setError("");
  };

  const cancel = async () => {
    if (editing) {
      resetDraftState();
      onClose();
      return;
    }
    if (settledRef.current) return;
    settledRef.current = true;
    sessionRef.current += 1;
    const id = draftIdRef.current;
    draftIdRef.current = null;
    setDraftId(null);
    if (id) {
      try {
        await deleteWorkspace(id);
      } catch {
        // A failed cleanup must not keep the dialog open.
      }
    }
    resetDraftState();
    onClose();
  };

  const submit = async () => {
    const id = draftIdRef.current;
    if (busy || !id || !name.trim()) return;
    setBusy(true);
    setError("");
    try {
      if (editing) {
        await updateWorkspace(id, { name: name.trim(), icon, color });
        settledRef.current = true;
        onClose();
        return;
      }
      await updateWorkspace(id, { name: name.trim() });
      settledRef.current = true;
      draftIdRef.current = null;
      onClose();
      navigate(`/workspace/${id}`);
    } catch (event) {
      const message = errorMessage(event);
      setError(
        message.includes("already exists")
          ? t("workspace.name_taken")
          : message.includes("required")
            ? t("workspace.name_required")
            : t(editing ? "workspace.update_error" : "workspace.create_error"),
      );
    } finally {
      setBusy(false);
    }
  };

  const chooseIcon = (id) => {
    setIcon(id);
    if (editing) return;
    const draft = draftIdRef.current;
    if (draft) void updateWorkspace(draft, { icon: id });
    else pendingPatchRef.current.icon = id;
  };

  const chooseColor = (id) => {
    setColor(id);
    if (editing) return;
    const draft = draftIdRef.current;
    if (draft) void updateWorkspace(draft, { color: id });
    else pendingPatchRef.current.color = id;
  };

  // Cancel in the picker puts back what the tile looked like when it opened;
  // the choices are persisted as they are made, so the restore persists too.
  const togglePicker = () => {
    if (!iconOpen) pickerSnapshotRef.current = { icon, color };
    setIconOpen(!iconOpen);
  };

  const cancelPicker = () => {
    const snapshot = pickerSnapshotRef.current;
    if (snapshot.icon !== icon) chooseIcon(snapshot.icon);
    if (snapshot.color !== color) chooseColor(snapshot.color);
    setIconOpen(false);
  };

  const SelectedIcon = topicIconById(icon).Icon;
  const selectedColor = topicColorById(color);

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={cancel}
      titleKey={titleKey}
      maxWidth="max-w-[min(1280px,95vw)]"
      fullScreenOnCompact
      contentClassName="min-h-0 p-0"
    >
      <div
        className={`flex min-h-0 flex-col ${
          isCompact ? "h-full" : "h-[min(78vh,720px)]"
        }`}
      >
      <div
        className={`flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto ${
          isCompact ? "p-3 pt-1" : "p-5 pt-3"
        }`}
      >
      <div className="flex shrink-0 items-start gap-3 rounded-xl border border-base-300 bg-base-100 px-3 py-2">
        <div className="relative shrink-0">
          <button
            type="button"
            data-testid="create-workspace-icon"
            onClick={togglePicker}
            aria-label={t("folders.choose_icon")}
            aria-expanded={iconOpen}
            title={t("folders.choose_icon")}
            className={`group relative flex shrink-0 items-center justify-center rounded-xl transition hover:brightness-95 ${
              isCompact ? "h-12 w-12" : "h-14 w-14"
            }`}
            style={{
              backgroundColor: withAlpha(selectedColor.hex, 0.16),
              color: selectedColor.hex,
            }}
          >
            <SelectedIcon size={24} />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-base-content/5 opacity-0 transition group-hover:opacity-100">
              <Pencil size={14} />
            </span>
          </button>
          {iconOpen && (
            <div className="absolute left-0 top-[calc(100%+0.5rem)] z-20 flex w-[min(20rem,calc(100vw-3rem))] flex-col gap-2 rounded-xl border border-base-300 bg-base-100 p-2 shadow-lg">
              <IconColorPicker
                icon={icon}
                color={color}
                onIconChange={chooseIcon}
                onColorChange={chooseColor}
                onCancel={cancelPicker}
                onDone={() => setIconOpen(false)}
                testIdPrefix="create-workspace"
              />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => setNameBlurred(true)}
            placeholder={t("workspace.name_label")}
            aria-label={t("workspace.name_label")}
            aria-invalid={nameBlurred && !name.trim()}
            aria-describedby="create-workspace-name-hint"
            className={`w-full max-w-[32rem] border-b border-transparent bg-transparent px-0 font-semibold text-base-content outline-none placeholder:text-base-content/70 focus:border-accent ${
              isCompact ? "text-base" : "text-lg"
            }`}
            autoFocus
          />
          <p
            id="create-workspace-name-hint"
            data-testid="create-workspace-name-hint"
            className={`mt-2 min-h-[16px] min-w-0 text-[11px] ${
              nameBlurred && !name.trim()
                ? "text-error"
                : "text-base-content/60"
            }`}
          >
            {name.trim() ? "" : t("workspace.name_prompt")}
          </p>
        </div>
      </div>

      <WorkspaceStorageManager
        workspaceId={draftId}
        allowDetach
        onOpenAddSource={(kind) => setAddSourceKind(kind ?? "local")}
        onCreateEntry={setCreateEntry}
      />

      </div>
      <div
        className={`shrink-0 border-t border-base-300 bg-base-100 ${
          isCompact
            ? "p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            : "p-4"
        }`}
      >
        {error ? (
          <p
            data-testid="create-workspace-error"
            className="mb-2 text-xs text-error"
          >
            {error}
          </p>
        ) : null}
        <div
          className={
            isCompact
              ? "grid grid-cols-2 gap-2"
              : "flex items-center justify-end gap-2"
          }
        >
          <button
            type="button"
            className={`btn ${isCompact ? "w-full" : ""}`}
            onClick={cancel}
            disabled={busy}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            data-testid={
              editing ? "edit-workspace-apply" : "create-workspace-create"
            }
            className={`btn btn-accent ${isCompact ? "w-full" : ""}`}
            onClick={submit}
            disabled={!name.trim() || busy || !draftId}
          >
            {busy ? (
              <>
                <span className="loading loading-spinner loading-xs" />
                {applyingLabel}
              </>
            ) : (
              applyLabel
            )}
          </button>
        </div>
      </div>
      </div>
      {addSourceKind && (
        <AddSourceModal
          isOpen
          onClose={() => setAddSourceKind(null)}
          workspaceId={draftId}
          initialKind={addSourceKind}
        />
      )}
      {createEntry && (
        <CreateEntryModal
          isOpen
          onClose={() => setCreateEntry(null)}
          kind={createEntry.kind}
          path={createEntry.path}
          initialName={createEntry.initialName}
          titleKey={createEntry.titleKey}
          confirmKey={createEntry.confirmKey}
          introKey={createEntry.introKey}
          onCreate={createEntry.onCreate}
        />
      )}
    </BaseModal>
  );
}
