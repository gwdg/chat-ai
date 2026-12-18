import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleInfo } from "@fortawesome/free-solid-svg-icons";

import BaseModal from "../BaseModal";
import { newId } from "../../db";
import { updateAgent, useAgents } from "../../agents/agentStore";
import {
  createOpencodeSession,
  getOpencodeInfo,
  opencodeDefaults,
} from "../../apis/opencodeAgents";
import {
  createServiceAgent,
  deleteServiceAgent,
  listServiceProjects,
} from "../../apis/agentService";
import {
  createProjectFolder,
  listProjectFiles,
} from "../../apis/projectFiles";
import {
  directAgentAccessAllowedFor,
  isLocalAgentServer,
} from "../../apis/agentAccess";
import {
  AGENT_SERVICE_CHECKING,
  AGENT_SERVICE_DENIED,
  useAgentServiceAccess,
} from "../../hooks/useAgentServiceAccess";

// The two connection kinds this dialog offers: an agent running on the GWDG HPC
// agentic service, or an OpenCode server the user runs and points at itself.
const CONNECTION_MODES = ["service", "external"];

function resolveConnectionMode(agent, initialMode, directAllowed) {
  if (agent) return agent.serviceAgentId ? "service" : "external";
  return directAllowed && initialMode === "external" ? "external" : "service";
}

