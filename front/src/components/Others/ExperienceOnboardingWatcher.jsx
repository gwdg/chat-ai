import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";

import { selectExperienceOnboardingDismissed } from "../../Redux/reducers/interfaceSettingsSlice";
import { isAdvancedModeUseful } from "../../utils/modules";
import { useExperience } from "../../hooks/useExperience";
import ExperienceOnboardingModal from "../../modals/UserSettings/ExperienceOnboardingModal";

/**
 * Offers the level chooser once per browser, after the welcome tour. It only
 * appears for a profile that is still on its first level and only when a
 * level-gated area exists; the choice is also available later in Settings.
 */
export default function ExperienceOnboardingWatcher() {
  const dismissed = useSelector(selectExperienceOnboardingDismissed);
  const showTour = useSelector((state) => state.interface_settings.show_tour);
  const experience = useExperience();
  const useful = isAdvancedModeUseful();
  const [open, setOpen] = useState(false);
  const triggered = useRef(false);

  useEffect(() => {
    if (dismissed || showTour || !useful || triggered.current) return;
    if (experience.requestedLevel !== "beginner") return;
    triggered.current = true;
    const timer = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(timer);
  }, [dismissed, showTour, useful, experience.requestedLevel]);

  return open ? (
    <ExperienceOnboardingModal isOpen onClose={() => setOpen(false)} />
  ) : null;
}
