import { localizeBrandValue } from "./brands.js";

// Consent-gate helpers shared by the forced dialog and the settings panel. A
// brand opts in by declaring `consentGate`; without it nothing is required.

const asObject = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

/** The consent gate of a brand, or null when the brand does not use one. */
export const brandConsentGate = (brand) =>
  asObject(brand?.consentGate) ? brand.consentGate : null;

/** The declared purposes, filtered to entries with a usable id. */
export const consentPurposes = (gate) =>
  (Array.isArray(gate?.purposes) ? gate.purposes : []).filter(
    (purpose) => asObject(purpose) && typeof purpose.id === "string" && purpose.id,
  );

/**
 * The declared objection, e.g. to usage-data analysis. This is not a consent:
 * the stored answer has positive polarity (`true` = not objected) and the UI
 * shows an "I object" checkbox, so an absent record means no objection.
 */
export const consentObjection = (gate) => {
  const objection = gate?.objection;
  return asObject(objection) &&
    typeof objection.id === "string" &&
    objection.id
    ? objection
    : null;
};

/** Answers for a brand-new record: every purpose is opt-in, so all are off. */
export const defaultConsentAnswers = (gate) => {
  const answers = Object.fromEntries(
    consentPurposes(gate).map((purpose) => [purpose.id, false]),
  );
  const objection = consentObjection(gate);
  if (objection) answers[objection.id] = true;
  return answers;
};

/**
 * `true` when the gate exists and this device has no matching acceptance. A
 * changed version invalidates an older record, which is how a brand re-prompts
 * after it rewrites its texts.
 */
export const requiresBrandConsent = (brand, record) => {
  const gate = brandConsentGate(brand);
  if (!gate) return false;
  if (!record) return true;
  const version = gate.version == null ? "" : String(gate.version);
  return version !== String(record.version ?? "");
};

/**
 * The purpose a brand uses for "the content of chats may be analysed". The
 * feedback pipeline reads it, so a chat transcript is only uploaded while the
 * user has actually granted that purpose.
 */
export const CHAT_CONTENT_CONSENT_PURPOSE = "advanced_logging";

/**
 * Whether the brand's consent gate requires a purpose, and whether the stored
 * record grants it. A brand without a gate, or whose gate does not declare the
 * purpose, does not gate the feature: the app's own switch still applies.
 *
 * The record only counts while it matches the gate's current version, exactly
 * like `requiresBrandConsent`, so a rewritten consent text asks again.
 */
export const brandConsentPurposeState = (brand, record, purposeId) => {
  const gate = brandConsentGate(brand);
  if (!gate) return { required: false, granted: true };
  const purpose = consentPurposes(gate).find(
    (entry) => entry.id === purposeId,
  );
  if (!purpose) return { required: false, granted: true };
  if (!record) return { required: true, granted: false };
  const version = gate.version == null ? "" : String(gate.version);
  if (version !== String(record.version ?? "")) {
    return { required: true, granted: false };
  }
  return {
    required: true,
    granted: record.answers?.[purposeId] === true,
  };
};

/** One localized string from a brand value (plain string or `{en, de}`). */
export const consentText = (value, language) =>
  localizeBrandValue(value, language);
