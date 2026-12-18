export const DEFAULT_MEMORY_GROUP_ID = "default";

export const normalizeMemoryGroupId = (value) =>
  typeof value === "string" ? value.trim() : "";

export const memoryGroupExists = (memoryGroups, groupId) => {
  const id = normalizeMemoryGroupId(groupId);
  if (!id) return false;
  return (
    id === DEFAULT_MEMORY_GROUP_ID ||
    (Array.isArray(memoryGroups) &&
      memoryGroups.some((group) => group?.id === id))
  );
};

const containerMemoryGroup = (container, memoryGroups) => {
  const raw =
    typeof container?.memoryGroupId === "string"
      ? container.memoryGroupId.trim()
      : "";
  if (
    raw &&
    raw !== DEFAULT_MEMORY_GROUP_ID &&
    memoryGroupExists(memoryGroups, raw)
  ) {
    return raw;
  }
  return null;
};

/**
 * The first attached workspace that names a valid memory group. "default" and
 * unknown ids (for example a group deleted after it was assigned) mean no
 * workspace override, so the next source applies.
 */
export const workspaceMemoryGroup = (workspaces, memoryGroups = []) => {
  if (!Array.isArray(workspaces)) return null;
  for (const workspace of workspaces) {
    const groupId = containerMemoryGroup(workspace, memoryGroups);
    if (groupId) {
      return {
        workspaceId: workspace.id || "",
        workspaceName: workspace.name || "",
        groupId,
      };
    }
  }
  return null;
};

export const folderMemoryGroup = (folder, memoryGroups = []) => {
  const groupId = containerMemoryGroup(folder, memoryGroups);
  if (!groupId) return null;
  return {
    folderId: folder.id || "",
    folderName: folder.name || "",
    groupId,
  };
};

/**
 * Resolve the memory group for a conversation:
 * 1. an explicit valid per-chat memory_group_override wins,
 * 2. otherwise a memory group assigned to an attached workspace,
 * 3. otherwise the user's global default memory group.
 */
export const resolveMemoryGroup = ({
  settings = {},
  memoryGroups = [],
  defaultMemoryGroup = DEFAULT_MEMORY_GROUP_ID,
  workspaces = [],
  folder = null,
} = {}) => {
  const override = normalizeMemoryGroupId(settings?.memory_group_override);
  if (
    override &&
    override !== DEFAULT_MEMORY_GROUP_ID &&
    memoryGroupExists(memoryGroups, override)
  ) {
    return {
      groupId: override,
      source: "conversation",
      workspaceId: null,
      workspaceName: "",
      folderId: null,
      folderName: "",
    };
  }
  const workspace = workspaceMemoryGroup(workspaces, memoryGroups);
  if (workspace) {
    return {
      ...workspace,
      source: "workspace",
      folderId: null,
      folderName: "",
    };
  }
  const topic = folderMemoryGroup(folder, memoryGroups);
  if (topic) {
    return {
      ...topic,
      source: "topic",
      workspaceId: null,
      workspaceName: "",
    };
  }
  const globalDefault =
    memoryGroupExists(memoryGroups, defaultMemoryGroup)
      ? normalizeMemoryGroupId(defaultMemoryGroup)
      : DEFAULT_MEMORY_GROUP_ID;
  return {
    groupId: globalDefault,
    source: "default",
    workspaceId: null,
    workspaceName: "",
    folderId: null,
    folderName: "",
  };
};
