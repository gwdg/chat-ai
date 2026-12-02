import { Menu } from "@carbon/icons-react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { selectShowSettings, selectShowSidebar, toggleSettings, toggleSidebar } from "../../Redux/reducers/interfaceSettingsSlice";

export default function HamburgerMenu() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const showSettings = useSelector(selectShowSettings);
  const showSidebar = useSelector(selectShowSidebar);

  return (
    <button
      onClick={() => {
          if (showSettings) dispatch(toggleSettings());
          dispatch(toggleSidebar());
      }}
      aria-label={showSidebar ? t("sidebar.close_sidebar") : t("sidebar.open_sidebar")}
      className="hover:bg-base-200 rounded-lg transition-colors p-2 touch-manipulation cursor-pointer focus-visible:ring-2 focus-visible:ring-accent/50"
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <Menu size={24} className="text-accent" />
    </button>
  );
}
