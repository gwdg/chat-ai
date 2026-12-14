import { AiLabel } from "@carbon/icons-react";
import { useTranslation } from "react-i18next";

import {
  getFeatureGuide,
  isFeatureGuideVisible,
} from "../../config/featureGuides";
import { useFeatureGuide } from "../../context/FeatureGuideContext";
import { useExperience } from "../../hooks/useExperience";

export default function FeatureGuideCard({ featureId, compact = false }) {
  const { t } = useTranslation();
  const { startGuide, enabled } = useFeatureGuide();
  const experience = useExperience();
  const guide = getFeatureGuide(featureId);

  if (!guide || !enabled || !isFeatureGuideVisible(featureId, experience.level)) {
    return null;
  }

  if (compact) {
    return (
      <button
        type="button"
        className="btn btn-accent btn-xs ml-1 inline-flex w-fit gap-1 align-middle"
        onClick={() => startGuide(featureId)}
      >
        <AiLabel size={12} />
        {t("feature_guide.show_me_short")}
      </button>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-accent btn-sm w-fit gap-2"
      onClick={() => startGuide(featureId)}
    >
      <AiLabel size={16} />
      {t("feature_guide.show_me", { title: t(guide.titleKey) })}
    </button>
  );
}
