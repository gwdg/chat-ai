import { Download } from "@carbon/icons-react";
import { useTranslation } from "react-i18next";

import useInstallPrompt from "../../hooks/useInstallPrompt";
import { usePanelLayout } from "../../hooks/usePanelLayout";

/**
 * Footer button that offers the browser's install dialog. It renders nothing
 * unless the browser reported the app as installable (`beforeinstallprompt`),
 * so a user who already installed it, or a browser without the API, never sees
 * a dead control.
 */
export default function InstallAppButton() {
  const { t } = useTranslation();
  const { isCompact } = usePanelLayout();
  const { canInstall, promptInstall } = useInstallPrompt();

  if (!canInstall) return null;

  return (
    <button
      type="button"
      className={`btn btn-ghost btn-square touch-manipulation ${isCompact ? "btn-xs" : "btn-sm"}`}
      data-guide="pwa-install"
      title={t("pwa.install")}
      aria-label={t("pwa.install")}
      onClick={() => {
        void promptInstall();
      }}
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <Download
        className={`flex-shrink-0 text-accent ${isCompact ? "h-4 w-4" : "h-5 w-5"}`}
      />
    </button>
  );
}
