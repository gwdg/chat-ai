import { useTranslation } from "react-i18next";
import { useModal } from "../../modals/ModalContext";
import UserContainer, { getUserInitials } from "../Header/UserContainer";
import SyncStatusButton from "./SyncStatusButton";
import { useExperience } from "../../hooks/useExperience";
import { experienceLevelIcon } from "./experienceLevelIcon";

export default function SidebarUserCard({ localState, userData, modelsData }) {
  const { openModal } = useModal();
  const { t } = useTranslation();
  const experience = useExperience(userData);
  const LevelIcon = experienceLevelIcon(experience.level);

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
    <div
      className="user-profile-block flex items-center gap-2 rounded-2xl px-3 py-3 transition-colors hover:bg-base-200"
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <button
        type="button"
        onClick={openUserSettings}
        aria-label={profileLabel}
        data-guide="user-settings"
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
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
      <button
        type="button"
        data-guide="experience-level-button"
        onClick={() =>
          openModal("userSettings", {
            localState,
            userData,
            modelsData,
            initialTab: "advanced",
          })
        }
        aria-label={t("user_settings.experience.open_settings")}
        title={t("user_settings.experience.open_settings")}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-base-content/55 transition hover:bg-base-200 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
      >
        <LevelIcon size={16} aria-hidden="true" />
      </button>
      {experience.level !== "beginner" && (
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
      )}
    </div>
  );
}
