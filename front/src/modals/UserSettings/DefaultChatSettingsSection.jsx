import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { ChevronRight, Trash2 } from "lucide-react";
import {
  deleteChatSettingsPreset,
  selectUserSettings,
} from "../../Redux/reducers/userSettingsReducer";
import {
  getDefaultSettings,
  getDefaultSystemPrompt,
} from "../../utils/conversationUtils";
import ChatSettingsSnapshotEditor from "./ChatSettingsSnapshotEditor";

export default function DefaultChatSettingsSection({ modelsData, onEditingChange }) {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const userSettings = useSelector(selectUserSettings);
  const standard = userSettings?.default_chat_settings;
  const presets = userSettings?.chat_settings_presets ?? [];
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const standardLabel = t("user_settings.chat_settings_presets.standard");
  const needle = query.trim().toLocaleLowerCase();
  const showStandard =
    !needle || standardLabel.toLocaleLowerCase().includes(needle);
  const visiblePresets = presets.filter(
    (preset) =>
      !needle || preset.name.toLocaleLowerCase().includes(needle),
  );
  const nothingFound = !showStandard && visiblePresets.length === 0;
  const startEditing = (value) => {
    setListOpen(false);
    setEditing(value);
    onEditingChange?.(true);
  };
  const closeEditing = () => {
    setListOpen(false);
    setEditing(null);
    onEditingChange?.(false);
  };

  const dateText = (value) =>
    value
      ? new Date(value).toLocaleString(
          i18n.resolvedLanguage || i18n.language || undefined,
        )
      : "";

  if (editing) {
    const selectedPreset =
      editing.kind === "standard"
        ? standard ?? {
            systemPrompt: getDefaultSystemPrompt(userSettings),
            settings: getDefaultSettings(userSettings),
          }
        : presets.find((preset) => preset.id === editing.id);
    if (!selectedPreset) {
      return null;
    }
    return (
      <ChatSettingsSnapshotEditor
        key={editing.kind === "standard" ? "standard" : editing.id}
        preset={selectedPreset}
        isStandard={editing.kind === "standard"}
        modelsData={modelsData}
        onClose={closeEditing}
      />
    );
  }

  return (
    <section className="flex flex-col gap-4" data-guide="default-chat-settings">
      <div>
        <h3 className="text-sm font-medium text-base-content">
          {t("user_settings.chat_settings_presets.saved_title")}
        </h3>
        <p className="mt-1 text-xs text-base-content/70">
          {t("user_settings.chat_settings_presets.description")}
        </p>
      </div>
      <div
        onFocus={() => setListOpen(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setListOpen(false);
          }
        }}
      >
        <input
          type="search"
          className="input input-bordered input-sm w-full"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("user_settings.chat_settings_presets.search_placeholder")}
          aria-label={t("user_settings.chat_settings_presets.search_label")}
          aria-controls="saved-chat-settings-list"
        />

        {listOpen && nothingFound && (
          <p role="status" className="mt-2 text-xs text-base-content/60">
            {t("user_settings.chat_settings_presets.no_matches")}
          </p>
        )}
        {listOpen && (
        <ul
          id="saved-chat-settings-list"
          className="mt-2 flex max-h-64 flex-col gap-2 overflow-y-auto pr-1"
        >
        {showStandard && (
        <li className="rounded-box border border-base-300">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-2 p-3 text-left"
              onClick={() => startEditing({ kind: "standard" })}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">
                  {t("user_settings.chat_settings_presets.standard")}
                </span>
                <span className="block text-xs text-base-content/60">
                  {standard
                    ? t("user_settings.chat_settings_presets.saved_at", {
                        date: dateText(standard.updatedAt),
                      })
                    : t("user_settings.chat_settings_presets.standard_not_set")}
                </span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-base-content/50" aria-hidden="true" />
            </button>
          </div>
        </li>
        )}
        {visiblePresets.map((preset) => (
          <li key={preset.id} className="rounded-box border border-base-300">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-2 p-3 text-left"
                onClick={() => startEditing({ kind: "preset", id: preset.id })}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium truncate">
                    {preset.name}
                  </span>
                  <span className="block text-xs text-base-content/60">
                    {dateText(preset.updatedAt)}
                  </span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-base-content/50" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-square mr-2"
                onClick={() => dispatch(deleteChatSettingsPreset(preset.id))}
                title={t("user_settings.chat_settings_presets.delete_named", {
                  name: preset.name,
                })}
                aria-label={t("user_settings.chat_settings_presets.delete_named", {
                  name: preset.name,
                })}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
        </ul>
        )}
      </div>
    </section>
  );
}
