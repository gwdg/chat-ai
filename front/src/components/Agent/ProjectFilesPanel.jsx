import { useCallback, useEffect, useRef, useState } from "react";
import { Add, Download, Folder, TrashCan, Upload } from "@carbon/icons-react";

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


export default function ProjectFilesPanel({ agent }) {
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

  const move = async (entry) => {
    const from = join(path, entry.name);
    const to = window.prompt("Move to", from);
    if (!to || to === from || !window.confirm(`Move ${from} to ${to}?`)) return;
    try {
      await moveProjectEntry(project, from, to);
      await load(path);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  const uploadFile = async (file) => {
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(`${file.name} is larger than 100 MB`);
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

  const remove = async (entry) => {
    if (!window.confirm(`Delete ${entry.name}?`)) return;
    try {
      await deleteProjectEntry(project, join(path, entry.name), entry.type === "dir");
      await load(path);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  const createFolder = async () => {
    const name = window.prompt("Folder name");
    if (!name?.trim()) return;
    try {
      await createProjectFolder(project, join(path, name.trim()));
      await load(path);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  return (
    <section className="flex h-full min-h-0 w-64 shrink-0 flex-col rounded-xl border border-base-300 bg-base-100 text-xs">
      <div className="flex items-center justify-between border-b border-base-300 px-2 py-1.5">
        <span className="font-semibold">Project files</span>
        <div className="flex items-center gap-1">
          <button type="button" title="Refresh" disabled={loading} onClick={refresh}>
            ↻
          </button>
          <button type="button" title="New folder" onClick={createFolder}>
            <Add size={14} />
          </button>
          <button type="button" title="Upload" disabled={Boolean(upload)} onClick={() => uploadRef.current?.click()}>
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
        <button type="button" onClick={() => setPath(parent(path))} disabled={!path}>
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
          Hide dotfiles
        </label>
      </div>
      {transfer ? (
        <div className="flex flex-col gap-1 border-b border-base-300 p-2 text-[10px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-error">File is larger than 100 MB.</span>
            <button type="button" className="rounded border border-base-300 px-1" onClick={() => setTransfer(null)}>
              Close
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
        <div className="flex items-center gap-1 border-b border-base-300 px-2 py-1 text-[10px] text-base-content/60">
          <span className="min-w-0 flex-1 truncate">{upload.name}</span>
          <span>{Math.round((upload.loaded / Math.max(upload.total, 1)) * 100)}%</span>
          <button type="button" className="rounded border border-base-300 px-1" onClick={() => upload.controller.abort()}>
            Cancel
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
          <div role="status" className="flex items-center gap-2 p-2 text-base-content/50">
            <span
              className="h-3 w-3 animate-spin motion-reduce:animate-none rounded-full border-2 border-current border-t-transparent"
              aria-hidden="true"
            />
            Loading…
          </div>
        ) : error ? (
          <div className="flex flex-col gap-1 p-2 text-error">
            <div className="flex items-start justify-between gap-2">
              <span className="min-w-0 break-words">{error}</span>
              <button
                type="button"
                className="shrink-0 rounded border border-current px-1.5 py-0.5 text-[10px]"
                onClick={() => void load(path)}
              >
                Retry
              </button>
            </div>
            {path && /not found|missing|workspace/i.test(error) ? (
              <button type="button" className="self-start rounded border border-current px-1.5 py-0.5 text-[10px]" onClick={() => setPath("")}>
                Open project root
              </button>
            ) : null}
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="p-2 text-base-content/50">Empty folder</div>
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
                  <button type="button" title="Preview" onClick={() => void preview(entry)}>
                    ↗
                  </button>
                  <button type="button" title="Download" onClick={() => void download(entry)}>
                    <Download size={12} />
                  </button>
                </>
              )}
              <button type="button" title="Move" onClick={() => void move(entry)}>
                →
              </button>
              <button type="button" title="Delete" onClick={() => void remove(entry)}>
                <TrashCan size={12} />
              </button>
            </div>
          ))
        )}
        {loadingMore ? (
          <div role="status" className="flex items-center gap-2 p-2 text-[10px] text-base-content/50">
            <span className="h-3 w-3 animate-spin motion-reduce:animate-none rounded-full border-2 border-current border-t-transparent" />
            Loading more…
          </div>
        ) : null}
      </div>
      <div className="border-t border-base-300 px-2 py-1 text-[10px] text-base-content/50">
        {quota
          ? `Project: ${Math.round(quota.project.used / 1024 / 1024)} MB / ${Math.round(quota.project.limit / 1024 / 1024)} MB`
          : "Quota data unavailable"}
      </div>
    </section>
  );
}
