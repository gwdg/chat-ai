import { useSelector } from "react-redux";

import { currentBrand } from "../config/brands";
import {
  brandConsentPurposeState,
  CHAT_CONTENT_CONSENT_PURPOSE,
} from "../config/consent";

/**
 * Whether the brand lets this user's chat content be analysed.
 *
 * The feedback module can rate an answer without sending any chat text. A
 * conversation transcript is different: a brand that declares the
 * `advanced_logging` consent purpose (GAIA does) makes that analysis opt-in, so
 * no transcript may leave the app until the recorded acceptance grants it (and
 * matches the gate's current version).
 *
 * A brand without a consent gate, or without that purpose, returns `true` and
 * leaves the decision to the user's own Profile switch.
 */
export function useFeedbackTranscriptConsent() {
  const brand = currentBrand();
  const record = useSelector(
    (state) => state?.interface_settings?.consent_acceptance?.[brand.id],
  );
  return brandConsentPurposeState(
    brand,
    record,
    CHAT_CONTENT_CONSENT_PURPOSE,
  ).granted;
}
