import { useTranslation } from "react-i18next";
import { useModal } from "../../modals/ModalContext";
import UserContainer, { getUserInitials } from "../Header/UserContainer";
import SyncStatusButton from "./SyncStatusButton";

export default function SidebarUserCard({ localState, userData, modelsData }) {
  const { openModal } = useModal();
  const { t } = useTranslation();

  const name = [userData?.firstname, userData?.lastname]
    .filter(Boolean)
    .join(" ");
  const org = userData?.organization || userData?.org;

  const openUserSettings = () =>
    openModal("userSettings", { localState, userData, modelsData });

  const initials = getUserInitials(userData?.username);
  const profileLabel = [
    t("user_settings.title"),
    [initials, name, org].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(": ");

  return (
    <div className="user-profile-block flex items-center gap-2 px-3 py-3 rounded-2xl transition-colors hover:bg-base-200">
      <button
        type="button"
        onClick={openUserSettings}
        aria-label={profileLabel}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        data-guide="user-settings"
        style={{ WebkitTapHighlightColor: "transparent" }}
      >
        {/* Presentation only — the button is the click target. */}
        <UserContainer
          localState={localState}
          userData={userData}
          modelsData={modelsData}
          interactive={false}
        />
        {(name || org) && (
          <>
            {" "}
            <span className="min-w-0 flex-1">
              {name && (
                <span className="block truncate text-sm font-medium text-base-content">
                  {name}
                  {org ? " " : ""}
                </span>
              )}
              {org && (
                <span className="block truncate text-xs text-base-content/70">
                  {org}
                </span>
              )}
            </span>
          </>
        )}
      </button>
      <SyncStatusButton
        onOpenSettings={() =>
          openModal("userSettings", {
            localState,
            userData,
            modelsData,
            initialTab: "data/sync",
          })
        }
      />
    </div>
  );
}
