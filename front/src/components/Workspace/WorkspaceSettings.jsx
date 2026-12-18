import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import { isAgentEnabled } from "../../apis/agentEndpoints";
import { isFeatureEnabled } from "../../config/deployment";
import { updateWorkspace } from "../../db/workspaceDb";
import {
  selectAllMemories,
  selectDefaultMemoryGroup,
  selectMemoryGroups,
} from "../../Redux/reducers/userSettingsReducer";
import ToolLimit from "../SettingsPanel/ToolLimit";

// The Browser agent is the default workflow, so this section only keeps the per-chat limit for
// tool calls. Writing is part of "Access storage" (see WorkspaceAttachButton).
export default function WorkspaceSettings({
  localState,
  setLocalState,
  workspaces = [],
}) {
  const { t } = useTranslation();
  const agentMode = isAgentEnabled();
  const memoriesEnabled = isFeatureEnabled("memories");
  const memoryGroups = useSelector(selectMemoryGroups);
  const defaultMemoryGroup = useSelector(selectDefaultMemoryGroup);
  const memories = useSelector(selectAllMemories);
  const groupOptions = [
    { id: "default", name: t("settings.memory_mode.default_group_name") },
    ...memoryGroups,
  ];
  const defaultGroupName =
    groupOptions.find((group) => group.id === defaultMemoryGroup)?.name ||
    t("settings.memory_mode.default_group_name");
  const countForGroup = (groupId) =>
    memories.filter((memory) => (memory.groupId ?? "default") === groupId)
      .length;
  const workspaceGroupValue = (workspace) => {
    const value =
      typeof workspace?.memoryGroupId === "string"
        ? workspace.memoryGroupId.trim()
        : "";
    if (
      value &&
      (value === "default" ||
        memoryGroups.some((group) => group.id === value))
    ) {
      return value;
    }
    return "default";
  };

  return (
    <>
      {memoriesEnabled && workspaces.length > 0 && (
        <div
          data-guide="workspace-memory-group"
          className="space-y-2 border-t border-base-300 pt-3"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-base-content/45">
            {t("workspace.memory_group_title")}
          </p>
          <p className="text-[11px] leading-relaxed text-base-content/60">
            {t("workspace.memory_group_hint")}
          </p>
          {workspaces.map((workspace) => (
            <label key={workspace.id} className="flex items-center gap-2">
              <span
                className="min-w-0 flex-1 truncate text-xs font-medium text-accent"
                title={workspace.name}
              >
                {workspace.name}
              </span>
              <select
                data-guide="workspace-memory-group-select"
                aria-label={t("workspace.memory_group_label_for", {
                  workspace: workspace.name,
                })}
                value={workspaceGroupValue(workspace)}
                onChange={(event) =>
                  void updateWorkspace(workspace.id, {
                    memoryGroupId: event.target.value,
                  })
                }
                className="select select-bordered select-xs min-w-0 flex-1"
              >
                <option value="default">
                  {defaultMemoryGroup === "default"
                    ? t("settings.memory_mode.default_group_name")
                    : t("settings.memory_mode.group_default", {
                        group: defaultGroupName,
                      })}{" "}
                  ({countForGroup(defaultMemoryGroup)})
                </option>
                {memoryGroups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({countForGroup(group.id)})
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
      <div className="space-y-2 border-t border-base-300 pt-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-base-content/45">
          {t("workspace.settings_title")}
        </p>
        {agentMode && (
          <ToolLimit localState={localState} setLocalState={setLocalState} />
        )}
      </div>
    </>
  );
}
