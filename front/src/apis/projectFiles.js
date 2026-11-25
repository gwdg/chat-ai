// Project filesystem API, proxied same-origin through SAIA-Engine to SAIA-FS.
const BASE = "/fs";

async function request(path, init = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers,
    },
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!response.ok || body?.error) {
    const message = body?.error?.message || body?.error || text || `HTTP ${response.status}`;
    throw new Error(String(message));
  }
  return body;
}

const query = (project, path, extra = {}) => {
  const params = new URLSearchParams({ project, path: path ?? "", ...extra });
  return params.toString();
};

export async function listProjectFiles(project, path = "", { hidden = false } = {}) {
  return request(`/list?${query(project, path, { hidden: String(hidden) })}`);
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
