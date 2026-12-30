import { Fragment } from "react";
import { Popover, PopoverButton, PopoverPanel, Transition } from "@headlessui/react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "@carbon/icons-react";
import DemandIndicator from "../Header/DemandIndicator";
import E2eeLock from "../Others/E2eeLock";
import ModelSelectorWrapper from "../Header/ModelSelectorWrapper";
import { isBrandLocked, isBrandUiVisible } from "../../config/brandPolicy";

/**
 * The model picker, as a compact chip in the prompt box.
 *
 * The panel is a Headless UI PopoverPanel with `anchor={{ to: "top", gap: 4, padding: 8 }}`, which portals to
 * the body — the prompt box is an overflow container, so anything positioned
 * inside it would be clipped.
 */
export default function ModelButton({ localState, setLocalState, modelsData }) {
  const { t } = useTranslation();
  const selectedModel = localState?.settings?.model;

  // A brand may leave the model control out entirely (the deployment sets the
  // model) or pin it: the chip can name a pinned model, but a hidden control has
  // no chip at all.
  if (!isBrandUiVisible("model_selector")) return null;
  if (isBrandLocked("model")) {
    return (
      <div className="model-selector relative flex min-w-0">
        <ModelSelectorWrapper
          localState={localState}
          setLocalState={setLocalState}
          modelsData={modelsData}
        />
      </div>
    );
  }

  return (
    <Popover className="model-selector relative flex min-w-0">
      {/* The chip names the model, so it needs no tooltip of its own — a
          wrapper here would also block it from shrinking beside Send. */}
      <PopoverButton
        title={t("model_selector.change_model")}
        aria-label={
          selectedModel?.name
            ? `${t("model_selector.change_model")}: ${selectedModel.name}`
            : t("model_selector.change_model")
        }
        className="flex justify-between min-w-[12rem] max-w-[12rem] lg:min-w-[17rem] lg:max-w-[17rem] cursor-pointer items-center gap-1.5 rounded-xl border border-base-300 bg-base-100 px-2 py-1 text-sm text-base-content hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 transition-colors"
      >
        <span className="flex-shrink-0 flex items-center">
          <DemandIndicator
            demand={selectedModel?.demand}
            status={selectedModel?.status}
          />
        </span>
        <span className="truncate font-medium">{selectedModel?.name}</span>
        <E2eeLock modelId={selectedModel?.id} size={13} />
        <ChevronDown size={16} className="flex-shrink-0 text-accent" />
      </PopoverButton>

      <Transition
        as={Fragment}
        enter="transition ease-out duration-150"
        enterFrom="opacity-0 translate-y-1"
        enterTo="opacity-100 translate-y-0"
        leave="transition ease-in duration-100"
        leaveFrom="opacity-100 translate-y-0"
        leaveTo="opacity-0 translate-y-1"
      >
        <PopoverPanel
          role="region"
          aria-label={t("model_selector.models")}
          anchor={{ to: "top", gap: 4, padding: 8 }}
          className="z-50 mb-2 flex w-[26rem] max-w-[90vw] flex-col rounded-2xl border border-base-300 bg-base-100 shadow-xl dark:shadow-dark"
        >
          {({ close }) => (
            <ModelSelectorWrapper
              localState={localState}
              setLocalState={setLocalState}
              modelsData={modelsData}
              listOnly
              autoFocusSearch
              onSelected={close}
            />
          )}
        </PopoverPanel>
      </Transition>
    </Popover>
  );
}
