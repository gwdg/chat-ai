import type { ReactNode } from "react";

import CollapsibleFooter from "../Footer/CollapsibleFooter";
import AnnouncementBar from "../Header/AnnouncementBar";
import Header from "../Header/Header";
import SidebarWrapper from "../Sidebar/SidebarWrapper";
import TourManager from "../SettingsPanel/TourManager";
import { isFeatureEnabled } from "../../config/deployment";
import { usePanelLayout } from "../../hooks/usePanelLayout";
import { useRightPanelOpen } from "../../hooks/useRightPanelOpen";

type AppFrameProps = {
  localState: any;
  setLocalState: (state: any) => void;
  userData?: any;
  modelsData?: any;
  teamMembers?: any[];
  /** The central panel. */
  children: ReactNode;
  /**
   * The right side panel. In compact mode it replaces the central panel while
   * it is open instead of sitting beside it.
   */
  rightPanel?: ReactNode;
  /** Layers above the panel stack, e.g. the docked file preview. */
  overlay?: ReactNode;
};

/**
 * The shared page shell: top bar, left navigation, central content, right side
 * panel and the footer. Every page uses it so the three panels behave the same
 * way at every width.
 */
export default function AppFrame({
  localState,
  setLocalState,
  userData,
  modelsData,
  teamMembers = [],
  children,
  rightPanel = null,
  overlay = null,
}: AppFrameProps) {
  const { isCompact } = usePanelLayout();
  const rightPanelOpen = useRightPanelOpen();
  // A compact screen shows one panel at a time; the announced state of a panel
  // that is not mounted (e.g. while a file preview takes over) must not hide
  // the central content.
  const panelActive = Boolean(rightPanel) && rightPanelOpen;
  const showCenter = !(isCompact && panelActive);

  return (
    <div className="flex h-dvh min-h-0">
      <div className="grid min-h-0 min-w-0 flex-1 grid-rows-[auto_1fr]">
        <div className="min-w-0 overflow-x-clip">
          {isFeatureEnabled("tutorials") && <TourManager />}
          <AnnouncementBar />
          <Header
            localState={localState}
            setLocalState={setLocalState}
            modelsData={modelsData}
            userData={userData}
            teamMembers={teamMembers}
            showRightPanelToggle={Boolean(rightPanel)}
          />
        </div>

        <div
          className={`relative grid min-h-0 grid-cols-1 grid-rows-[1fr_auto] gap-y-1 overflow-hidden bg-base-200 ${
            isCompact
              ? ""
              : "md:grid-cols-[auto_1fr] md:grid-rows-[1fr_auto] md:gap-x-2 md:pt-1"
          }`}
        >
        <SidebarWrapper
          localState={localState}
          setLocalState={setLocalState}
          userData={userData}
          modelsData={modelsData}
        />

        <div className="flex min-h-0 min-w-0 flex-1 gap-2">
          {showCenter && (
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              {children}
            </div>
          )}
          {rightPanel}
        </div>

        <CollapsibleFooter className="row-start-3 col-span-full md:row-start-2 md:col-start-1 md:col-end-3" />
        </div>
      </div>

      {overlay}
    </div>
  );
}