export default function AddAgentModal({
  isOpen,
  onClose,
  onCreate,
  agent,
  initialMode,
}) {
  const { t } = useTranslation();
  const editing = Boolean(agent?.id);
  const defaults = useMemo(() => opencodeDefaults(), []);
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState("");
  const [name, setName] = useState(agent?.name ?? "");
  const [projectId, setProjectId] = useState(agent?.projectId ?? "");
  const [workspaceRoot, setWorkspaceRoot] = useState(agent?.workspaceRoot ?? "");
  const [workspaceEntries, setWorkspaceEntries] = useState([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState("");
  const agents = useAgents();
  // Direct `opencode serve` connections are a local affordance. Outside a
  // locally opened Chat AI the service behind SAIA is the default, but a local
  // OpenCode server (loopback, the configured default) is always offered: it is
  // the browser user's own process and must keep working directly.
  const directAllowed =
    directAgentAccessAllowedFor(agent) ||
    (!agent && isLocalAgentServer({ serverUrl: defaults.serverUrl }));
  // New agents run on the GWDG HPC agentic service by default, but a workspace
  // card can ask for the OpenCode server tab. An existing agent keeps the mode
  // it was created with so editing never migrates it silently.
  const [mode, setMode] = useState(() =>
    resolveConnectionMode(agent, initialMode, directAllowed),
  );
  const connectionMode = directAllowed ? mode : "service";
  const serviceMode = connectionMode === "service";
  // A service agent's workspace is fixed when the service starts it; this
  // dialog only edits the local row, so changing it here would lie.
  const serviceAgentLocked = Boolean(editing && agent?.serviceAgentId);
  const [serverUrl, setServerUrl] = useState(
    agent?.serverUrl ?? defaults.serverUrl,
  );
  const [password, setPassword] = useState(
    agent?.password ?? defaults.password,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const project = projects.find((item) => item.id === projectId);
  const joined = (base, name) => (base ? `${base}/${name}` : name);
  const parentPath = (value) => value.split("/").filter(Boolean).slice(0, -1).join("/");
  const overlap =
    serviceMode && projectId
      ? agents.find((item) => {
          if (item.id === agent?.id || item.projectId !== projectId) return false;
          const other = String(item.workspaceRoot ?? "");
          const current = String(workspaceRoot ?? "");
          if (!other || !current) return true;
          return (
            other === current ||
            other.startsWith(`${current}/`) ||
            current.startsWith(`${other}/`)
          );
        })
      : null;

  // The modal stays mounted between opens, so each open must start from the
  // current props rather than leftovers from the previous one.
  useEffect(() => {
    if (!isOpen) return;
    setName(agent?.name ?? "");
    setProjectId(agent?.projectId ?? projects[0]?.id ?? "");
    setMode(resolveConnectionMode(agent, initialMode, directAllowed));
    setServerUrl(agent?.serverUrl ?? defaults.serverUrl);
    setPassword(agent?.password ?? defaults.password);
    setError("");
  }, [isOpen, initialMode]);

  // The HPC service exists per user and is granted through an engine access
  // group, so a user without the grant cannot create one at all: the model list
  // answers that before any request is sent, and the service fields stay locked
  // behind the access request instead of failing after the click.
  const access = useAgentServiceAccess();
  const serviceLocked =
    serviceMode &&
    (access === AGENT_SERVICE_CHECKING || access === AGENT_SERVICE_DENIED);

  useEffect(() => {
    if (!isOpen || !serviceMode || access === AGENT_SERVICE_DENIED) return;
    let cancelled = false;
    setProjectsLoading(true);
    setProjectsError("");
    listServiceProjects()
      .then((rows) => {
        if (cancelled) return;
        setProjects(rows);
        setProjectId((current) =>
          rows.some((item) => item.id === current)
            ? current
            : rows[0]?.id ?? "",
        );
      })
      .catch((reason) => {
        if (!cancelled) {
          setProjects([]);
          setProjectsError(
            reason instanceof Error ? reason.message : String(reason),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setProjectsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, serviceMode, access]);

  useEffect(() => {
    setWorkspaceRoot(
      projectId && agent?.projectId === projectId ? agent.workspaceRoot ?? "" : "",
    );
  }, [projectId, agent?.projectId, agent?.workspaceRoot]);

  useEffect(() => {
    if (!isOpen || !serviceMode || !projectId) return;
    let cancelled = false;
    setWorkspaceLoading(true);
    setWorkspaceError("");
    listProjectFiles(projectId, workspaceRoot, { hidden: true })
      .then((body) => {
        if (cancelled) return;
        setWorkspaceEntries(
          (Array.isArray(body?.entries) ? body.entries : []).filter(
            (entry) => entry.type === "dir",
          ),
        );
      })
      .catch((reason) => {
        if (!cancelled) {
          setWorkspaceEntries([]);
          setWorkspaceError(
            reason instanceof Error ? reason.message : String(reason),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setWorkspaceLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, serviceMode, projectId, workspaceRoot]);

  const submit = async () => {
    if (saving || serviceLocked || (serviceMode && !project)) return;
    setSaving(true);
    setError("");
    let next = {
      ...(agent ?? {}),
      id: agent?.id ?? newId(),
      name: name.trim() || project?.name || t("agents.default_name"),
      // `local` is no longer a user choice: an external server is always
      // configured here, while a service agent keeps the flag it had so
      // features that gate on `local !== false` are unaffected.
      local: serviceMode ? agent?.local !== false : true,
      serverUrl: serverUrl.trim(),
      username: agent?.username ?? defaults.username,
      password,
      passwordSource: password === defaults.password ? "config" : "custom",
    };
    let createdServiceId = null;
    let replacedServiceId = null;
    try {
      if (serviceMode) {
        // The service starts an OpenCode backend for this agent; its proxy prefix
        // becomes the agent's server URL and no basic auth is stored.
        let serviceAgentId = agent?.serviceAgentId;
        let apiVersion = agent?.apiVersion;
        if (!serviceAgentId) {
          const created = await createServiceAgent({
            name: next.name,
            projectId: project.id,
            workspaceRoot,
          });
          serviceAgentId = created.serviceAgentId;
          createdServiceId = serviceAgentId;
          apiVersion = created.apiVersion;
          next.serverUrl = created.serverUrl;
        }
        next = {
          ...next,
          projectId: serviceAgentLocked ? agent.projectId : project.id,
          workspaceRoot: serviceAgentLocked
            ? agent.workspaceRoot ?? ""
            : workspaceRoot,
          serviceAgentId,
          apiVersion,
          serviceManaged: true,
          username: defaults.username,
          password: "",
          passwordSource: "service",
        };
      } else {
        const {
          serviceAgentId: _id,
          serviceManaged: _managed,
          projectId: _project,
          ...direct
        } = next;
        // `updateAgent` merges shallowly, so omitting these would leave the
        // service identity of the row this agent used to be on it. Every later
        // request would then go to `/agents/<id>` (and through the tunnel)
        // instead of the direct server URL. Clear them explicitly.
        next = {
          ...direct,
          ...(editing
            ? {
                serviceAgentId: null,
                serviceManaged: false,
                projectId: null,
              }
            : {}),
        };
        if (agent?.serviceAgentId) replacedServiceId = agent.serviceAgentId;
      }
      const connectionChanged =
        !editing ||
        next.serverUrl !== agent.serverUrl ||
        next.password !== agent.password;

      let patch = next;
      if (connectionChanged) {
        await getOpencodeInfo(next);
        const session = await createOpencodeSession(
          next,
          `${next.name || project?.name || ""} agent`,
        );
        patch = { ...next, sessionId: session.id };
      }
      if (editing) updateAgent(agent.id, patch);
      else onCreate?.(patch);
      if (replacedServiceId) {
        // Switching a local agent back to a direct connection leaves nothing
        // for the service to own.
        await deleteServiceAgent(replacedServiceId).catch(() => {});
      }
      onClose();
    } catch (reason) {
      if (createdServiceId) {
        // Do not leave a container behind for an agent that was never saved.
        await deleteServiceAgent(createdServiceId).catch(() => {});
      }
      // A 409 is the service's own capacity answer (a backend is full) or a row
      // it will not serve; its message names the reason, so show it verbatim.
      setError(
        t("agents.connect_failed", {
          error: reason instanceof Error ? reason.message : String(reason),
        }),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} titleKey="agents.add_title">
      <div className="flex flex-col gap-3 pb-2 text-sm">
        {directAllowed ? (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-base-content/70">
              {t("agents.connection_label")}
            </span>
            <div
              role="group"
              aria-label={t("agents.connection_label")}
              className="tabs tabs-box tabs-sm grid min-h-10 grid-cols-2"
            >
              {CONNECTION_MODES.map((option) => {
                const selected = option === connectionMode;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setMode(option);
                      // The previous attempt's error belongs to the mode that
                      // produced it.
                      setError("");
                    }}
                    className={`tab h-auto min-w-0 whitespace-normal px-2 py-2 text-center text-xs font-medium leading-tight ${
                      selected ? "tab-active text-accent!" : "text-base-content/70!"
                    }`}
                  >
                    {t(`agents.mode_${option}`)}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-[11px] leading-relaxed text-base-content/60">
            {t("agents.service_forced_hint")}
          </p>
        )}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-base-content/70">
            {t("agents.name_label")}
          </span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("agents.name_placeholder")}
            disabled={serviceLocked}
            className="input input-bordered w-full"
          />
        </label>
        {serviceMode && (
          <>
            <div className="flex flex-col gap-1">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-base-content/70">
                  {t("agents.hpc_project_label")}
                </span>
                <select
                  value={projectId}
                  onChange={(event) => setProjectId(event.target.value)}
                  disabled={serviceLocked || projectsLoading || serviceAgentLocked}
                  className="select select-bordered w-full"
                >
                  {projectsLoading ? (
                    <option value="">{t("agents.hpc_projects_loading")}</option>
                  ) : null}
                  {projects.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              {/* The hint describes picking a project, which no denied user can
                  do; the warning below says why instead. */}
              {access !== AGENT_SERVICE_DENIED && (
                <p className="text-[11px] leading-relaxed text-base-content/70">
                  {projectsError || t("agents.hpc_project_hint")}
                </p>
              )}
            </div>
            <fieldset
              disabled={serviceAgentLocked}
              className="flex flex-col gap-1"
            >
              <span className="text-xs font-medium text-base-content/70">
                {t("agents.workspace_folder")}
              </span>
              <div className="flex items-center gap-1 rounded-lg border border-base-300 px-2 py-1">
                <button
                  type="button"
                  className="shrink-0 rounded px-1.5 py-0.5 hover:bg-base-200 disabled:opacity-40"
                  disabled={!workspaceRoot}
                  title={t("agents.workspace_up")}
                  aria-label={t("agents.workspace_up")}
                  onClick={() => setWorkspaceRoot(parentPath(workspaceRoot))}
                >
                  ↑
                </button>
                <nav
                  aria-label={t("agents.workspace_folder")}
                  className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto whitespace-nowrap text-[11px]"
                >
                  <button
                    type="button"
                    className={`shrink-0 rounded px-1 py-0.5 hover:bg-base-200 ${workspaceRoot ? "text-base-content/60" : "font-medium"}`}
                    aria-current={workspaceRoot ? undefined : "page"}
                    onClick={() => setWorkspaceRoot("")}
                    title={t("agents.workspace_root")}
                  >
                    {project?.name || t("agents.workspace_root")}
                  </button>
                  {workspaceRoot.split("/").filter(Boolean).map((segment, index, parts) => {
                    const path = parts.slice(0, index + 1).join("/");
                    const current = path === workspaceRoot;
                    return (
                      <span key={path} className="flex shrink-0 items-center gap-0.5">
                        <span className="text-base-content/70">/</span>
                        <button
                          type="button"
                          className={`rounded px-1 py-0.5 hover:bg-base-200 ${current ? "font-medium" : "text-base-content/60"}`}
                          aria-current={current ? "page" : undefined}
                          onClick={() => setWorkspaceRoot(path)}
                        >
                          {segment}
                        </button>
                      </span>
                    );
                  })}
                </nav>
                <span
                  className="max-w-36 shrink-0 truncate font-mono text-[10px] text-base-content/70"
                  title={`/${workspaceRoot}`}
                >
                  /{workspaceRoot || ""}
                </span>
                <button
                  type="button"
                  className="shrink-0 rounded px-1.5 py-0.5 hover:bg-base-200"
                  onClick={async () => {
                    const name = window.prompt(t("agents.new_folder_prompt"));
                    if (!name?.trim()) return;
                    try {
                      await createProjectFolder(
                        projectId,
                        joined(workspaceRoot, name.trim()),
                      );
                      setWorkspaceRoot(joined(workspaceRoot, name.trim()));
                    } catch (reason) {
                      setWorkspaceError(
                        reason instanceof Error ? reason.message : String(reason),
                      );
                    }
                  }}
                >
                  {t("agents.new_folder")}
                </button>
              </div>
              <div className="max-h-32 overflow-auto rounded-lg border border-base-300 p-1">
                {workspaceLoading ? (
                  <p
                    role="status"
                    className="flex items-center gap-2 px-1 text-[11px] text-base-content/70"
                  >
                    <span
                      className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"
                      aria-hidden="true"
                    />
                    {t("agents.hpc_projects_loading")}
                  </p>
                ) : workspaceError ? (
                  <p className="px-1 text-[11px] text-error">{workspaceError}</p>
                ) : workspaceEntries.length === 0 ? (
                  <p className="px-1 text-[11px] text-base-content/70">
                    {t("agents.no_subfolders")}
                  </p>
                ) : (
                  workspaceEntries.map((entry) => (
                    <button
                      key={entry.name}
                      type="button"
                      className="block w-full truncate rounded px-1 py-0.5 text-left hover:bg-base-200"
                      onClick={() => setWorkspaceRoot(joined(workspaceRoot, entry.name))}
                    >
                      {entry.name}/
                    </button>
                  ))
                )}
              </div>
              {overlap ? (
                <div role="alert" className="alert alert-warning text-[11px]">
                  {t("agents.workspace_overlap", { name: overlap.name })}
                </div>
              ) : null}
            </fieldset>
            {access === AGENT_SERVICE_DENIED ? (
              <div role="alert" className="alert alert-warning text-xs">
                <FontAwesomeIcon icon={faCircleInfo} className="text-base shrink-0" />
                <span>
                  <span className="block font-medium">
                    {t("agents.service_unavailable")}
                  </span>
                  {t("agents.service_request_access")}
                </span>
              </div>
            ) : access === AGENT_SERVICE_CHECKING ? (
              <p className="text-[11px] leading-relaxed text-base-content/70">
                {t("agents.service_checking")}
              </p>
            ) : (
              <p className="text-[11px] leading-relaxed text-base-content/70">
                {t("agents.service_hint")}
              </p>
            )}
          </>
        )}
        {!serviceMode && (
          <>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-base-content/70">
                {t("agents.server_url_label")}
              </span>
              <input
                value={serverUrl}
                onChange={(event) => setServerUrl(event.target.value)}
                placeholder="http://127.0.0.1:9000"
                className="input input-bordered w-full"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-base-content/70">
                {t("agents.server_password_label")}
              </span>
              <input
                type="password"
                autoComplete="off"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="input input-bordered w-full"
              />
            </label>
            <p className="text-[11px] leading-relaxed text-base-content/70">
              {t("agents.connect_hint")}
            </p>
          </>
        )}
        {error && <p className="text-xs text-error">{error}</p>}
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            className="btn btn-accent"
            onClick={submit}
            disabled={
              saving ||
              serviceLocked ||
              (serviceMode && (!project || projectsLoading))
            }
          >
            {saving
              ? t("agents.connecting")
              : editing
                ? t("common.save")
                : t("agents.add")}
          </button>
        </div>
      </div>
    </BaseModal>
  );
}
