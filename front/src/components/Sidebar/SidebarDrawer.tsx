import type { ReactNode } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectShowSidebar, toggleSidebar } from "../../Redux/reducers/interfaceSettingsSlice";
import { usePanelLayout } from "../../hooks/usePanelLayout";
import { useTranslation } from "react-i18next";

export default function SidebarDrawer({ children }: { children: ReactNode }) {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const showSidebar = useSelector(selectShowSidebar);
  const { sheetFullWidth } = usePanelLayout();
  return (
    <>
      {/* Backdrop: covers the content area below the top bar, not the bar
          itself, so the hamburger keeps toggling the drawer. */}
      {showSidebar && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-30 backdrop-blur-sm bg-black/5 dark:bg-gray/30 transition-opacity"
          onClick={() => dispatch(toggleSidebar())} // clicking backdrop closes drawer
        />
      )}

      {/* Drawer: the whole content area on a phone, a capped sheet beside the
          rail on a tablet or small laptop. It is positioned inside the page's
          content grid, so it fits below the header and announcement whatever
          their height is. */}
      <nav
        id="sidebardrawer"
        aria-label={t("sidebar.navigation_label")}
        aria-hidden={!showSidebar ? true : undefined}
        inert={!showSidebar}
        className={`brand-sidebar absolute inset-y-0 left-0 z-40 flex flex-col overflow-hidden
          bg-base-100 shadow-lg transition-transform duration-200
          ${sheetFullWidth ? "w-full" : "w-[22rem] max-w-[85vw]"}
          ${showSidebar ? "translate-x-0" : "-translate-x-full"}`}
      >
        {children}
      </nav>
    </>
  );
}
