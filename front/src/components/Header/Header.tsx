import { useEffect, useState } from "react";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import { useTranslation } from "react-i18next";

import HamburgerMenu from "./HamburgerMenu";
import BrandHeader from "./BrandHeader";
import LogoContainer from "./LogoContainer";
import ModelSelectorWrapper from "./ModelSelectorWrapper";
import WarningExternalModel from "./WarningExternalModel";
import { isFeatureEnabled } from "../../config/deployment";
import {
  RIGHT_PANEL_STATE_EVENT,
  toggleRightSidePanel,
} from "../../utils/rightSidePanel";

function Header({ className, localState, setLocalState, modelsData, userData }) {
  const { t } = useTranslation();
  const [rightPanelOpen, setRightPanelOpen] = useState(false);

  useEffect(() => {
    const onChange = (event) => setRightPanelOpen(Boolean(event.detail?.open));
    window.addEventListener(RIGHT_PANEL_STATE_EVENT, onChange);
    return () => window.removeEventListener(RIGHT_PANEL_STATE_EVENT, onChange);
  }, []);

  return (
    <>
      <BrandHeader />
      {/* Mobile/Tablet Header - Show below desktop breakpoint (1281px) */}
      <nav className={`${className} flex top-0 left-0 z-[995] w-full h-14 bg-base-100 border-b border-base-300`}>
        <div className="w-full pr-4 pl-2 flex items-center gap-3">
          {/* Left Section */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Hamburger Menu - Always show on mobile/tablet */}
            <HamburgerMenu />
            {/* Small Logo (Mobile) */}
            <LogoContainer isMobile={true} />
          </div>

          {/* Center Section - Model Selector*/}
          <div
            className="model-selector-header flex-grow min-w-0 relative w-full"
            style={{ maxWidth: "calc(100vw - 50px)" }}
            tabIndex={0}
          >
            <ModelSelectorWrapper
              localState={localState}
              setLocalState={setLocalState}
              modelsData={modelsData}
              inHeader={true}
            />
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-3">
            {/* External Model Warning */}
            <WarningExternalModel localState={localState} userData={userData} />
            {isFeatureEnabled("workspaces") && (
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
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/70 transition-colors hover:border-accent hover:text-accent"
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
      </nav>
    </>
  );
}

export default Header;
