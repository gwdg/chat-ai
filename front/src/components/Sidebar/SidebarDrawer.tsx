import type { ReactNode } from "react";
import { useDispatch, useSelector } from "react-redux";
import { selectShowSidebar, toggleSidebar } from "../../Redux/reducers/interfaceSettingsSlice";

export default function SidebarDrawer({ children }: { children: ReactNode }) {
  const dispatch = useDispatch();
  const showSidebar = useSelector(selectShowSidebar);
  return (
    <>
      {/* Backdrop */}
      {showSidebar && (
        <div
          className="fixed inset-x-0 bottom-0 top-14 z-30 backdrop-blur-sm bg-black/5 dark:bg-gray/30 transition-opacity"
          onClick={() => dispatch(toggleSidebar())} // clicking backdrop closes drawer
        />
      )}

      {/* Drawer: the 56 px header row stays visible, so its hamburger keeps
          toggling the drawer and the rest of the bar remains usable. */}
      <div
        id="sidebardrawer"
        className={`brand-sidebar fixed left-0 top-14 z-40 h-[calc(100dvh-3.5rem)] pt-1 transition-transform duration-200
          ${showSidebar ? "translate-x-0" : "-translate-x-full"} 
 bg-base-100 shadow-lg`}
      >
        {children}
      </div>
    </>
  );
}
