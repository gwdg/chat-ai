import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Add, Download, Folder, TrashCan, Upload } from "@carbon/icons-react";

import { useModal } from "../../modals/ModalContext";
import {
  createProjectFolder,
  deleteProjectEntry,
  listProjectFiles,
  moveProjectEntry,
  projectQuota,
  projectTransfer,
  downloadProjectFileRaw,
  saveProjectFileRaw,
  uploadProjectFile,
} from "../../apis/projectFiles";

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const MAX_PREVIEW_BYTES = 10 * 1024 * 1024;
const join = (base, name) => (base ? `${base}/${name}` : name);
const parent = (path) => path.split("/").filter(Boolean).slice(0, -1).join("/");
const ICON_BUTTON =
  "flex h-6 w-6 shrink-0 items-center justify-center rounded-md hover:bg-base-200 focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-40";

export default function ProjectFilesPanel({ agent }) {
  const { t } = useTranslation();
  const { confirmAction, openModal } = useModal();
  const project = agent?.projectId;
  const [path, setPath] = useState(agent?.workspaceRoot ?? "");
  const [entries, setEntries] = useState([]);
  const [hidden, setHidden] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [upload, setUpload] = useState(null);
  const [quota, setQuota] = useState(null);
  const [transfer, setTransfer] = useState(null);
  const [paged, setPaged] = useState(false);
  const [nextCursor, setNextCursor] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const uploadRef = useRef(null);
  const loadSeq = useRef(0);
  const lastRefresh = useRef(0);
  const hiddenRef = useRef(hidden);
  const pagedRef = useRef(false);

  const load = useCallback(
    async (nextPath = path) => {
      if (!project) return;
      const seq = ++loadSeq.current;
      setLoading(true);
      setError("");
      try {
        const probe = await listProjectFiles(project, nextPath, { hidden: false, limit: 201 });
        let body = probe;
        const isPaged = Boolean(probe?.next);
        if (isPaged) {
          body = await listProjectFiles(project, nextPath, {
            hidden: hiddenRef.current,
            limit: 200,
          });
        }
        if (seq !== loadSeq.current) return;
        pagedRef.current = isPaged;
        setPaged(isPaged);
        setEntries(Array.isArray(body?.entries) ? body.entries : []);
        setNextCursor(isPaged ? body?.next ?? "" : "");
      } catch (reason) {
        if (seq !== loadSeq.current) return;
        setEntries([]);
        setError(reason instanceof Error ? reason.message : String(reason));
      } finally {
        if (seq === loadSeq.current) setLoading(false);
      }
    },
    [path, project],
  );

  useEffect(() => {
    setPath(agent?.workspaceRoot ?? "");
  }, [agent?.id, agent?.workspaceRoot]);

  useEffect(() => {
    hiddenRef.current = hidden;
    if (pagedRef.current) void load(path);
  }, [hidden]);

  useEffect(() => {
    void load(path);
    return () => {
      loadSeq.current += 1;
    };
  }, [load, path]);

  useEffect(() => {
    if (!project) return;
    void projectQuota(project).then(setQuota).catch(() => setQuota(null));
  }, [project]);

  const refresh = () => {
    const now = Date.now();
    if (now - lastRefresh.current < 5000) return;
    lastRefresh.current = now;
    void load(path);
  };

  useEffect(() => {
    if (!project) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load(path);
    }, 10 * 60 * 1000);
    return () => clearInterval(timer);
  }, [load, path, project]);

  if (!project) return null;

  const visibleEntries = paged
    ? entries
    : hidden
      ? entries.filter((entry) => !entry.name.startsWith("."))
      : entries;

  const loadMore = async () => {
    if (!paged || !nextCursor || loadingMore) return;
    const seq = loadSeq.current;
    setLoadingMore(true);
    try {
      const body = await listProjectFiles(project, path, {
        hidden: hiddenRef.current,
        limit: 200,
        cursor: nextCursor,
      });
      if (seq !== loadSeq.current) return;
      setEntries((current) => [...current, ...(body?.entries ?? [])]);
      setNextCursor(body?.next ?? "");
    } catch (reason) {
      if (seq !== loadSeq.current) return;
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoadingMore(false);
    }
  };

  const open = (entry) => {
    const next = join(path, entry.name);
    if (entry.type === "dir") setPath(next);
  };

  const showTransfer = async (entry) => {
    try {
      setTransfer(await projectTransfer(project, join(path, entry.name)));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  const download = async (entry) => {
    if (entry.size > MAX_PREVIEW_BYTES) {
      await showTransfer(entry);
      return;
    }
    try {
      const saved = await saveProjectFileRaw(project, join(path, entry.name), {
        suggestedName: entry.name,
      });
      if (saved === true) return;
      const url = URL.createObjectURL(saved);
      const link = document.createElement("a");
      link.href = url;
      link.download = entry.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) {
      if (reason?.body?.code === "too_large") {
        await showTransfer(entry);
        return;
      }
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  const preview = async (entry) => {
    const tab = window.open("", "_blank");
    if (entry.size > MAX_PREVIEW_BYTES) {
      tab?.close();
      await showTransfer(entry);
      return;
    }
    try {
      const blob = await downloadProjectFileRaw(project, join(path, entry.name));
      const extension = entry.name.split(".").pop()?.toLowerCase();
      const type =
        extension === "pdf"
          ? "application/pdf"
          : ["png", "jpg", "jpeg", "gif", "webp"].includes(extension)
            ? `image/${extension === "jpg" ? "jpeg" : extension}`
            : "text/plain";
      const typed = blob.slice(0, blob.size, type);
      const url = URL.createObjectURL(typed);
      if (tab) {
        tab.location.href = url;
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (reason) {
      tab?.close();
      if (reason?.body?.code === "too_large") {
        await showTransfer(entry);
        return;
      }
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  const move = (entry) => {
    const from = join(path, entry.name);
    openModal("workspaceCreateEntry", {
      kind: "file",
      path: path ? `/${path}` : "/",
      initialName: entry.name,
      allowPath: true,
      titleKey: "agents.project_files.move_to",
      confirmKey: "agents.project_files.move_confirm",
      introKey: "agents.project_files.move_prompt_hint",
      placeholderKey: "agents.project_files.move_placeholder",
      onCreate: async (target) => {
        const to = join(path, target);
        if (to === from) return;
        await moveProjectEntry(project, from, to);
        await load(path);
      },
    });
  };

  const uploadFile = async (file) => {
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(t("agents.project_files.too_large", { name: file.name }));
      return;
    }
    const controller = new AbortController();
    setUpload({ name: file.name, loaded: 0, total: file.size, controller });
    try {
      await uploadProjectFile(project, join(path, file.name), file, true, {
        signal: controller.signal,
        onProgress: (loaded, total) => setUpload({ name: file.name, loaded, total, controller }),
      });
      await load(path);
    } catch (reason) {
      if (reason?.name !== "AbortError") {
        setError(reason instanceof Error ? reason.message : String(reason));
      }
    } finally {
      setUpload(null);
    }
  };

  const remove = (entry) => {
    confirmAction(
      {
        warningKey: "warn_workspace_file_delete",
        messageKey:
          entry.type === "dir"
            ? "workspace.delete_folder_confirm"
            : "workspace.delete_file_confirm",
        messageValues: { name: entry.name },
        confirmKey: "common.delete",
        danger: true,
      },
      async () => {
        try {
          await deleteProjectEntry(
            project,
            join(path, entry.name),
            entry.type === "dir",
          );
          await load(path);
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : String(reason));
        }
      },
    );
  };

  const createFolder = () => {
    openModal("workspaceCreateEntry", {
      kind: "dir",
      path: path ? `/${path}` : "/",
      titleKey: "agents.new_folder",
      confirmKey: "agents.new_folder",
      onCreate: async (name) => {
        await createProjectFolder(project, join(path, name));
        await load(path);
      },
    });
  };

  return (
    <section
      aria-labelledby="project-files-title"
      className="hidden h-full min-h-0 w-64 shrink-0 flex-col rounded-xl border border-base-300 bg-base-100 text-xs md:flex"
    >
      <div className="flex items-center justify-between border-b border-base-300 px-2 py-1.5">
        <h2 id="project-files-title" className="font-semibold">
          {t("agents.project_files.title")}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={ICON_BUTTON}
            title={t("common.refresh")}
            aria-label={t("common.refresh")}
            disabled={loading}
            onClick={refresh}
          >
            ↻
          </button>
          <button
            type="button"
            className={ICON_BUTTON}
            title={t("agents.new_folder")}
            aria-label={t("agents.new_folder")}
            onClick={createFolder}
          >
            <Add size={14} />
          </button>
          <button
            type="button"
            className={ICON_BUTTON}
            title={t("agents.project_files.upload")}
            aria-label={t("agents.project_files.upload")}
            disabled={Boolean(upload)}
            onClick={() => uploadRef.current?.click()}
          >
            <Upload size={14} />
          </button>
          <input
            ref={uploadRef}
            className="hidden"
            type="file"
            multiple
            onChange={async (event) => {
              for (const file of event.target.files ?? []) await uploadFile(file);
              event.target.value = "";
            }}
          />
        </div>
      </div>
      <div className="flex items-center gap-1 border-b border-base-300 px-2 py-1">
        <button
          type="button"
          className={ICON_BUTTON}
          title={t("agents.workspace_up")}
          aria-label={t("agents.workspace_up")}
          onClick={() => setPath(parent(path))}
          disabled={!path}
        >
          ..
        </button>
        <span className="min-w-0 flex-1 truncate" title={path || "/"}>
          /{path}
        </span>
        <label className="flex shrink-0 items-center gap-0.5">
          <input
            type="checkbox"
            checked={hidden}
            onChange={(event) => setHidden(event.target.checked)}
          />
          {t("agents.project_files.hide_dotfiles")}
        </label>
      </div>
      {transfer ? (
        <div className="flex flex-col gap-1 border-b border-base-300 p-2 text-[10px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-error">{t("agents.project_files.transfer_limit")}</span>
            <button
              type="button"
              className="min-h-6 rounded border border-base-300 px-1"
              onClick={() => setTransfer(null)}
            >
              {t("common.close")}
            </button>
          </div>
          <pre className="overflow-x-auto rounded bg-base-200 p-1">
            {transfer.rsync}
            {"\n"}
            {transfer.scp}
          </pre>
        </div>
      ) : null}
      {upload ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-1 border-b border-base-300 px-2 py-1 text-[10px] text-base-content/60"
        >
          <span className="min-w-0 flex-1 truncate">{upload.name}</span>
          <span>{Math.round((upload.loaded / Math.max(upload.total, 1)) * 100)}%</span>
          <button
            type="button"
            className="min-h-6 rounded border border-base-300 px-1"
            onClick={() => upload.controller.abort()}
          >
            {t("common.cancel")}
          </button>
        </div>
      ) : null}
      <div
        className="min-h-0 flex-1 overflow-auto p-1"
        onScroll={(event) => {
          const element = event.currentTarget;
          if (element.scrollTop + element.clientHeight >= element.scrollHeight - 40) {
            void loadMore();
          }
        }}
      >
        {loading ? (
          <div role="status" className="flex items-center gap-2 p-2 text-base-content/60">
            <span
              className="h-3 w-3 animate-spin motion-reduce:animate-none rounded-full border-2 border-current border-t-transparent"
              aria-hidden="true"
            />
            {t("agents.project_files.loading")}
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-col gap-1 p-2 text-error">
            <div className="flex items-start justify-between gap-2">
              <span className="min-w-0 break-words">{error}</span>
              <button
                type="button"
                className="min-h-6 shrink-0 rounded border border-current px-1.5 py-0.5 text-[10px]"
                onClick={() => void load(path)}
              >
                {t("errors.retry")}
              </button>
            </div>
            {path && /not found|missing|workspace/i.test(error) ? (
              <button
                type="button"
                className="min-h-6 self-start rounded border border-current px-1.5 py-0.5 text-[10px]"
                onClick={() => setPath("")}
              >
                {t("agents.project_files.open_root")}
              </button>
            ) : null}
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="p-2 text-base-content/60">
            {t("agents.project_files.empty")}
          </div>
        ) : (
          visibleEntries.map((entry) => (
            <div key={entry.name} className="group flex items-center gap-1 rounded px-1 py-0.5 hover:bg-base-200">
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-1 text-left"
                onClick={() => open(entry)}
              >
                {entry.type === "dir" ? <Folder size={13} /> : <span className="w-[13px]" />}
                <span className="truncate">{entry.name}</span>
              </button>
              {entry.type === "file" && (
                <>
                  <button
                    type="button"
                    className={ICON_BUTTON}
                    title={t("agents.project_files.preview")}
                    aria-label={t("agents.project_files.preview")}
                    onClick={() => void preview(entry)}
                  >
                    ↗
                  </button>
                  <button
                    type="button"
                    className={ICON_BUTTON}
                    title={t("agents.project_files.download")}
                    aria-label={t("agents.project_files.download")}
                    onClick={() => void download(entry)}
                  >
                    <Download size={12} />
                  </button>
                </>
              )}
              <button
                type="button"
                className={ICON_BUTTON}
                title={t("agents.project_files.move")}
                aria-label={t("agents.project_files.move")}
                onClick={() => void move(entry)}
              >
                →
              </button>
              <button
                type="button"
                className={ICON_BUTTON}
                title={t("common.delete")}
                aria-label={t("common.delete")}
                onClick={() => void remove(entry)}
              >
                <TrashCan size={12} />
              </button>
            </div>
          ))
        )}
        {loadingMore ? (
          <div role="status" className="flex items-center gap-2 p-2 text-[10px] text-base-content/60">
            <span className="h-3 w-3 animate-spin motion-reduce:animate-none rounded-full border-2 border-current border-t-transparent" />
            {t("agents.project_files.loading_more")}
          </div>
        ) : null}
      </div>
      <div className="border-t border-base-300 px-2 py-1 text-[10px] text-base-content/60">
        {quota
          ? t("agents.project_files.quota", {
              used: Math.round(quota.project.used / 1024 / 1024),
              limit: Math.round(quota.project.limit / 1024 / 1024),
            })
          : t("agents.project_files.quota_unavailable")}
      </div>
    </section>
  );
}
