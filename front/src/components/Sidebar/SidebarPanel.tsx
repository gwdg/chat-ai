import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export default function SidebarPanel({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  /*
  Small Container for the Desktop Extended Sidebar
  */
  return (
    <nav
      aria-label={t("sidebar.navigation_label")}
      className={`brand-sidebar h-full bg-base-100
              rounded-xl shadow-md
              overflow-hidden`}
    >
      {children}
    </nav>
  );
}
