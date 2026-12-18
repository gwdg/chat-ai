import { useModal } from "../../modals/ModalContext";
import { User } from "@carbon/icons-react";
import { useTranslation } from "react-i18next";

export function getUserInitials(username) {
  if (!username) return "";
  if (username.includes(".")) {
    const [first, last] = username.split(".");
    return (first.charAt(0) + last.charAt(0)).toUpperCase();
  }
  return username.slice(0, 2).toUpperCase();
}

export default function UserContainer({
  localState,
  modelsData,
  userData,
  // When false, the avatar is presentation only — for callers that make a
  // larger surface clickable and must not nest interactive elements.
  interactive = true,
}) {
  const { openModal } = useModal();
  const { t } = useTranslation();
  const avatar = userData?.username ? (
    <div
      className="user-profile-button w-9 h-9 rounded-lg border-2 border-accent flex items-center justify-center bg-base-200"
      aria-hidden={interactive ? undefined : "true"}
    >
      <span className="text-accent font-medium text-sm">
        {getUserInitials(userData.username)}
      </span>
    </div>
  ) : (
    <User
      size={20}
      className="h-full w-full text-accent"
      aria-hidden={interactive ? undefined : "true"}
    />
  );

  if (!interactive) {
    return userData?.username ? (
      avatar
    ) : (
      <span className="h-9 w-9 p-2 flex items-center justify-center" aria-hidden="true">
        {avatar}
      </span>
    );
  }

  return userData?.username ? (
    <div
      className="cursor-pointer hover:opacity-80 transition-opacity touch-manipulation"
      data-guide="user-settings"
      onClick={() =>
        openModal("userSettings", { localState, userData, modelsData })
      }
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      {avatar}
    </div>
  ) : (
    <button
      type="button"
      className="btn btn-ghost btn-square h-9 w-9 p-2 touch-manipulation ml-3"
      aria-label={t("user_settings.title")}
      data-guide="user-settings"
      onClick={() =>
        openModal("userSettings", { localState, userData, modelsData })
      }
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      {avatar}
    </button>
  );
}
