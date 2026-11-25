import { useCallback, useEffect, useRef, useState } from "react";
import { Add, Download, Folder, TrashCan, Upload } from "@carbon/icons-react";

import {
  createProjectFolder,
  deleteProjectEntry,
  listProjectFiles,
  readProjectFile,
  uploadProjectFile,
} from "../../apis/projectFiles";

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const join = (base, name) => (base ? `${base}/${name}` : name);
const parent = (path) => path.split("/").filter(Boolean).slice(0, -1).join("/");

async function toBase64(file) {
  const buffer = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const chunk = 0x8000;
  for (let offset = 0; offset < buffer.length; offset += chunk) {
    binary += String.fromCharCode(...buffer.subarray(offset, offset + chunk));
  }
  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export default function ProjectFilesPanel({ agent }) {
  const project = agent?.projectId;
  const [path, setPath] = useState(agent?.workspaceRoot ?? "");
  const [entries, setEntries] = useState([]);
  const [hidden, setHidden] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const uploadRef = useRef(null);
  const loadSeq = useRef(0);

  const load = useCallback(
    async (nextPath = path) => {
      if (!project) return;
      const seq = ++loadSeq.current;
      setLoading(true);
      setError("");
      try {
        const body = await listProjectFiles(project, nextPath, { hidden: false });
        if (seq !== loadSeq.current) return;
        setEntries(Array.isArray(body?.entries) ? body.entries : []);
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
    void load(path);
    return () => {
      loadSeq.current += 1;
    };
  }, [load, path]);

  if (!project) return null;

  const visibleEntries = hidden
    ? entries.filter((entry) => !entry.name.startsWith("."))
    : entries;

  const open = (entry) => {
    const next = join(path, entry.name);
    if (entry.type === "dir") setPath(next);
  };

  const download = async (entry) => {
    try {
      const body = await readProjectFile(project, join(path, entry.name));
      const blob = new Blob([fromBase64(body.content)], {
        type: "application/octet-stream",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = entry.name;
      link.click();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  const upload = async (file) => {
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(`${file.name} is larger than 100 MB`);
      return;
    }
    try {
      const content = await toBase64(file);
      await uploadProjectFile(project, join(path, file.name), content, true);
      await load(path);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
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
          <button type="button" title="New folder" onClick={createFolder}>
            <Add size={14} />
          </button>
          <button type="button" title="Upload" onClick={() => uploadRef.current?.click()}>
            <Upload size={14} />
          </button>
          <input
            ref={uploadRef}
            className="hidden"
            type="file"
            multiple
            onChange={async (event) => {
              for (const file of event.target.files ?? []) await upload(file);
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
      <div className="min-h-0 flex-1 overflow-auto p-1">
        {loading ? (
          <div role="status" className="flex items-center gap-2 p-2 text-base-content/50">
            <span
              className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"
              aria-hidden="true"
            />
            Loading…
          </div>
        ) : error ? (
          <div className="flex items-start justify-between gap-2 p-2 text-error">
            <span className="min-w-0 break-words">{error}</span>
            <button
              type="button"
              className="shrink-0 rounded border border-current px-1.5 py-0.5 text-[10px]"
              onClick={() => void load(path)}
            >
              Retry
            </button>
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
                <button type="button" title="Download" onClick={() => void download(entry)}>
                  <Download size={12} />
                </button>
              )}
              <button type="button" title="Delete" onClick={() => void remove(entry)}>
                <TrashCan size={12} />
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
