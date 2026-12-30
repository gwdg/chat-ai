import { useEffect } from "react";

import { useModal } from "../modals/ModalContext";
import { useExperience } from "./useExperience";

const SETTINGS_TABS = new Set([
  "profile",
  "profile/user",
  "profile/institution",
  "profile/consents",
  "usage",
  "chat",
  "privacy",
  "advanced",
  "memories",
  "encryption",
  "data",
  "data/manage",
  "data/backup",
  "data/sync",
]);

export function useSettingsDeepLink({ localState, userData, modelsData }) {
  const { openModal } = useModal();
  const experience = useExperience(userData);

  useEffect(() => {
    const handleOpenSettings = (event) => {
      const requestedTab = event.detail?.tab;
      const validTab = SETTINGS_TABS.has(requestedTab) ? requestedTab : "profile";
      // Encryption and Data are Intermediate surfaces. A deep link at Beginner
      // lands on Experience, where the level can be changed, instead of a tab
      // the modal would silently replace with Profile.
      const levelBlocked =
        experience.level === "beginner" &&
        (validTab === "encryption" || validTab.startsWith("data"));
      const initialTab = levelBlocked ? "advanced" : validTab;
      openModal("userSettings", {
        localState,
        userData,
        modelsData,
        initialTab,
      });
    };

    window.addEventListener("chatai:open-settings", handleOpenSettings);
    return () =>
      window.removeEventListener("chatai:open-settings", handleOpenSettings);
  }, [openModal, localState, userData, modelsData, experience.level]);
}
