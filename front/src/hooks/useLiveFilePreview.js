import { useEffect, useRef, useState } from "react";

import {
  WORKSPACE_FILES_CHANGED_EVENT,
  changeAffectsPath,
  workspaceFileChangeVersion,
} from "../workspace/filesChanged";

const REFRESH_DEBOUNCE_MS = 200;

/**
 * Keeps an open workspace file preview in step with the storage it came from.
 *
 * A request built by the files tree may carry a `live` descriptor: the storage
 * id, the workspace path, a `refresh()` reader and the change version the bytes
 * were loaded at. A workspace change event for that file re-reads it and
 * replaces the content while keeping the request's `key`, so an open editor
 * does not remount and lose its mode, cursor or draft. The same version check
 * catches up when the preview tab is mounted again after another tab hid it.
 *
 * The hook owns the release callbacks of refreshed media, not the original
 * request's release: that one belongs to whoever opened the preview.
 */
export function useLiveFilePreview(request) {
  const requestKey = request?.key ?? null;
  const live = request?.live;
  const storageId = live?.storageId;
  const livePath = live?.path;
  const refresh = live?.refresh;
  const loadedVersion = live?.version ?? 0;
  const [result, setResult] = useState(null);
  const ownedRef = useRef(null);
  const sequenceRef = useRef(0);
  const requestKeyRef = useRef(requestKey);
  requestKeyRef.current = requestKey;

  // A new open request is a different file or a fresh click on the same one:
  // drop the previous refresh result and its object URLs.
  useEffect(() => {
    setResult(null);
    return () => {
      sequenceRef.current += 1;
      ownedRef.current?.release?.();
      ownedRef.current = null;
    };
  }, [requestKey]);

  useEffect(() => {
    if (!requestKey || !storageId || typeof refresh !== "function") {
      return undefined;
    }
    let cancelled = false;
    let timer = null;

    const run = async () => {
      const sequence = (sequenceRef.current += 1);
      let next;
      try {
        next = await refresh();
      } catch (reason) {
        next = {
          error: reason instanceof Error ? reason.message : String(reason),
        };
      }
      if (
        cancelled ||
        sequence !== sequenceRef.current ||
        requestKeyRef.current !== requestKey
      ) {
        next?.release?.();
        return;
      }
      ownedRef.current?.release?.();
      ownedRef.current = next?.release ? next : null;
      setResult({ key: requestKey, data: next });
    };

    const schedule = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        timer = null;
        void run();
      }, REFRESH_DEBOUNCE_MS);
    };

    const onChange = (event) => {
      const detail = event?.detail;
      if (!detail || detail.workspaceId !== storageId) return;
      if (!changeAffectsPath(detail.path, livePath)) return;
      schedule();
    };

    window.addEventListener(WORKSPACE_FILES_CHANGED_EVENT, onChange);
    // The pane may have been unmounted while the change happened (another tab
    // was showing); a stale snapshot catches up on mount.
    if (workspaceFileChangeVersion(storageId, livePath) > loadedVersion) {
      schedule();
    }
    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener(WORKSPACE_FILES_CHANGED_EVENT, onChange);
    };
  }, [requestKey, storageId, livePath, refresh, loadedVersion]);

  if (!request) return request;
  if (!result || result.key !== requestKey) return request;
  const { key: _oldKey, live: _oldLive, ...rest } = request;
  const { key: _resultKey, live: _resultLive, ...data } = result.data ?? {};
  if (data.error || data.tooLarge) {
    // A file that was removed or cannot be read must not keep showing its old
    // bytes behind an error flag, including the old editor.
    return {
      ...data,
      entry: data.entry ?? request.entry,
      key: request.key,
      live: request.live,
    };
  }
  const merged = {
    ...rest,
    ...data,
    key: request.key,
    live: request.live,
  };
  // A refresh after an earlier failure clears the error state it replaced.
  delete merged.error;
  delete merged.tooLarge;
  delete merged.limitBytes;
  delete merged.download;
  return merged;
}
