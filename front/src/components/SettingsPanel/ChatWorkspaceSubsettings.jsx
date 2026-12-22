import { useTranslation } from "react-i18next";
import { storageAccessEnabled } from "../../agent/storageAccess";
import WorkspaceSettings from "../Workspace/WorkspaceSettings";

/** The per-chat switches from the Workspace menu, reusable in saved chat settings. */
export default function ChatWorkspaceSubsettings({ localState, setLocalState }) {
  const { t } = useTranslation();
  const settings = localState?.settings ?? {};
  const storageOn = storageAccessEnabled(settings);
  const writeOn = settings?.tools?.workspace_write_access !== false;

  const setTool = (key, value) =>
    setLocalState((previous) => ({
      ...previous,
      settings: {
        ...previous.settings,
        tools: { ...previous.settings?.tools, [key]: value },
      },
      flush: true,
    }));

  return (
    <div className="flex flex-col gap-2">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-base-content/45">
          {t("workspace.chat_workspaces")}
        </p>
        <label className="flex cursor-pointer select-none items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            checked={storageOn}
            onChange={(event) =>
              setTool("browser_storage", event.target.checked)
            }
          />
          <span>{t("workspace.access_storage")}</span>
        </label>
        <label
          className={`flex select-none items-start gap-2 pl-6 text-sm ${
            storageOn ? "cursor-pointer" : "cursor-not-allowed opacity-50"
          }`}
        >
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            checked={writeOn}
            disabled={!storageOn}
            onChange={(event) =>
              setTool("workspace_write_access", event.target.checked)
            }
          />
          <span>{t("settings.label_write_access")}</span>
        </label>
      </div>
      <WorkspaceSettings localState={localState} setLocalState={setLocalState} />
    </div>
  );
}
