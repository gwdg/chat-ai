import { useEffect, useState } from "react";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { useTranslation } from "react-i18next";

import HamburgerMenu from "./HamburgerMenu";
import BrandHeader from "./BrandHeader";
import ModelSelectorWrapper from "./ModelSelectorWrapper";
import WarningExternalModel from "./WarningExternalModel";
import { isFeatureEnabled } from "../../config/deployment";
import { usePanelLayout } from "../../hooks/usePanelLayout";
import { useExperience } from "../../hooks/useExperience";
import { useModal } from "../../modals/ModalContext";
import { experienceLevelIcon } from "../Sidebar/experienceLevelIcon";
import {
  RIGHT_PANEL_STATE_EVENT,
  toggleRightSidePanel,
} from "../../utils/rightSidePanel";

function Header({
  className = "",
  localState,
  setLocalState,
  modelsData,
  userData,
  showModelSelector = true,
  headerTitle = "",
  // A page without a right side panel must not offer a dead toggle.
  showRightPanelToggle = true,
}) {
  const { t } = useTranslation();
  const { isCompact } = usePanelLayout();
  const { openModal } = useModal();
  const experience = useExperience(userData);
  const LevelIcon = experienceLevelIcon(experience.level);
  const canChooseModel = experience.ui.model_selector;
  const modelName =
    localState?.settings?.model?.name || localState?.settings?.model?.id || "";
  const [rightPanelOpen, setRightPanelOpen] = useState(false);

  useEffect(() => {
    const onChange = (event) => setRightPanelOpen(Boolean(event.detail?.open));
    window.addEventListener(RIGHT_PANEL_STATE_EVENT, onChange);
    return () => window.removeEventListener(RIGHT_PANEL_STATE_EVENT, onChange);
  }, []);

  return (
    <>
      <BrandHeader />
      {/* Compact top bar: below 768 px and on a short (landscape) viewport.
          The brand mark lives in the left sheet, so the bar stays for navigation. */}
      {isCompact && (
        <div className={`${className} flex top-0 left-0 z-[995] w-full h-14 bg-base-100 border-b border-base-300`}>
        <div className="w-full pr-4 pl-2 flex items-center gap-3">
          {/* Left Section */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <HamburgerMenu />
          </div>

          {/* Center Section - Model Selector*/}
          <div
            className="model-selector-header flex-grow min-w-0 relative w-full"
            style={{ maxWidth: "calc(100vw - 50px)" }}
            tabIndex={showModelSelector ? 0 : undefined}
          >
            {!showModelSelector ? (
              <span
                className="block truncate text-sm font-semibold text-base-content"
                title={headerTitle}
              >
                {headerTitle}
              </span>
            ) : canChooseModel ? (
              <ModelSelectorWrapper
                localState={localState}
                setLocalState={setLocalState}
                modelsData={modelsData}
                inHeader={true}
              />
            ) : (
              <span
                className="block truncate text-xs font-medium text-base-content/70"
                title={t("user_settings.experience.model_locked")}
              >
                {modelName}
              </span>
            )}
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              data-guide="experience-level-button"
              onClick={() =>
                openModal("userSettings", {
                  localState,
                  userData,
                  modelsData,
                  initialTab: "advanced",
                })
              }
              aria-label={t("user_settings.experience.open_settings")}
              title={t("user_settings.experience.open_settings")}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-base-content/60 transition-colors hover:bg-base-200 hover:text-accent"
            >
              <LevelIcon size={16} aria-hidden="true" />
            </button>
            {/* External Model Warning */}
            <WarningExternalModel localState={localState} userData={userData} />
            {showRightPanelToggle && isFeatureEnabled("workspaces") && (
              <button
                type="button"
                onClick={toggleRightSidePanel}
                title={t(
                  rightPanelOpen
                    ? "meta_chat.collapse_changes"
                    : "meta_chat.open_right_panel",
                )}
                aria-label={t(
                  rightPanelOpen
                    ? "meta_chat.collapse_changes"
                    : "meta_chat.open_right_panel",
                )}
                data-guide="open-right-side-panel"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-base-100 text-base-content/70 transition-colors hover:bg-base-200 hover:text-accent"
              >
                {rightPanelOpen ? (
                  <PanelRightOpen size={20} />
                ) : (
                  <PanelRightClose size={20} />
                )}
              </button>
            )}
          </div>
        </div>
        </div>
      )}
    </>
  );
}

export default Header;
