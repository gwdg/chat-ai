import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import { useBrand } from "../../config/BrandProvider";
import { brandConsentGate } from "../../config/consent";
import { isDataClassificationEnabled } from "../../config/dataClassification";
import {
  selectShowDataClassification,
  setShowDataClassification,
} from "../../Redux/reducers/userSettingsReducer";
import BrandConsentSettings from "./BrandConsentSettings";
import ProfilePreferenceSwitch from "./ProfilePreferenceSwitch";

/**
 * User settings → Privacy.
 *
 * Holds the account-level data-protection choices: whether the per-chat data
 * classification switch is shown, and the brand's voluntary consents when the
 * deployment declares a `consentGate` (GAIA). The tab itself only exists while
 * at least one of the two is available.
 */
export function DataClassificationPreference() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const showDataClassification = useSelector(selectShowDataClassification);

  if (!isDataClassificationEnabled()) return null;

  return (
    <section className="flex flex-col gap-2">
      <div
        data-guide="data-classification-preference"
        data-settings-anchor="data-classification"
      >
        <ProfilePreferenceSwitch
          label={t(
            "user_settings.chat_preferences.data_classification.label",
          )}
          description={t(
            "user_settings.chat_preferences.data_classification.description",
          )}
          checked={showDataClassification}
          onChange={(checked) =>
            dispatch(setShowDataClassification(checked))
          }
        />
      </div>
    </section>
  );
}

export default function PrivacySettings() {
  const { brand } = useBrand();
  const dataClassification = isDataClassificationEnabled();
  const consentGate = Boolean(brandConsentGate(brand));

  if (!dataClassification && !consentGate) return null;

  return (
    <div className="flex flex-col gap-5" data-guide="privacy-settings">
      {dataClassification && <DataClassificationPreference />}
      {consentGate && (
        <div
          className={
            dataClassification
              ? "border-t border-base-300 pt-5"
              : undefined
          }
          data-guide="privacy-consents"
          data-settings-anchor="brand-consents"
        >
          <BrandConsentSettings />
        </div>
      )}
    </div>
  );
}
