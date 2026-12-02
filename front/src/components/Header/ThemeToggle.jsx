import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import { toggleTheme } from "../../Redux/reducers/interfaceSettingsSlice";
import { Sun, Moon } from "@carbon/icons-react";

export default function ThemeToggle() {
  const dispatch = useDispatch();
  const { t } = useTranslation();

  // UI state management
  const isDarkMode = useSelector((state) => state.interface_settings.dark_mode);

  // Theme handling effect
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  // Theme toggle handler
  const toggleDarkMode = () => {
    dispatch(toggleTheme());
  };

  return (
    <button
      className="btn btn-ghost btn-sm btn-square touch-manipulation px-6"
      data-guide="theme-toggle"
      aria-label={t("feature_guide.dark_mode.title")}
      onClick={toggleDarkMode}
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      {isDarkMode ? (
        <Sun size={20} className="flex-shrink-0 text-accent" />
      ) : (
        <Moon size={20} className="flex-shrink-0 text-accent" />
      )}
    </button>
  );
}
