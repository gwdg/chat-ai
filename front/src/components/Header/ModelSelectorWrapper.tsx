
import { memo, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux';
import { Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ModelSelectorSimple from "./ModelSelectorSimple";
import ModelSelectorExtended from "./ModelSelectorExtended";
import { useModal } from '../../modals/ModalContext';
import { selectUserSettings } from '../../Redux/reducers/userSettingsReducer';
import { getDefaultChatAIModel, storedModelNeedsRefresh } from '../../utils/conversationUtils';
import { resolveModelSelection } from '../../utils/modelSelection';
import { isBrandLocked, isBrandUiVisible, brandModelPolicy } from '../../config/brandPolicy';
import { isDataClassificationConfidential } from '../../config/dataClassification';
import { isExternalModel } from '../../utils/modelExternality';
import { useBrand } from '../../config/BrandProvider';
import { useToast } from '../../hooks/useToast';
import E2eeLock from '../Others/E2eeLock';
import type { ModelInfo } from '../../types/models';

function ModelSelectorWrapper({modelsData, localState, setLocalState, inHeader = false, listOnly = false, autoFocusSearch = false, onSelected, selectedModel: selectedModelOverride, onChange}: {modelsData: [ModelInfo], localState: any, setLocalState: any, inHeader: boolean, listOnly?: boolean, autoFocusSearch?: boolean, onSelected?: () => void, selectedModel?: ModelInfo | null, onChange?: (model: ModelInfo) => void}) {
  /*
  Render ModelSelectorExtended when the models carry SAIA metadata (detected via
  `description` on the first model), otherwise the plain OpenAI-compatible
  ModelSelectorSimple.
  */
  const { openModal } = useModal();
  const { t } = useTranslation();
  const userSettings = useSelector(selectUserSettings);
  const { brand } = useBrand();
  const { notifyError } = useToast();
  // Show the unavailable-model error once per missing id, not on every 30 s
  // refresh of the model list.
  const warnedModelRef = useRef(null);

  // When called with an explicit selectedModel/onChange (e.g. the settings
  // panel), drive the selector directly. Otherwise derive from localState.
  const controlled = onChange !== undefined && selectedModelOverride !== undefined;

  const currentModel = localState?.settings?.model || null;
  const currentModelId = localState?.settings?.model?.id || null;
  const currentConversationId = localState?.id;
  // Enforcement does not follow the "show the switch" preference: hiding the
  // control must never make a confidential chat use external models.
  const confidential = isDataClassificationConfidential(localState, brand);

  // A confidential chat may keep using the picker, but only for models that
  // stay inside the declared boundary. External models are removed from the
  // list instead of locking the whole control.
  const safeModels = confidential
    ? (Array.isArray(modelsData)
        ? modelsData.filter((model) => !isExternalModel(model))
        : modelsData)
    : modelsData;
  const visibleModels = confidential ? safeModels : modelsData;
  const noSafeModel =
    confidential && Array.isArray(safeModels) && safeModels.length === 0;

  const selectedModel = controlled
    ? selectedModelOverride
    : visibleModels && visibleModels.length > 0
      ? (visibleModels.find(model => model.id === currentModelId) ||
        (confidential ? visibleModels[0] : currentModel) ||
        visibleModels[0])
      : (currentModel || null);

  const hasExtendedModels = modelsData?.[0]?.description !== undefined;

  function setModel(newModel: ModelInfo) {
    // Rewriting identical data would autosave on every `/models` refresh; the
    // comparison covers `external` too, or a stored label never heals.
    if (newModel?.id === currentModelId && !storedModelNeedsRefresh(newModel, localState?.settings?.model)) return;
    if (newModel?.status === "offline") {
      openModal("serviceOffline");
    }
    if (controlled) {
      onChange?.(newModel);
      return;
    }
    setLocalState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        model: newModel,
      },
    }));
  }

  // currentModelId has changed indirectly
  useEffect(() => {
    if(!currentModelId) return;
    // A confidential chat resolves against the safe subset, so an external
    // model that is still stored (for example from before the choice was
    // switched) is replaced by a non-external one instead of being used.
    const candidates = confidential
      ? (Array.isArray(modelsData)
          ? modelsData.filter((model) => !isExternalModel(model))
          : modelsData)
      : modelsData;
    if(!Array.isArray(candidates) || candidates.length === 0) return;

    // A locked brand model is not a user choice: always run the pinned id this
    // deployment offers, even when the stored snapshot names an equivalent
    // spelling (`deepseek-…` vs `bridge/deepseek-…`) the gateway rejects.
    if (isBrandLocked("model", brand)) {
      const { candidates: pinnedIds } = brandModelPolicy(brand);
      const pinned = pinnedIds
        .map((id) => candidates.find((model) => model?.id === id))
        .find(Boolean);
      if (pinned) {
        warnedModelRef.current = null;
        setModel(pinned);
        return;
      }
      // None of the pinned ids is offered: fall through so the missing-model
      // warning names the problem instead of choosing another model.
    }

    const { model, missing } = resolveModelSelection({
      modelsData: candidates,
      currentModelId,
      defaultModelId: getDefaultChatAIModel(userSettings),
      brand,
    });
    if (model) {
      warnedModelRef.current = null;
      setModel(model);
      return;
    }
    // No usable model: a brand-pinned model that the server does not offer, or
    // only external models to fall back to. Say so instead of switching the
    // chat to a different (possibly external) model behind the user's back.
    if (missing && warnedModelRef.current !== currentModelId) {
      warnedModelRef.current = currentModelId;
      notifyError(
        t(
          confidential
            ? "conversation.data_classification.no_safe_model"
            : "model_selector.unavailable",
        ),
        { autoClose: 5000 },
      );
    }
  }, [
    currentModelId,
    modelsData,
    currentConversationId,
    userSettings,
    brand,
    confidential,
    notifyError,
    t,
  ]);

  // A brand may leave the model control out entirely and set the model through
  // the deployment defaults (GAIA). Nothing is left to show or choose.
  if (!isBrandUiVisible("model_selector")) return null;

  // A brand may pin the model (config/brandPolicy.js#isBrandLocked). A
  // confidential deployment with no non-external model at all also has nothing
  // to choose, so it keeps the locked chip and says why.
  if (isBrandLocked("model") || noSafeModel) {
    return (
      <div
        className="flex min-w-0 select-none items-center gap-1.5 rounded-xl border border-base-300 bg-base-100 px-2 py-1 text-sm text-base-content/80"
        title={
          noSafeModel
            ? t("conversation.data_classification.no_safe_model")
            : t("model_selector.locked")
        }
        data-guide={noSafeModel ? "model-locked-confidential" : "model-locked"}
      >
        <Lock
          size={13}
          className="flex-shrink-0 text-base-content/60"
          aria-hidden="true"
        />
        <span className="truncate font-medium text-base-content">
          {selectedModel?.name || selectedModel?.id}
        </span>
        <E2eeLock modelId={selectedModel?.id} size={13} />
      </div>
    );
  }

  return (
    <>
      {
        hasExtendedModels ? 
          <ModelSelectorExtended selectedModel={selectedModel} modelsData={visibleModels} inHeader={inHeader} listOnly={listOnly} autoFocusSearch={autoFocusSearch} onSelected={onSelected} onChange={setModel} />
        : 
          <ModelSelectorSimple selectedModel={selectedModel} modelsData={visibleModels} inHeader={inHeader} listOnly={listOnly} autoFocusSearch={autoFocusSearch} onSelected={onSelected} onChange={setModel} />
      }
    </>
  )
}

export default memo(ModelSelectorWrapper);