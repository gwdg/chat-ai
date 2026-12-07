import { currentBrand } from "./brands.js";
import { brandDisablesFeature } from "./brandPolicy.js";
import { deployment } from "./deployment.js";

/**
 * A chat's declared data classification.
 *
 * A brand shows the control with `ui.data_classification`. The deployment's
 * `features.data_classification` decides whether the user may switch it:
 * `false` means the control is still rendered but locked, and an absent key
 * means switchable. A brand may also lock it with `switchable: false`.
 *
 * The value is stored per conversation as `settings.data_classification`
 * (`"confidential"` or `"public"`). The default is `"public"`: a deployment
 * that has not opted into a narrower policy allows every capability. A brand
 * may set `alwaysShow: true` to keep the control in surfaces a normal brand
 * leaves alone, such as the Meta chat.
 *
 * The choice is one-way: once a chat is confidential it stays confidential,
 * because switching it back would let its earlier messages be sent again
 * outside the declared boundary. `canLeaveDataClassification` is the reader
 * for that rule; nothing may write `"public"` over a stored `"confidential"`.
 */
export const DATA_CLASSIFICATION_CONFIDENTIAL = "confidential";
export const DATA_CLASSIFICATION_PUBLIC = "public";

const asObject = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export const dataClassificationConfig = (brand = currentBrand()) =>
  asObject(brand?.dataClassification) ? brand.dataClassification : {};

/** The brand switch that makes the control visible. */
export const isDataClassificationEnabled = (brand = currentBrand()) => {
  const config = dataClassificationConfig(brand);
  const enabledByBrand =
    brand?.ui?.data_classification === true || config.show === true;
  return enabledByBrand && !brandDisablesFeature("data_classification", brand);
};

/**
 * `false` is a lock, not "hide": the control stays visible and names the
 * current state, but neither value can be selected. An absent deployment key
 * and an absent brand key both default to switchable.
 */
export const isDataClassificationSwitchable = (brand = currentBrand()) => {
  if (!isDataClassificationEnabled(brand)) return false;
  if (deployment?.features?.data_classification === false) return false;
  return dataClassificationConfig(brand).switchable !== false;
};

/** A forced brand keeps the control in the Meta chat as well. */
export const isDataClassificationForced = (brand = currentBrand()) =>
  isDataClassificationEnabled(brand) &&
  dataClassificationConfig(brand).alwaysShow === true;

/** The stored value, or the brand's default (`public` unless set). */
export const normalizeDataClassification = (
  value,
  brand = currentBrand(),
) => {
  if (value === DATA_CLASSIFICATION_PUBLIC) return DATA_CLASSIFICATION_PUBLIC;
  if (value === DATA_CLASSIFICATION_CONFIDENTIAL) {
    return DATA_CLASSIFICATION_CONFIDENTIAL;
  }
  return dataClassificationConfig(brand).default === DATA_CLASSIFICATION_CONFIDENTIAL
    ? DATA_CLASSIFICATION_CONFIDENTIAL
    : DATA_CLASSIFICATION_PUBLIC;
};

export const dataClassificationOf = (localState, brand = currentBrand()) =>
  normalizeDataClassification(localState?.settings?.data_classification, brand);

/** The default a new conversation starts with. */
export const dataClassificationDefault = (brand = currentBrand()) =>
  normalizeDataClassification(undefined, brand);

/**
 * Whether this surface is covered: every normal chat, and the Meta chat only
 * for a brand that forces the control.
 */
export const isDataClassificationActive = (
  localState,
  brand = currentBrand(),
  userEnabled = true,
) => {
  if (!userEnabled || !isDataClassificationEnabled(brand)) return false;
  const meta = localState?.isMetaChat === true || localState?.id === "meta-chat";
  return !meta || isDataClassificationForced(brand);
};

/**
 * The control's visibility. The preference only hides the switch before the
 * chat is classified; a confidential chat always shows it, because its state
 * can never be undone and the user has to see that it is still in force.
 */
export const isDataClassificationVisible = (
  localState,
  brand = currentBrand(),
  userEnabled = true,
) => {
  if (!isDataClassificationActive(localState, brand)) return false;
  return (
    userEnabled ||
    dataClassificationOf(localState, brand) === DATA_CLASSIFICATION_CONFIDENTIAL
  );
};

/** A confidential chat can never be switched back; see the module comment. */
export const canLeaveDataClassification = (localState, brand = currentBrand()) =>
  dataClassificationOf(localState, brand) !== DATA_CLASSIFICATION_CONFIDENTIAL;

export const isDataClassificationConfidential = (
  localState,
  brand = currentBrand(),
  userEnabled = true,
) =>
  isDataClassificationActive(localState, brand, userEnabled) &&
  dataClassificationOf(localState, brand) === DATA_CLASSIFICATION_CONFIDENTIAL;
