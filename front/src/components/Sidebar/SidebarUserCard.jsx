import { useTranslation } from "react-i18next";
import { useModal } from "../../modals/ModalContext";
import UserContainer from "../Header/UserContainer";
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

  return (
    <div
      className="flex items-center gap-2 rounded-2xl px-3 py-3 transition-colors hover:bg-base-200"
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <button
        type="button"
        onClick={openUserSettings}
        aria-label={t("user_settings.title")}
        data-guide="user-settings"
        className="user-profile-block flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
      >
        <UserContainer
          localState={localState}
          userData={userData}
          modelsData={modelsData}
          interactive={false}
        />
        <div className="min-w-0 flex-1">
          {name && (
            <p className="truncate text-sm font-medium text-base-content">
              {name}
            </p>
          )}
          {org && (
            <p className="truncate text-xs text-base-content/70">{org}</p>
          )}
        </div>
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
