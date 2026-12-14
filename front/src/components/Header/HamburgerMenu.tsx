import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { selectShowSettings, selectShowSidebar, toggleSettings, toggleSidebar } from "../../Redux/reducers/interfaceSettingsSlice";

export default function HamburgerMenu() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const showSettings = useSelector(selectShowSettings);
  const showSidebar = useSelector(selectShowSidebar);
  const label = t(showSidebar ? "sidebar.close_sidebar" : "sidebar.open_sidebar");

  return (
    <button
      onClick={() => {
          if (showSettings) dispatch(toggleSettings());
          dispatch(toggleSidebar());
      }}
      title={label}
      aria-label={label}
      className="hover:bg-base-200 rounded-lg transition-colors p-2 touch-manipulation cursor-pointer"
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      {showSidebar ? (
        <PanelLeftClose size={24} className="text-accent" />
      ) : (
        <PanelLeftOpen size={24} className="text-accent" />
      )}
    </button>
  );
}
