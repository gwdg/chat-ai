import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, Save } from "lucide-react";
import ModelSelectorWrapper from "../../components/Header/ModelSelectorWrapper";
import SystemPromptContainer from "../../components/SettingsPanel/SystemPromptContainer";
import TemperatureSlider from "../../components/SettingsPanel/TemperatureSlider";
import TopPSlider from "../../components/SettingsPanel/TopPSlider";
import ReasoningEffortContainer from "../../components/SettingsPanel/ReasoningEffortContainer";
import MemoryModeContainer from "../../components/SettingsPanel/MemoryModeContainer";
import AudioSettingsContainer from "../../components/SettingsPanel/AudioSettingsContainer";
import ToolsContainer from "../../components/SettingsPanel/ToolsContainer";
import ChatWorkspaceSubsettings from "../../components/SettingsPanel/ChatWorkspaceSubsettings";
import { getSpeechModule } from "../../utils/speechAudio";
import { isFeatureEnabled } from "../../config/deployment";
import { isToolsEnabled } from "../../utils/modules";
import { useModal } from "../ModalContext";
import { useToast } from "../../hooks/useToast";
import {
  localStateFromChatSettingsSnapshot,
  resolveChatSettingsSaveTarget,
  snapshotChatSettings,
  validateChatSettingsSnapshot,
} from "../../utils/chatSettingsPresets";
import {
  saveChatSettingsPreset,
  selectUserSettings,
  setDefaultChatSettings,
} from "../../Redux/reducers/userSettingsReducer";

const SPEECH_MODULE_ENABLED = Boolean(getSpeechModule());

export default function ChatSettingsSnapshotEditor({
  preset,
  isStandard,
  modelsData,
  onClose,
}) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { openModal } = useModal();
  const { notifySuccess } = useToast();
  const userSettings = useSelector(selectUserSettings);
  const presets = userSettings?.chat_settings_presets ?? [];
  const [draft, setDraft] = useState(() =>
    localStateFromChatSettingsSnapshot(preset),
  );
  const standardLabel = t("user_settings.chat_settings_presets.standard");
  const [name, setName] = useState(
    isStandard ? standardLabel : preset?.name ?? "",
  );

  const selectedModel =
    modelsData?.find(
      (model) => model.id === draft.settings?.model?.id,
    ) ?? draft.settings?.model ?? null;

  const setModel = (model) => {
    setDraft((previous) => ({
      ...previous,
      settings: {
        ...previous.settings,
        model: {
          id: model.id,
          name: model.name,
          external: model.external,
        },
      },
    }));
  };

  const saveChanges = () => {
    const snapshot = validateChatSettingsSnapshot(
      snapshotChatSettings(draft),
      draft.settings,
    );
    const target = resolveChatSettingsSaveTarget({
      name,
      standardLabel,
      currentId: isStandard ? null : preset?.id,
      currentName: isStandard ? standardLabel : preset?.name,
      presets,
    });
    if (!target) return;
    const savesStandard = target.kind === "standard";
    const targetId =
      target.id ||
      (typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `preset-${Date.now()}`);
    const save = () => {
      if (savesStandard) {
        dispatch(setDefaultChatSettings(snapshot));
      } else {
        dispatch(
          saveChatSettingsPreset({
            id: targetId,
            name: target.name,
            ...snapshot,
          }),
        );
      }
      notifySuccess(t("user_settings.chat_settings_presets.saved"));
      onClose();
    };
    const needsConfirm =
      target.overwrite ||
      (savesStandard && !isStandard && Boolean(userSettings?.default_chat_settings));
    if (!needsConfirm) {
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
    <div className="flex flex-col gap-4" data-guide="saved-chat-settings-editor">
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn btn-ghost btn-sm btn-square"
          onClick={onClose}
          title={t("common.back")}
          aria-label={t("common.back")}
        >
          <ArrowLeft size={16} aria-hidden="true" />
        </button>
        <h4 className="text-sm font-medium">
          {isStandard
            ? t("user_settings.chat_settings_presets.standard")
            : t("user_settings.chat_settings_presets.edit_named")}
        </h4>
      </div>

      <input
        className="input input-bordered input-sm"
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-label={t("user_settings.chat_settings_presets.name_label")}
      />

      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">
          {t("user_settings.chat_settings_presets.model_label")}
        </h3>
        {modelsData ? (
          <div className="max-h-52 overflow-y-auto rounded-lg border border-base-300">
            <ModelSelectorWrapper
              modelsData={modelsData}
              localState={draft}
              setLocalState={setDraft}
              selectedModel={selectedModel}
              onChange={setModel}
              inHeader={false}
              listOnly
            />
          </div>
        ) : (
          <p className="text-sm text-base-content/70">{t("common.loading")}</p>
        )}
      </div>

      {SPEECH_MODULE_ENABLED && (
        <AudioSettingsContainer localState={draft} setLocalState={setDraft} />
      )}
      {isFeatureEnabled("memories") && (
        <MemoryModeContainer localState={draft} setLocalState={setDraft} />
      )}
      <TemperatureSlider localState={draft} setLocalState={setDraft} />
      <TopPSlider localState={draft} setLocalState={setDraft} />
      <ReasoningEffortContainer localState={draft} setLocalState={setDraft} />
      <SystemPromptContainer localState={draft} setLocalState={setDraft} />
      {isToolsEnabled() && (
        <ToolsContainer localState={draft} setLocalState={setDraft} />
      )}
      <ChatWorkspaceSubsettings localState={draft} setLocalState={setDraft} />

      <div className="flex justify-end gap-2 border-t border-base-300 pt-3">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          {t("common.cancel")}
        </button>
        <button type="button" className="btn btn-accent btn-sm gap-1" onClick={saveChanges}>
          <Save size={15} aria-hidden="true" />
          {t("common.save")}
        </button>
      </div>
    </div>
  );
}
