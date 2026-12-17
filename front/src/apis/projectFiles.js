// Project filesystem API, proxied same-origin through SAIA-Engine to SAIA-FS.
const BASE = "/fs";

async function request(path, { timeoutMs = 0, signal: externalSignal, ...init } = {}) {
  const controller = new AbortController();
  const onAbort = () => controller.abort(externalSignal?.reason);
  externalSignal?.addEventListener("abort", onAbort, { once: true });
  if (externalSignal?.aborted) controller.abort(externalSignal.reason);
  const timer = timeoutMs
    ? setTimeout(() => controller.abort(new Error("request timed out")), timeoutMs)
    : null;
  let response;
  let text;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
    });
    text = await response.text();
  } catch (error) {
    if (externalSignal?.aborted) {
      const abort = new Error("Upload cancelled");
      abort.name = "AbortError";
      throw abort;
    }
    if (controller.signal.aborted) {
      const timeout = new Error("Request timed out");
      timeout.status = 504;
      throw timeout;
    }
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onAbort);
  }
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!response.ok || body?.error) {
    const message = body?.error?.message || body?.error || text || `HTTP ${response.status}`;
    const error = new Error(String(message));
    error.status = response.status;
    error.body = body;
    throw error;
  }
  return body;
}

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);
const RETRYABLE_MESSAGE =
  /not found|failed to respond|no instance available|temporarily unavailable|did not respond|timeout|network|fetch/i;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const query = (project, path, extra = {}) => {
  const params = new URLSearchParams({ project, path: path ?? "", ...extra });
  return params.toString();
};

async function requestWithRetry(path, init = {}, { retryMs = 15000, timeoutMs = 6000 } = {}) {
  let attempt = 0;
  const deadline = Date.now() + retryMs;
  for (;;) {
    try {
      return await request(path, {
        ...init,
        timeoutMs: Math.max(1, Math.min(timeoutMs, deadline - Date.now())),
      });
    } catch (error) {
      if (error?.name === "AbortError") throw error;
      const retryable =
        RETRYABLE_STATUS.has(error?.status) ||
        RETRYABLE_MESSAGE.test(String(error?.message));
      if (!retryable || Date.now() >= deadline) throw error;
      const delay = Math.min(400 * 2 ** attempt, 2500);
      if (Date.now() + delay > deadline) throw error;
      await sleep(delay);
      attempt += 1;
    }
  }
}

export async function listProjectFiles(
  project,
  path = "",
  { hidden = false, retryMs = 15000, limit = 0, cursor = "" } = {},
) {
  const params = { hidden: String(hidden) };
  if (limit) params.limit = String(limit);
  if (cursor) params.cursor = cursor;
  return requestWithRetry(`/list?${query(project, path, params)}`, {}, { retryMs });
}

async function fetchRawProjectFile(project, path, { signal, retryMs = 15000, timeoutMs = 120000 } = {}) {
  const deadline = Date.now() + retryMs;
  for (let attempt = 0; ; attempt += 1) {
    const controller = new AbortController();
    const abort = () => controller.abort(signal?.reason);
    signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(() => controller.abort(new Error("download timed out")), Math.min(timeoutMs, Math.max(1, deadline - Date.now())));
    try {
      const response = await fetch(`${BASE}/download/raw?${query(project, path)}`, { signal: controller.signal });
      if (response.ok) return response;
      const text = await response.text();
      const error = new Error(text || `HTTP ${response.status}`);
      error.status = response.status;
      if (!RETRYABLE_STATUS.has(response.status) || Date.now() >= deadline) throw error;
    } catch (error) {
      if (signal?.aborted) throw error;
      if (Date.now() >= deadline || !(error.status ? RETRYABLE_STATUS.has(error.status) : true)) throw error;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
    await sleep(Math.min(400 * 2 ** attempt, 2500));
  }
}

export async function downloadProjectFileRaw(project, path, options = {}) {
  return (await fetchRawProjectFile(project, path, options)).blob();
}

export async function saveProjectFileRaw(project, path, { suggestedName, signal } = {}) {
  const response = await fetchRawProjectFile(project, path, { signal });
  if (!globalThis.showSaveFilePicker || !response.body) return response.blob();
  const handle = await globalThis.showSaveFilePicker({ suggestedName });
  const writable = await handle.createWritable();
  await response.body.pipeTo(writable);
  return true;
}

const UPLOAD_CHUNK_BYTES = 4 * 1024 * 1024;

export async function uploadProjectFile(
  project,
  path,
  file,
  overwrite = true,
  { signal, onProgress } = {},
) {
  const uploadId = crypto.randomUUID().replaceAll("-", "");
  const projectQuery = `project=${encodeURIComponent(project)}`;
  try {
    await requestWithRetry(`/upload/start?${projectQuery}`, {
      method: "POST",
      body: JSON.stringify({ path, upload_id: uploadId, overwrite }),
      signal,
    });
    for (let offset = 0; offset < file.size; offset += UPLOAD_CHUNK_BYTES) {
      const chunk = file.slice(offset, offset + UPLOAD_CHUNK_BYTES);
      const query = new URLSearchParams({
        project,
        path,
        upload_id: uploadId,
        offset: String(offset),
      });
      await requestWithRetry(
        `/upload/chunk?${query}`,
        {
          method: "POST",
          headers: { "content-type": "application/octet-stream" },
          body: chunk,
          signal,
        },
        { timeoutMs: 10000 },
      );
      onProgress?.(Math.min(offset + chunk.size, file.size), file.size);
    }
    return await requestWithRetry(`/upload/finish?${projectQuery}`, {
      method: "POST",
      body: JSON.stringify({ path, upload_id: uploadId, overwrite, size: file.size }),
      signal,
    });
  } catch (error) {
    await request(`/upload/abort?${projectQuery}`, {
      method: "POST",
      body: JSON.stringify({ path, upload_id: uploadId }),
    }).catch(() => {});
    throw error;
  }
}

export async function deleteProjectEntry(project, path, recursive = false) {
  try {
    return await requestWithRetry(`/delete?${query(project, path, { recursive: String(recursive) })}`, {
      method: "DELETE",
    });
  } catch (error) {
    if (/not found/i.test(String(error?.message))) return { deleted: true };
    throw error;
  }
}

export async function createProjectFolder(project, path) {
  return requestWithRetry(`/mkdir?project=${encodeURIComponent(project)}`, {
    method: "POST",
    body: JSON.stringify({ path }),
  });
}

export async function moveProjectEntry(project, from, to) {
  // A retry after a lost response would find the source gone and report a
  // false failure. Let the user refresh and retry with the actual state.
  return request(`/move?project=${encodeURIComponent(project)}`, {
    method: "POST",
    timeoutMs: 10000,
    body: JSON.stringify({ from, to }),
  });
}

export async function projectQuota(project) {
  return requestWithRetry(`/quota?project=${encodeURIComponent(project)}`);
}

export async function projectTransfer(project, path) {
  return requestWithRetry(`/transfer?${query(project, path)}`);
}
