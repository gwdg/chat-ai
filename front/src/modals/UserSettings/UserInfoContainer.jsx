import { Building2, LogOut, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";

import { clearBrandOverride, clearBrandResolved } from "../../config/brandIds";

export default function UserInfoContainer({ userData }) {
  const { t } = useTranslation();
  const firstName = userData?.firstname ?? "";
  const lastName = userData?.lastname ?? "";
  const fullName = `${firstName} ${lastName}`.trim();
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

  const handleLogout = () => {
    // Neither the `?brand=` testing override nor the resolved-brand cache may
    // follow another user into this browser.
    clearBrandOverride();
    clearBrandResolved();
    window.location.href =
      "https://keycloak.sso.gwdg.de/auth/realms/academiccloud/protocol/openid-connect/logout";
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-sm font-semibold text-accent">
              {initials || "?"}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-base-content">
                {fullName || t("common.loading")}
              </h3>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-base-content/70">
                <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {userData?.organization ?? t("common.loading")}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn btn-sm"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {t("user_settings.logout")}
          </button>
        </div>

        <dl className="grid gap-3 border-t border-base-300 pt-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-base-content/70">
              {t("user_settings.account.username")}
            </dt>
            <dd
              className="mt-1 truncate text-sm text-base-content"
              title={userData?.username}
            >
              {userData?.username ?? t("common.loading")}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-base-content/70">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {t("user_settings.account.email")}
            </dt>
            <dd
              className="mt-1 truncate text-sm text-base-content"
              title={userData?.email}
            >
              {userData?.email ?? t("common.loading")}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
