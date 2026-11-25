// Project filesystem API, proxied same-origin through SAIA-Engine to SAIA-FS.
const BASE = "/fs";

async function request(path, { timeoutMs = 0, ...init } = {}) {
  const controller = new AbortController();
  const timer = timeoutMs
    ? setTimeout(() => controller.abort(new Error("request timed out")), timeoutMs)
    : null;
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
    });
  } catch (error) {
    if (controller.signal.aborted) {
      const timeout = new Error("Request timed out");
      timeout.status = 504;
      throw timeout;
    }
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
  }
  const text = await response.text();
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

export async function listProjectFiles(
  project,
  path = "",
  { hidden = false, retryMs = 15000 } = {},
) {
  let attempt = 0;
  const deadline = Date.now() + retryMs;
  for (;;) {
    try {
      return await request(`/list?${query(project, path, { hidden: String(hidden) })}`, {
        timeoutMs: Math.max(1, Math.min(6000, deadline - Date.now())),
      });
    } catch (error) {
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

export async function readProjectFile(project, path) {
  return request(`/read?${query(project, path)}`);
}

export async function uploadProjectFile(project, path, content, overwrite = true) {
  return request(`/upload?project=${encodeURIComponent(project)}`, {
    method: "POST",
    body: JSON.stringify({ path, content, overwrite }),
  });
}

export async function deleteProjectEntry(project, path, recursive = false) {
  return request(`/delete?${query(project, path, { recursive: String(recursive) })}`, {
    method: "DELETE",
  });
}

export async function createProjectFolder(project, path) {
  return request(`/mkdir?project=${encodeURIComponent(project)}`, {
    method: "POST",
    body: JSON.stringify({ path }),
  });
}

export async function moveProjectEntry(project, from, to) {
  return request(`/move?project=${encodeURIComponent(project)}`, {
    method: "POST",
    body: JSON.stringify({ from, to }),
  });
}

export async function projectQuota(project) {
  return request(`/quota?project=${encodeURIComponent(project)}`);
}
