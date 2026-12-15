import { Fragment } from "react";
import { Popover, PopoverButton, PopoverPanel, Transition } from "@headlessui/react";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "@carbon/icons-react";
import { Lock } from "lucide-react";
import DemandIndicator from "../Header/DemandIndicator";
import E2eeLock from "../Others/E2eeLock";
import ModelSelectorWrapper from "../Header/ModelSelectorWrapper";
import { isBrandLocked, isBrandUiVisible } from "../../config/brandPolicy";

/**
 * The model picker, as a compact chip in the prompt box.
 *
 * The panel is a Headless UI PopoverPanel with `anchor="top"`, which portals to
 * the body — the prompt box is an overflow container, so anything positioned
 * inside it would be clipped.
 */
export default function ModelButton({
  localState,
  setLocalState,
  modelsData,
  // Optional controlled mode, for pickers outside a conversation (such as a
  // team member's own model). `onChange` receives the selected model row.
  selectedModel: selectedModelOverride,
  onChange,
  // Lets a caller add a "same as the chat" / no-override row above the list.
  allowClear = false,
  clearLabel,
  onClear,
  dataGuide,
}) {
  const { t } = useTranslation();
  const controlled = onChange !== undefined && selectedModelOverride !== undefined;
  const selectedModel = controlled
    ? selectedModelOverride
    : localState?.settings?.model;
  const emptyLabel = allowClear ? clearLabel : undefined;
  const selectorControlledProps = controlled
    ? { selectedModel: selectedModelOverride, onChange }
    : {};

  // A brand may leave the model control out entirely (the deployment sets the
  // model) or pin it: the chip can name a pinned model, but a hidden control has
  // no chip at all.
  if (!isBrandUiVisible("model_selector")) return null;
  if (isBrandLocked("model")) {
    if (controlled && !selectedModel && emptyLabel) {
      return (
        <div
          className="flex min-w-0 select-none items-center gap-1.5 rounded-xl border border-base-300 bg-base-100 px-2 py-1 text-sm text-base-content/80"
          title={t("model_selector.locked")}
          data-guide={dataGuide}
        >
          <Lock
            size={13}
            className="flex-shrink-0 text-base-content/60"
            aria-hidden="true"
          />
          <span className="truncate font-medium text-base-content">
            {emptyLabel}
          </span>
        </div>
      );
    }
    return (
      <div className="model-selector relative flex min-w-0">
        <ModelSelectorWrapper
          localState={localState}
          setLocalState={setLocalState}
          modelsData={modelsData}
          {...selectorControlledProps}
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
        aria-label={t("model_selector.change_model")}
        data-guide={dataGuide}
        className="flex justify-between min-w-[12rem] max-w-[12rem] lg:min-w-[17rem] lg:max-w-[17rem] cursor-pointer items-center gap-1.5 rounded-xl border border-base-300 bg-base-100 px-2 py-1 text-sm text-base-content hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 transition-colors"
      >
        <span className="flex-shrink-0 flex items-center">
          <DemandIndicator
            demand={selectedModel?.demand}
            status={selectedModel?.status}
          />
        </span>
        <span className="truncate font-medium">
          {selectedModel?.name || emptyLabel}
        </span>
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
          anchor="top"
          className="z-[1100] mb-2 flex w-[26rem] max-w-[90vw] flex-col rounded-2xl border border-base-300 bg-base-100 shadow-xl dark:shadow-dark"
        >
          {({ close }) => (
            <>
              {allowClear && (
                <button
                  type="button"
                  onClick={() => {
                    onClear?.();
                    close();
                  }}
                  aria-pressed={!selectedModel}
                  data-guide={dataGuide ? `${dataGuide}-same` : undefined}
                  className={`mx-2 mt-2 flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                    selectedModel
                      ? "border-base-300 hover:bg-base-200"
                      : "border-info bg-base-200 font-medium"
                  }`}
                >
                  {emptyLabel}
                </button>
              )}
              <ModelSelectorWrapper
                localState={localState}
                setLocalState={setLocalState}
                modelsData={modelsData}
                {...selectorControlledProps}
                listOnly
                onSelected={close}
              />
            </>
          )}
        </PopoverPanel>
      </Transition>
    </Popover>
  );
}
