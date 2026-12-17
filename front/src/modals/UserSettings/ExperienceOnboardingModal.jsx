import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";

import BaseModal from "../BaseModal";
import { setExperienceLevel } from "../../Redux/reducers/userSettingsReducer";
import { dismissExperienceOnboarding } from "../../Redux/reducers/interfaceSettingsSlice";
import { EXPERIENCE_LEVELS, experienceRank } from "../../config/experience";
import { useExperience } from "../../hooks/useExperience";

/** The one-time "how much do you want to see?" chooser for a new profile. */
export default function ExperienceOnboardingModal({ isOpen, onClose }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const experience = useExperience();

  const close = () => {
    dispatch(dismissExperienceOnboarding());
    onClose();
  };

  const choose = (level) => {
    dispatch(setExperienceLevel(level));
    close();
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={close}
      titleKey="onboarding.experience.title"
      maxWidth="max-w-2xl"
    >
      <p className="text-sm leading-relaxed text-base-content/75">
        {t("onboarding.experience.intro")}
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {EXPERIENCE_LEVELS.map((level) => {
          const disabled =
            experienceRank(level) > experienceRank(experience.ceiling);
          return (
            <button
              key={level}
              type="button"
              data-guide={`experience-onboarding-${level}`}
              disabled={disabled}
              onClick={() => choose(level)}
              className="rounded-xl border border-base-300 bg-base-100 p-3 text-left transition hover:border-accent/50 hover:bg-base-200/40 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-base-300 disabled:hover:bg-base-100"
            >
              <span className="block text-sm font-semibold text-base-content">
                {t(`user_settings.experience.levels.${level}.label`)}
              </span>
              <span className="mt-1 block text-[11px] leading-relaxed text-base-content/65">
                {t(`user_settings.experience.levels.${level}.description`)}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={close}
          data-guide="experience-onboarding-skip"
          className="text-xs font-medium text-base-content/60 transition hover:text-base-content"
        >
          {t("onboarding.experience.stay")}
        </button>
        <button
          type="button"
          onClick={close}
          className="btn btn-sm"
        >
          {t("common.close")}
        </button>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-base-content/50">
        {t("onboarding.experience.footer")}
      </p>
    </BaseModal>
  );
}
