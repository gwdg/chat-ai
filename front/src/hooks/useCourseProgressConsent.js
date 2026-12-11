import { useSelector } from "react-redux";

import { currentBrand } from "../config/brands";
import {
  brandConsentPurposeState,
  CHAT_CONTENT_CONSENT_PURPOSE,
} from "../config/consent";

/**
 * May a quiz attempt leave the app for the learning-progress service?
 *
 * The GAIA brand's "Contents of chats and documents" consent covers the
 * selected answer and its correctness, which are part of the quiz interaction.
 * Without it the course still grades locally; nothing is uploaded and no skill
 * level is changed.
 */
export function useCourseProgressConsent() {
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
