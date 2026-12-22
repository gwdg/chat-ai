 
//Libraries
import { useEffect, useRef, useState } from "react";
import { Trans } from "react-i18next";
import { useSelector } from "react-redux";

//Components

import AudioSettingsContainer from "./AudioSettingsContainer";
import ShareSettingsButton from "./ShareSettingsButton";
import SystemPromptContainer from "./SystemPromptContainer";
import ChatSettingsPresetControls from "./ChatSettingsPresetControls";
import TemperatureSlider from "./TemperatureSlider";
import TopPSlider from "./TopPSlider";
import MemoryModeContainer from "./MemoryModeContainer";

//Redux
import { selectUserSettings } from "../../Redux/reducers/userSettingsReducer";

// Hooks
import { useToast } from "../../hooks/useToast";
import {DataSafetyText} from "../Header/WarningExternalModel";

import { useConversationList } from "../../db";
import { getDefaultSettings } from "../../utils/conversationUtils";
import ReasoningEffortContainer from "./ReasoningEffortContainer";
import { getSpeechModule } from "../../utils/speechAudio";
import { isFeatureEnabled } from "../../config/deployment";
import { useExperience } from "../../hooks/useExperience";
import { experienceDefaults } from "../../config/experience";
import { useModal } from "../../modals/ModalContext";
import { useTranslation } from "react-i18next";
import {
  unloadAllLoadedSkills,
  unloadLoadedSkill,
} from "../../utils/skills";
import { BookOpen, ChevronDown, LibraryBig, Trash2 } from "lucide-react";

const sleep = (delay) => new Promise((resolve) => setTimeout(resolve, delay));
const SPEECH_MODULE_ENABLED = Boolean(getSpeechModule());

