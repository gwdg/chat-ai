import { useTranslation } from "react-i18next";

import BaseModal from "../BaseModal";

const LEVELS = [
  {
    id: "beginner",
    points: [
      "help.experience.beginner_chat",
      "help.experience.beginner_defaults",
      "help.experience.beginner_hidden",
    ],
  },
  {
    id: "intermediate",
    points: [
      "help.experience.intermediate_adds",
      "help.experience.intermediate_readonly",
      "help.experience.intermediate_agentic",
    ],
  },
  {
    id: "advanced",
    points: [
      "help.experience.advanced_adds",
      "help.experience.advanced_edits",
      "help.experience.advanced_sampling",
    ],
  },
];

export default function HelpExperienceModal({ isOpen, onClose }) {
  const { t } = useTranslation();
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey="help.experience.title"
      maxWidth="max-w-3xl"
    >
      <p className="text-sm leading-relaxed text-base-content/75">
        {t("help.experience.intro")}
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {LEVELS.map((level) => (
          <section
            key={level.id}
            className="rounded-xl border border-base-300 bg-base-100 p-3"
            data-guide={`help-experience-${level.id}`}
          >
            <h3 className="text-sm font-semibold text-base-content">
              {t(`user_settings.experience.levels.${level.id}.label`)}
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-base-content/65">
              {t(`user_settings.experience.levels.${level.id}.description`)}
            </p>
            <ul className="mt-2 space-y-1.5">
              {level.points.map((point) => (
                <li
                  key={point}
                  className="flex gap-1.5 text-[11px] leading-relaxed text-base-content/75"
                >
                  <span aria-hidden="true" className="mt-1 text-accent">
                    •
                  </span>
                  <span>{t(point)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-4 text-[11px] leading-relaxed text-base-content/55">
        {t("help.experience.footer")}
      </p>
    </BaseModal>
  );
}
