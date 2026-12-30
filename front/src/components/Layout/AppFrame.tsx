import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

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
  /** Hide the chat model selector in the compact top bar (e.g. agent pages). */
  showModelSelector?: boolean;
  /** Title shown in the compact top bar when the model selector is hidden. */
  headerTitle?: string;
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
  showModelSelector = true,
  headerTitle = "",
  children,
  rightPanel = null,
  overlay = null,
}: AppFrameProps) {
  const { t } = useTranslation();
  const { isCompact } = usePanelLayout();
  const rightPanelOpen = useRightPanelOpen();
  // A compact screen shows one panel at a time; the announced state of a panel
  // that is not mounted (e.g. while a file preview takes over) must not hide
  // the central content.
  const panelActive = Boolean(rightPanel) && rightPanelOpen;
  const showCenter = !(isCompact && panelActive);

  return (
    <div className="flex h-dvh min-h-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[2000] focus:rounded-xl focus:bg-base-100 focus:px-3 focus:py-2 focus:text-sm focus:text-base-content focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-accent/50"
      >
        {t("common.skip_to_main")}
      </a>
      <div className="grid min-h-0 min-w-0 flex-1 grid-rows-[auto_1fr]">
        <header className="min-w-0 overflow-x-clip">
          {isFeatureEnabled("tutorials") && <TourManager />}
          <AnnouncementBar />
          <Header
            localState={localState}
            setLocalState={setLocalState}
            modelsData={modelsData}
            userData={userData}
            showModelSelector={showModelSelector}
            headerTitle={headerTitle}
            showRightPanelToggle={Boolean(rightPanel)}
          />
        </header>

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
            <main
              id="main-content"
              tabIndex={-1}
              className="flex min-h-0 min-w-0 flex-1 flex-col focus:outline-none"
            >
              {children}
            </main>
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
