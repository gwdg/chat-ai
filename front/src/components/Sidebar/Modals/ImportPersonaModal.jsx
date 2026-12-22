import React, { useState, useEffect } from "react";
import { Trans } from "react-i18next";
import { useNavigate } from "react-router";
import BaseModal from "../../../modals/BaseModal";
import { useImportConversation } from "../../../hooks/useImportConversation";
import i18n from "../../../i18n";
import {
  PERSONA_REPO,
  fetchPersona,
  loadPersonaCatalog,
} from "../../../utils/personaCatalog";
import { useToast } from "../../../hooks/useToast";
import { useWorkspaceList } from "../../../db/workspaceDb";
import { isFeatureEnabled } from "../../../config/deployment";
import {
  agentsTitleBase,
  loadWorkspacePersonas,
} from "../../../utils/workspacePersonas";
import { getDefaultSystemPrompt } from "../../../utils/conversationUtils";
import { readWorkspaceInstructionFile } from "../../../workspace/instructions";
import {
  Folder,
  FolderOpen,
  Bot,
  GraduationCap,
  Menu,
  CircleHelp,
} from "lucide-react";

export default function ImportPersonaModal({
  isOpen,
  onClose,
  onFileSelect,
  onError,
  repoOwner = PERSONA_REPO.owner,
  repoName = PERSONA_REPO.name,
  topicId = null,
  workspaceId = null,
}) {
  const [selectedPath, setSelectedPath] = useState(null);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState(null);
  const [rootContents, setRootContents] = useState({ folders: [], files: [] });
  const [currentFolderContents, setCurrentFolderContents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingFolder, setLoadingFolder] = useState(false);
  const [error, setError] = useState(null);
  const [folderStructure, setFolderStructure] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [workspaceGroups, setWorkspaceGroups] = useState([]);
  const workspaceList = useWorkspaceList();

  const { notifySuccess, notifyError } = useToast();
  const importConversation = useImportConversation();
  const navigate = useNavigate();
  const workspaceSignature = workspaceList
    .map((workspace) => `${workspace.id}:${workspace.name || ""}`)
    .join("|");

  const toFileEntry = (persona) => {
    const name = persona.path.split("/").pop() || persona.path;
    return {
      path: persona.path,
      name,
      title: persona.title || name.replace(/\.json$/i, ""),
      subtitle: persona.course
        ? `${i18n.t("course.badge")} • ${
            persona.description || persona.title || name
          }`
        : persona.description || "",
      course: Boolean(persona.course),
      courseId: persona.course?.id || "",
      sha: persona.path,
    };
  };

  const sortFiles = (files) =>
    files.sort((a, b) => (a.title || a.name).localeCompare(b.title || b.name));

  // The catalog is either the GitHub library or the directory configured in
  // `front.json`; both answer with the same entries, so the browser does not
  // need to know which source is active.
  const fetchRootContents = async () => {
    setLoading(true);
    setError(null);

    try {
      const personas = await loadPersonaCatalog();
      const folders = [
        ...new Set(
          personas
            .filter((persona) => persona.path.includes("/"))
            .map((persona) => persona.path.split("/")[0]),
        ),
      ]
        .sort((a, b) => a.localeCompare(b))
        .map((name) => ({ name, path: name, sha: name }));
      const files = sortFiles(
        personas
          .filter((persona) => !persona.path.includes("/"))
          .map(toFileEntry),
      );

      setRootContents({ folders, files });
    } catch (err) {
      setError(err.message);
      setRootContents({ folders: [], files: [] });
    } finally {
      setLoading(false);
    }
  };

  const fetchFolderContents = async (path) => {
    setLoadingFolder(true);
    setError(null);

    try {
      const personas = await loadPersonaCatalog();
      const files = sortFiles(
        personas
          .filter((persona) => persona.path.startsWith(`${path}/`))
          .filter(
            (persona) =>
              !persona.path.slice(path.length + 1).includes("/"),
          )
          .map(toFileEntry),
      );
      setCurrentFolderContents(files);
      setFolderStructure((prev) => ({ ...prev, [path]: files }));
    } catch (err) {
      setError(err.message);
      setCurrentFolderContents([]);
    } finally {
      setLoadingFolder(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRootContents();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setWorkspaceGroups([]);
      return;
    }
    let cancelled = false;
    const scoped = workspaceId
      ? workspaceList.filter((workspace) => workspace.id === workspaceId)
      : workspaceList;
    void loadWorkspacePersonas(scoped).then((groups) => {
      if (!cancelled) setWorkspaceGroups(groups);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, workspaceId, workspaceSignature]);

  useEffect(() => {
    if (!isOpen) {
      setSelectedPath(null);
      setSelectedWorkspaceId(null);
      setRootContents({ folders: [], files: [] });
      setCurrentFolderContents([]);
      setFolderStructure({});
      setError(null);
      setSidebarOpen(false);
    }
  }, [isOpen]);

  const handleFolderClick = (folder) => {
    setSelectedWorkspaceId(null);
    // If clicking the same folder, toggle visibility
    if (selectedPath === folder.path) {
      setSelectedPath(null);
      setCurrentFolderContents([]);
    } else {
      setSelectedPath(folder.path);
      setSidebarOpen(false); // Close sidebar on mobile after selection

      // Fetch contents if not cached
      if (!folderStructure[folder.path]) {
        fetchFolderContents(folder.path);
      } else {
        setCurrentFolderContents(folderStructure[folder.path]);
      }
    }
  };

  const handleWorkspaceClick = (workspaceId) => {
    setSelectedPath(null);
    setCurrentFolderContents([]);
    setSelectedWorkspaceId((current) =>
      current === workspaceId ? null : workspaceId,
    );
    setSidebarOpen(false);
  };

  const handleFileImport = async (file) => {
    try {
      setLoading(true);
      const isAgentsPersona =
        file.source === "workspace-agents" || file.source === "chat-agents";
      const agentsContent = isAgentsPersona
        ? file.source === "chat-agents"
          ? file.agentsContent ?? null
          : await readWorkspaceInstructionFile(
              file.workspaceId,
              file.workspaceName,
            )
        : null;
      if (isAgentsPersona && agentsContent === null) {
        throw new Error("Could not read AGENTS.md");
      }
      const parsed = isAgentsPersona
        ? {
            title:
              agentsTitleBase(file.chatName) ||
              agentsTitleBase(file.workspaceName) ||
              file.workspaceName ||
              "AGENTS.md",
            messages: [
              { role: "system", content: getDefaultSystemPrompt() },
            ],
          }
        : file.source === "workspace"
          ? file.data
          : (await fetchPersona(file.path)).data;

      const courseId = String(parsed?.course?.id || file.courseId || "").trim();
      if (courseId) {
        onClose();
        navigate(`/course/${courseId}`);
        return;
      }

      await importConversation(parsed, false, topicId, {
        rootFiles: isAgentsPersona
          ? [{ path: "/AGENTS.md", content: agentsContent }]
          : undefined,
        workspaceId:
          file.source === "workspace" ||
          file.source === "workspace-agents" ||
          file.source === "chat-agents"
            ? file.workspaceId
            : workspaceId,
        persona: {
          title: parsed?.title || file.title,
          description:
            parsed?.subtitle || parsed?.description || file.subtitle || "",
          category:
            file.source === "workspace" ||
            file.source === "workspace-agents" ||
            file.source === "chat-agents"
              ? ""
              : typeof file.path === "string"
                ? file.path.split("/").slice(0, -1).join("/")
                : "",
          path: file.path,
          ...(file.source === "workspace" ||
          file.source === "workspace-agents" ||
          file.source === "chat-agents"
            ? {
                source: "workspace",
                workspaceId: file.workspaceId,
                workspaceName: file.workspaceName,
                ...(file.chatName ? { chatName: file.chatName } : {}),
              }
            : {}),
        },
      });
      onClose();
    } catch (err) {
      console.error("Import error:", err);
      if (onError) onError("Failed to import persona");
    } finally {
      setLoading(false);
    }
  };

  const handleInsertFromClipboard = async () => {
    try {
      if (!navigator?.clipboard?.readText) {
        throw new Error("Clipboard API not available in this context.");
      }
      setLoading(true);
      const raw = await navigator.clipboard.readText();
      if (!raw?.trim()) throw new Error("Clipboard is empty.");

      const cleaned = raw.replace(/,(\s*[}$])/g, "$1");
      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        throw new Error(
          i18n.t("persona.importFromClipboardErrorInvalidJson")
        );
      }
      try {
        await importConversation(parsed, false, topicId, {
          workspaceId,
          persona: {
            title: parsed?.title,
            description: parsed?.subtitle || parsed?.description || "",
          },
        });
      } catch (err) {
        console.error("Import error:", err);
        throw new Error(
          i18n.t("persona.importFromClipboardErrorInvalidPersona")
        );
      }

      onClose();
    } catch (err) {
      console.error("Clipboard import error:", err);
      const msg = err?.message || "Failed to import persona from clipboard.";
      onError
        ? onError(msg)
        : notifyError(
            i18n.t("persona.importFromClipboardErrorInvalidJson")
          );
    } finally {
      setLoading(false);
    }
  };

  const renderSidebarFile = (file) => {
    const Icon = file.course ? GraduationCap : Bot;
    return (
      <div
        key={file.sha}
        onClick={() => handleFileImport(file)}
        className="flex items-center gap-2 px-3 py-1.5 hover:bg-base-200 cursor-pointer rounded transition-colors group"
      >
        <Icon
          className={`w-4 h-4 flex-shrink-0 ${
            file.course ? "text-accent" : "text-success"
          }`}
        />
        <span className="text-xs text-base-content truncate flex-1">
          {file.title || file.name.replace(".json", "")}
        </span>
      </div>
    );
  };

  const selectedWorkspace = workspaceGroups.find(
    (group) => group.workspaceId === selectedWorkspaceId,
  );

  const renderFileCard = (file) => (
    <div
      key={file.sha}
      onClick={() => handleFileImport(file)}
      className="flex flex-col items-center p-3 hover:bg-base-200 rounded-lg cursor-pointer transition-all hover:shadow-md group"
    >
      {file.course ? (
        <GraduationCap className="w-10 h-10 mb-2 text-accent group-hover:scale-110 transition-transform" />
      ) : (
        <Bot className="w-10 h-10 mb-2 text-info group-hover:scale-110 transition-transform" />
      )}
      <p className="text-xs font-medium text-base-content text-center line-clamp-2">
        {file.title}
      </p>
      {file.course && (
        <span
          data-guide="persona-course-badge"
          className="badge badge-accent badge-outline badge-sm mt-1"
        >
          {i18n.t("course.badge")}
        </span>
      )}
      <p className="text-xs text-base-content/70 mt-1 text-center line-clamp-1">
        {file.subtitle}
      </p>
    </div>
  );

  const renderContentGrid = () => {
    if (loadingFolder) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-info"></div>
        </div>
      );
    }

    if (selectedWorkspace) {
      if (selectedWorkspace.personas.length === 0) {
        return (
          <div className="flex flex-col items-center justify-center h-full text-base-content/70">
            <FolderOpen className="w-16 h-16 mb-4 text-base-content/30" />
            <p className="text-sm">
              <Trans i18nKey="persona.emptyFolder" />
            </p>
          </div>
        );
      }
      return (
        <div
          data-guide="persona-files"
          className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 p-4"
        >
          {selectedWorkspace.personas.map(renderFileCard)}
        </div>
      );
    }

    if (!selectedPath) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-base-content/70">
          <Folder className="w-16 h-16 mb-4 text-base-content/30" />
          <p className="text-sm font-medium">
            <Trans i18nKey="persona.selectFolder" />
          </p>
          <p className="text-xs mt-2 text-center px-4">
            <Trans i18nKey="persona.selectFolderDescription" />
          </p>
        </div>
      );
    }

    if (currentFolderContents.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-base-content/70">
          <FolderOpen className="w-16 h-16 mb-4 text-base-content/30" />
          <p className="text-sm">
            <Trans i18nKey="persona.emptyFolder" />
          </p>
        </div>
      );
    }

    return (
      <div
        data-guide="persona-files"
        className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-3 p-4"
      >
        {currentFolderContents.map(renderFileCard)}
      </div>
    );
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey={null}
      maxWidth="max-w-4xl"
    >
      {/* Header */}
      <div className="flex justify-between items-center px-4 sm:px-6 py-4 border-b border-base-300">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="sm:hidden p-1 hover:bg-base-200 rounded transition-colors"
          >
            <Menu className="w-5 h-5 text-base-content/70" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-base-content">
              <Trans i18nKey="persona.personaLibrary" />
            </h2>
            <p className="text-xs text-base-content/70">
              <Trans i18nKey="persona.browsePersonas" />
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex h-[400px] sm:h-[450px] relative overflow-hidden">
        {/* Sidebar */}
        <div
          className={`
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          sm:translate-x-0 transition-transform duration-200 ease-in-out
          absolute sm:relative z-50 sm:z-auto
          w-56 sm:w-60 h-full
          border-r border-base-300 
 bg-base-200 
          overflow-y-auto
        `}
        >
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-info"></div>
            </div>
          ) : (
            <div className="p-3">
              {/* Folders Section */}
              <div className="mb-4" data-guide="persona-categories">
                <h3 className="text-xs font-semibold text-base-content/70 uppercase tracking-wider mb-2 px-1">
                  <Trans i18nKey="persona.categories" />
                </h3>
                {rootContents.folders.map((folder) => (
                  <div
                    key={folder.sha}
                    onClick={() => handleFolderClick(folder)}
                    data-guide={
                      folder.name.toLowerCase() === "courses"
                        ? "persona-courses"
                        : undefined
                    }
                    className={`flex items-center gap-2 px-3 py-1.5 rounded cursor-pointer transition-colors ${
                      selectedPath === folder.path
                        ? "bg-info/10 text-info"
                        : "hover:bg-base-200 text-base-content"
                    }`}
                  >
                    {selectedPath === folder.path ? (
                      <FolderOpen className="w-4 h-4 text-info flex-shrink-0" />
                    ) : (
                      <Folder className="w-4 h-4 text-info flex-shrink-0" />
                    )}
                    <span className="text-xs font-medium truncate flex-1">
                      {folder.name}
                    </span>
                  </div>
                ))}
              </div>

              {/* Direct Files Section */}
              {rootContents.files.length > 0 && (
                <div data-guide="persona-quick-import">
                  <h3 className="text-xs font-semibold text-base-content/70 uppercase tracking-wider mb-2 px-1">
                    <Trans i18nKey="persona.quickImport" />
                  </h3>
                  {rootContents.files.map(renderSidebarFile)}
                </div>
              )}

              {/* Workspace Personas */}
              {isFeatureEnabled("workspaces") && (
                <div data-guide="persona-workspaces" className="mt-4">
                  <h3 className="text-xs font-semibold text-base-content/70 uppercase tracking-wider mb-2 px-1 flex items-center gap-1">
                    <Trans i18nKey="persona.workspaceSources" />
                    <span
                      title={i18n.t("persona.workspaceSourcesEmpty")}
                      className="normal-case"
                    >
                      <CircleHelp
                        size={12}
                        aria-label={i18n.t("persona.workspaceSourcesEmpty")}
                        className="text-base-content/50"
                      />
                    </span>
                  </h3>
                  {workspaceGroups.map((group) => (
                    <div
                      key={group.workspaceId}
                      onClick={() => handleWorkspaceClick(group.workspaceId)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded cursor-pointer transition-colors ${
                        selectedWorkspaceId === group.workspaceId
                          ? "bg-info/10 text-info"
                          : "hover:bg-base-200 text-base-content"
                      }`}
                    >
                      {selectedWorkspaceId === group.workspaceId ? (
                        <FolderOpen className="w-4 h-4 text-info flex-shrink-0" />
                      ) : (
                        <Folder className="w-4 h-4 text-info flex-shrink-0" />
                      )}
                      <span className="text-xs font-medium truncate flex-1">
                        {group.workspaceName}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 bg-base-100 overflow-y-auto relative">
          {/* Mobile Sidebar Overlay - only on content area */}
          {sidebarOpen && (
            <div
              className="sm:hidden absolute inset-0 bg-transparent backdrop-blur-md bg-opacity-45 dark:bg-opacity-30 z-40"
              onClick={() => setSidebarOpen(false)}
            />
          )}
          {renderContentGrid()}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 sm:px-6 py-3 border-t border-base-300 bg-base-200">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex gap-3">
            <button
              onClick={handleInsertFromClipboard}
              disabled={loading}
              className="btn btn-info btn-sm text-xs"
            >
              <Trans i18nKey="persona.importFromClipboard" />
            </button>
            <button
              onClick={() =>
                window.open(
                  `https://github.com/${repoOwner}/${repoName}`,
                  "_blank"
                )
              }
              className="cursor-pointer px-3 py-1.5 bg-base-300 hover:bg-base-300 text-base-content rounded-lg transition-colors text-xs"
            >
              <Trans i18nKey="persona.createOwn" />
            </button>
          </div>
          <p className="text-xs text-base-content/70">
            <Trans
              i18nKey="persona.categoryCount"
              values={{
                folders: rootContents.folders.length,
                files:
                  rootContents.files.length +
                  workspaceGroups.reduce(
                    (count, group) => count + group.personas.length,
                    0,
                  ),
              }}
            />
          </p>
        </div>
      </div>
    </BaseModal>
  );
}
