import { useMemo, useState } from "react";
import { ArrowDownToLine, Check, Save, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { useModal } from "../../modals/ModalContext";
import { useToast } from "../../hooks/useToast";
import {
  saveChatSettingsPreset,
  selectUserSettings,
  setDefaultChatSettings,
} from "../../Redux/reducers/userSettingsReducer";
import {
  applyChatSettingsSnapshot,
  resolveChatSettingsSaveTarget,
  snapshotChatSettings,
  validateChatSettingsSnapshot,
} from "../../utils/chatSettingsPresets";

const STANDARD_ID = "__standard__";
const EMPTY_PRESETS = [];

export default function ChatSettingsPresetControls({ localState, setLocalState }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { openModal } = useModal();
  const { notifySuccess } = useToast();
  const userSettings = useSelector(selectUserSettings);
  const standard = userSettings?.default_chat_settings;
  const presets = userSettings?.chat_settings_presets ?? EMPTY_PRESETS;
  const [selectedId, setSelectedId] = useState(
    standard ? STANDARD_ID : presets[0]?.id ?? "",
  );
  const standardLabel = t("user_settings.chat_settings_presets.standard");
  const [saveName, setSaveName] = useState(
    standard ? standardLabel : presets[0]?.name ?? standardLabel,
  );
  const [askingName, setAskingName] = useState(false);
  const [search, setSearch] = useState("");
  const [listOpen, setListOpen] = useState(false);

  const options = useMemo(
    () => [
      { id: STANDARD_ID, name: standardLabel },
      ...presets.map((preset) => ({ id: preset.id, name: preset.name })),
    ],
    [presets, standardLabel],
  );

  const needle = search.trim().toLocaleLowerCase();
  const visibleOptions = useMemo(
    () =>
      needle
        ? options.filter((option) =>
            option.name.toLocaleLowerCase().includes(needle),
          )
        : options,
    [options, needle],
  );

  const selectedOption = options.find((option) => option.id === selectedId);

  const selectOption = (option) => {
    setSelectedId(option.id);
    setSaveName(option.name);
    setSearch("");
    setListOpen(false);
    applyPreset(option.id);
  };

  const applyPreset = (id) => {
    const snapshot =
      id === STANDARD_ID
        ? standard
        : presets.find((preset) => preset.id === id);
    if (!snapshot) return;
    setLocalState((previous) =>
      applyChatSettingsSnapshot(previous, snapshot),
    );
    notifySuccess(t("user_settings.chat_settings_presets.loaded"));
  };

  const loadSelected = () => applyPreset(selectedId);

  const saveCurrent = () => {
    const snapshot = validateChatSettingsSnapshot(
      snapshotChatSettings(localState),
      localState?.settings,
    );
    const current = presets.find((preset) => preset.id === selectedId);
    const target = resolveChatSettingsSaveTarget({
      name: saveName,
      standardLabel,
      currentId: selectedId === STANDARD_ID ? null : selectedId,
      currentName: selectedId === STANDARD_ID ? standardLabel : current?.name,
      presets,
    });
    if (!target) return;
    const savesStandard = target.kind === "standard";
    const presetId =
      target.id ||
      (typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `preset-${Date.now()}`);
    const save = () => {
      if (savesStandard) {
        dispatch(setDefaultChatSettings(snapshot));
        setSelectedId(STANDARD_ID);
      } else {
        dispatch(
          saveChatSettingsPreset({
            id: presetId,
            name: target.name,
            ...snapshot,
          }),
        );
        setSelectedId(presetId);
      }
      setAskingName(false);
      notifySuccess(t("user_settings.chat_settings_presets.saved"));
    };

    const overwrite = savesStandard ? Boolean(standard) : target.overwrite;
    if (!overwrite) {
      save();
      return;
    }
    openModal("confirmAction", {
      messageKey: "user_settings.chat_settings_presets.overwrite_confirm",
      messageValues: { name: target.name },
      confirmKey: "user_settings.chat_settings_presets.overwrite",
      showDontShowAgain: false,
      danger: true,
      onConfirm: save,
    });
  };

  return (
    <section
      className="flex flex-col gap-1"
      data-guide="chat-settings-presets"
    >
      <label
        htmlFor="chat-settings-preset-search"
        className="text-sm font-medium"
      >
        {t("user_settings.chat_settings_presets.field_label")}
      </label>
      <div
        onFocus={() => setListOpen(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setListOpen(false);
            setSearch("");
          }
        }}
      >
        <div className="flex flex-wrap gap-2 items-center">
          <input
            id="chat-settings-preset-search"
            type="search"
            className="input input-bordered input-sm min-w-0 flex-1"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onFocus={() => setListOpen(true)}
            placeholder={
              listOpen
                ? t("user_settings.chat_settings_presets.search_placeholder")
                : selectedOption?.name ??
                  t("user_settings.chat_settings_presets.search_placeholder")
            }
            aria-label={t("user_settings.chat_settings_presets.search_label")}
            aria-controls="chat-settings-preset-list"
          />
          <button
            type="button"
            className="btn btn-outline btn-sm btn-square"
            onClick={loadSelected}
            disabled={
              selectedId === STANDARD_ID ? !standard : !selectedId
            }
            title={t("user_settings.chat_settings_presets.load")}
            aria-label={t("user_settings.chat_settings_presets.load")}
          >
            <ArrowDownToLine size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn-accent btn-sm btn-square"
            onClick={() => setAskingName(true)}
            title={t("user_settings.chat_settings_presets.save")}
            aria-label={t("user_settings.chat_settings_presets.save")}
          >
            <Save size={16} aria-hidden="true" />
          </button>
        </div>
        {listOpen && (
          <div
            id="chat-settings-preset-list"
            role="group"
            aria-label={t("user_settings.chat_settings_presets.load_label")}
            className="mt-1 max-h-32 overflow-y-auto rounded-box border border-base-300"
          >
            {visibleOptions.length === 0 ? (
              <p role="status" className="px-2 py-1.5 text-xs text-base-content/60">
                {t("user_settings.chat_settings_presets.no_matches")}
              </p>
            ) : (
              visibleOptions.map((option) => {
                const selected = option.id === selectedId;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    className={`flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs ${
                      selected ? "bg-base-200 font-medium" : "hover:bg-base-200"
                    }`}
                    onClick={() => selectOption(option)}
                  >
                    <span className="truncate">{option.name}</span>
                    {selected && <Check size={12} aria-hidden="true" />}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
      {askingName && (
        <div className="flex flex-wrap gap-2 items-center">
          <input
            autoFocus
            className="input input-bordered input-sm min-w-0 flex-1"
            value={saveName}
            onChange={(event) => setSaveName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") saveCurrent();
              if (event.key === "Escape") setAskingName(false);
            }}
            placeholder={t("user_settings.chat_settings_presets.name_placeholder")}
            aria-label={t("user_settings.chat_settings_presets.name_label")}
          />
          <button
            type="button"
            className="btn btn-accent btn-sm btn-square"
            onClick={saveCurrent}
            title={t("user_settings.chat_settings_presets.save")}
            aria-label={t("user_settings.chat_settings_presets.save")}
          >
            <Check size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-square"
            onClick={() => setAskingName(false)}
            title={t("common.cancel")}
            aria-label={t("common.cancel")}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
