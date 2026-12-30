import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { Globe2, Lock, ShieldCheck, Wand2 } from "lucide-react";

import { useBrand } from "../../config/BrandProvider";
import {
  dataClassificationOf,
  isDataClassificationSwitchable,
  isDataClassificationVisible,
} from "../../config/dataClassification";
import { useToast } from "../../hooks/useToast";
import { selectShowDataClassification } from "../../Redux/reducers/userSettingsReducer";
import { isSafeSettings } from "../../utils/dataSafety";
import { isExternalModel } from "../../utils/modelExternality";

const usableSafeModel = (modelsData) => {
  const rows = Array.isArray(modelsData) ? modelsData : [];
  const usable = rows.filter(
    (model) =>
      !isExternalModel(model) &&
      model?.status !== "unavailable" &&
      model?.status !== "offline",
  );
  return usable[0] || rows.find((model) => !isExternalModel(model)) || null;
};

/**
 * The per-chat declaration "confidential" or "public".
 *
 * The control is brand data (`ui.data_classification`) on a deployment that
 * enables `features.data_classification`. In a confidential chat the model list
 * drops external models and web search/MCP are disabled; a chat whose stored
 * settings are still unsafe shows one reset button that makes the settings safe
 * again. A public chat keeps the normal warning and allows external options.
 *
 * The choice is one-way: switching to confidential disables the public button
 * for the rest of the chat's life, so earlier messages cannot be sent again
 * outside the declared boundary.
 */
export default function DataClassificationToggle({
  localState,
  setLocalState,
  modelsData,
}) {
  const { t } = useTranslation();
  const { brand } = useBrand();
  const { notifyError } = useToast();
  const showDataClassification = useSelector(selectShowDataClassification);

  if (!isDataClassificationVisible(localState, brand, showDataClassification)) {
    return null;
  }

  const value = dataClassificationOf(localState, brand);
  const confidential = value === "confidential";
  const switchable = isDataClassificationSwitchable(brand);
  const unsafe = confidential && !isSafeSettings(localState);
  const externalModel = isExternalModel(localState?.settings?.model);

  // A confidential chat carries no option that sends data outside the
  // boundary: switching it on clears web search and MCP in the same step.
  const confidentialSettings = (prev) => ({
    ...prev,
    settings: {
      ...prev.settings,
      data_classification: "confidential",
      enable_web_search: false,
      tools: {
        ...prev.settings?.tools,
        web_search: false,
        fetch_url: false,
        mcp: false,
      },
    },
    flush: true,
  });

  const setValue = (next) => {
    // One-way: a confidential chat never becomes public again, so its earlier
    // messages cannot be sent outside the boundary a second time.
    if (next === "public" && confidential) return;
    setLocalState((prev) =>
      next === "confidential"
        ? confidentialSettings(prev)
        : {
            ...prev,
            settings: { ...prev.settings, data_classification: next },
            flush: true,
          },
    );
  };

  const makeConfidential = () => {
    const safeModel = usableSafeModel(modelsData);
    if (externalModel && !safeModel) {
      notifyError(
        t("conversation.data_classification.no_safe_model"),
        { autoClose: 5000 },
      );
      return;
    }
    setLocalState((prev) => {
      const next = confidentialSettings(prev);
      return safeModel
        ? { ...next, settings: { ...next.settings, model: safeModel } }
        : next;
    });
  };

  return (
    <div
      className="mx-auto flex w-full flex-wrap items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-2.5 py-1.5 text-xs text-base-content/75 shadow-sm md:max-w-[85vw] xl:max-w-[1300px]"
      data-guide="data-classification"
    >
      <span className="font-medium text-base-content/65">
        {t("conversation.data_classification.title")}
      </span>

      <div
        className="join"
        role="group"
        aria-label={t("conversation.data_classification.title")}
        title={
          switchable
            ? undefined
            : t("conversation.data_classification.locked")
        }
      >
        <button
          type="button"
          className={`btn btn-xs join-item gap-1 ${
            confidential ? "btn-warning" : "btn-ghost"
          }`}
          aria-pressed={confidential}
          disabled={!switchable}
          onClick={() => setValue("confidential")}
          title={
            switchable && !confidential
              ? t(
                  "conversation.data_classification.confidential_switch_warning",
                )
              : undefined
          }
          data-guide="data-classification-confidential"
        >
          <ShieldCheck size={12} aria-hidden="true" />
          {t("conversation.data_classification.confidential")}
        </button>
        <button
          type="button"
          className={`btn btn-xs join-item gap-1 ${
            confidential ? "btn-ghost" : "btn-success"
          }`}
          aria-pressed={!confidential}
          disabled={!switchable || confidential}
          onClick={() => setValue("public")}
          title={
            confidential
              ? t("conversation.data_classification.public_locked")
              : undefined
          }
          data-guide="data-classification-public"
        >
          <Globe2 size={12} aria-hidden="true" />
          {t("conversation.data_classification.public")}
        </button>
        {!switchable && (
          <span
            className="join-item flex items-center rounded-r-xl border border-l-0 border-base-300 bg-base-200 px-2 text-base-content/70"
            aria-label={t("conversation.data_classification.locked")}
          >
            <Lock size={12} aria-hidden="true" />
          </span>
        )}
      </div>

      {unsafe && (
        <button
          type="button"
          className="btn btn-warning btn-xs gap-1"
          onClick={makeConfidential}
          title={t("conversation.data_classification.fix_hint")}
          data-guide="data-classification-fix"
        >
          <Wand2 size={12} aria-hidden="true" />
          {t("conversation.data_classification.fix")}
        </button>
      )}

      <span className="hidden text-[11px] text-base-content/70 sm:inline">
        {t(
          confidential
            ? "conversation.data_classification.confidential_hint"
            : "conversation.data_classification.public_hint",
        )}
      </span>
    </div>
  );
}
