import { describe, expect, it } from "vitest";

import reducer, {
  dismissExperienceOnboarding,
  selectExperienceOnboardingDismissed,
} from "../interfaceSettingsSlice";

const init = () => reducer(undefined, { type: "@@INIT" });

describe("experience onboarding flag", () => {
  it("starts unset and is device-local", () => {
    const state = init();
    expect(selectExperienceOnboardingDismissed({ interface_settings: state })).toBe(
      false,
    );
  });

  it("remembers that the chooser was dismissed", () => {
    const state = reducer(init(), dismissExperienceOnboarding());
    expect(state.experience_onboarding_dismissed).toBe(true);
    expect(selectExperienceOnboardingDismissed({ interface_settings: state })).toBe(
      true,
    );
  });
});