const SettingsPanel = ({ localState, setLocalState, userData, modelsData, workspaceId = null }) => {
  const conversations = useConversationList();
  const { openModal } = useModal();
  const { t } = useTranslation();
  const [showLoadedSkills, setShowLoadedSkills] = useState(false);

  //Hooks
  const userSettings = useSelector(selectUserSettings);
  const experience = useExperience(userData);
  // Sampling controls are an Advanced setting; the presets use the defaults.
  const showSampling = experienceDefaults(experience.level).samplingControls;
  const settings = localState.settings;
  const tools = settings?.tools || {};
  const { notifySuccess, notifyError } = useToast();

  //Local useStates
  const [isOpen, setIsOpen] = useState(false);
  const [direction, setDirection] = useState("down");

  // Reset settings to default values
  const resetDefault = () => {
    const defaultSettings = getDefaultSettings(userSettings);

    // Update system prompt in conversation history
    let updatedMessages = localState.messages.map((item) => {
      if (item.role === "system") {
        return {
          ...item,
          content: [
            {
              type: "text",
              text:
                defaultSettings?.system_prompt || "You are a helpful assistant",
            },
          ],
        };
      } else {
        return item;
      }
    });

    // Reset temperature, top_p, and system prompt to defaults
    setLocalState((prev) => ({
      ...prev,
      messages: updatedMessages,
      settings: {
        ...prev.settings,
        ...defaultSettings,
      },
    }));
  };

  const dropdownRef = useRef(null);
  // Calculate dropdown direction based on available space
  useEffect(() => {
    if (dropdownRef.current) {
      // Get dropdown position relative to viewport
      const rect = dropdownRef.current.getBoundingClientRect();
      // Calculate available space above and below
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      // Set direction based on which has more space
      setDirection(spaceBelow > spaceAbove ? "down" : "up");
    }
  }, [isOpen]); // Only recalculate when dropdown opens/closes

  return (
    <>
      <div className="flex relative w-full h-full flex-col items-center text-accent min-w-0 min-h-0 max-h-full" data-guide="conversation-settings-panel">
        {/* Settings Panel */}
        <div className="flex flex-col gap-3 p-3 lg:p-4 h-full w-full min-h-0 overflow-y-auto">

          {/* Save/load standard chat settings */}
          <ChatSettingsPresetControls
            localState={localState}
            setLocalState={setLocalState}
          />
          {/* Warning for external models */}
          <DataSafetyText localState={localState} userData={userData} />
          {SPEECH_MODULE_ENABLED && (
            <AudioSettingsContainer
              localState={localState}
              setLocalState={setLocalState}
            />
          )}
          {isFeatureEnabled("memories") && (
            <MemoryModeContainer
              localState={localState}
              setLocalState={setLocalState}
            />
          )}
          {/* temperature Slider */}
          {showSampling && (
            <TemperatureSlider
              localState={localState}
              setLocalState={setLocalState}
            />
          )}
          {/* top_p Slider */}
          {showSampling && (
            <TopPSlider
              localState={localState}
              setLocalState={setLocalState}
            />
          )}
          {/* Reasoning effort container */}
          <ReasoningEffortContainer 
            localState={localState}
            setLocalState={setLocalState}
          />
          {isFeatureEnabled("skills") && (
          <div className="flex flex-col items-end gap-2">
            <p className="self-start text-sm font-medium">{t("skills.button")}</p>
            <div className="flex flex-wrap items-center justify-end gap-2">
              {(localState?.settings?.loaded_skills ?? []).length > 0 && (
                <button
                  type="button"
                  data-guide="loaded-skills-toggle"
                  aria-expanded={showLoadedSkills}
                  onClick={() => setShowLoadedSkills((open) => !open)}
                  className="btn btn-outline btn-sm gap-2"
                >
                  <BookOpen size={15} aria-hidden="true" />
                  {t("skills.loaded_label")} ({localState.settings.loaded_skills.length})
                  <ChevronDown
                    size={14}
                    aria-hidden="true"
                    className={showLoadedSkills ? "rotate-180 transition-transform" : "transition-transform"}
                  />
                </button>
              )}
              <button
                type="button"
                data-guide="import-skills"
                className="btn btn-accent btn-sm gap-2 w-fit"
                onClick={() =>
                  openModal("importSkills", {
                    conversationId: localState?.id,
                    workspaceId,
                  })
                }
              >
                <LibraryBig size={15} aria-hidden="true" />
                {t("skills.import_button")}
              </button>
            </div>
            {showLoadedSkills &&
              (localState?.settings?.loaded_skills ?? []).length > 0 && (
                <div
                  className="w-full rounded-box border border-base-300 p-2"
                  data-guide="loaded-skills-list"
                >
                  <div className="mb-1 flex justify-end">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs gap-1 text-error"
                      onClick={() =>
                        setLocalState((previous) => ({
                          ...previous,
                          settings: unloadAllLoadedSkills(previous.settings),
                          flush: true,
                        }))
                      }
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      {t("skills.unload_all")}
                    </button>
                  </div>
                  <div className="flex flex-col gap-1">
                    {localState.settings.loaded_skills.map((skill) => (
                      <div
                        key={skill.id}
                        className="flex items-center gap-2 rounded px-1 py-0.5 hover:bg-base-200"
                      >
                        <span
                          className="min-w-0 flex-1 truncate text-xs font-medium"
                          title={skill.description}
                        >
                          {skill.name}
                        </span>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs btn-square text-error"
                          aria-label={t("skills.unload_named", { name: skill.name })}
                          title={t("skills.unload_named", { name: skill.name })}
                          onClick={() =>
                            setLocalState((previous) => ({
                              ...previous,
                              settings: unloadLoadedSkill(previous.settings, skill.id),
                              flush: true,
                            }))
                          }
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </div>
          )}
          {/* System Prompt */}
          <SystemPromptContainer
            localState={localState}
            setLocalState={setLocalState}
          />
          <div className="flex flex-wrap md:justify-end gap-2 md:gap-4 items-center w-full">
            {/* Share Settings Button */}
            <ShareSettingsButton
              localState={localState}
            />
            {/* Reset Default Button */}
            <button
              className="btn md:w-fit select-none"
              type="reset"
              onClick={resetDefault}
            >
              <div className="hidden desktop:block text-sm">
                <Trans i18nKey="settings.reset_default" />
              </div>
              <div className="block desktop:hidden text-sm">
                <Trans i18nKey="settings.default" />
              </div>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default SettingsPanel;
