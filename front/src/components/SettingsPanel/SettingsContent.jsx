 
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

const sleep = (delay) => new Promise((resolve) => setTimeout(resolve, delay));
const SPEECH_MODULE_ENABLED = Boolean(getSpeechModule());

const SettingsPanel = ({ localState, setLocalState, userData, modelsData }) => {
  const conversations = useConversationList();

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
