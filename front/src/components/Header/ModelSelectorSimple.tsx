
import {
  faBookOpen,
  faBrain,
  faChevronRight,
  faChevronDown,
  faCircleInfo,
  faFilter,
  faFolder,
  faImage,
  faMagnifyingGlass,
  faMicrophone,
  faTriangleExclamation,
  faVideo
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { BaseModelInfo } from "../../types/models";
import { modelSupportsReasoning } from "../../utils/modelCapabilities";
import { useBrand } from "../../config/BrandProvider";
import { localizeBrandValue } from "../../config/brands";
import Tooltip from "../Others/Tooltip";
import E2eeLock from "../Others/E2eeLock";
import DemandIndicator from "./DemandIndicator";
import { isExternalModel } from "../../utils/modelExternality";
import useRovingFocusNavigation from "../../hooks/useRovingFocusNavigation";

// persist the filter choice for the session. 
// a page reload starts at "all" again.
let lastModelScope = "all";

const scopeOptions = [
  { value: "all", labelKey: "model_selector.scope_all" },
  { value: "internal", labelKey: "model_selector.scope_internal" },
  { value: "external", labelKey: "model_selector.scope_external" },
];

export default function ModelSelectorSimple({ selectedModel, modelsData, onChange, inHeader = false, listOnly = false, autoFocusSearch = false, onSelected }: { selectedModel: BaseModelInfo | null, modelsData: BaseModelInfo[], inHeader: boolean, onChange: (model: BaseModelInfo) => void, listOnly?: boolean, autoFocusSearch?: boolean, onSelected?: () => void }) {
  
  const { t, i18n } = useTranslation();
  const { brand } = useBrand();
  const modelsDocsUrl = localizeBrandValue(brand?.links?.models, i18n.language);

  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modelScope, setModelScope] = useState(lastModelScope); // all, internal, external
  const [openGroups, setOpenGroups] = useState({}); // folders start closed
  useEffect(() => { lastModelScope = modelScope; }, [modelScope]);

  // Dropdown close on click outside logic
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const resultsRef = useRef(null);
  const panelId = useId();
  const hintId = useId();
  useEffect(() => {
    if (listOnly) {
      if (autoFocusSearch) searchRef.current?.focus();
      return;
    }
    if (dropdownOpen) searchRef.current?.focus();
  }, [dropdownOpen, listOnly, autoFocusSearch]);
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false); // close dropdown
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Nothing to choose between when a deployment offers only one kind of model.
  const showScopeFilter = useMemo(() => {
    if (!modelsData || modelsData.length === 0) return false;
    return modelsData.some(isExternalModel) && modelsData.some((m) => !isExternalModel(m));
  }, [modelsData]);

  const filteredModelsList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (modelsData === undefined || modelsData.length === 0) {
      return [];
    }
    let result = modelsData.slice(); // copy list
    if (q && q !== "") {
      result = modelsData.filter((m) =>
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.input.some(input => input.toLowerCase().includes(q)) ||
        m.output.some(output => output.toLowerCase().includes(q))
      );
    }

    if (showScopeFilter && modelScope !== "all") {
      const wantExternal = modelScope === "external";
      result = result.filter((m) => isExternalModel(m) === wantExternal);
    }

    return result.sort((a, b) => a.name.localeCompare(b.name));
  }, [searchQuery, modelsData, modelScope, showScopeFilter]);

  // Group models into subfolders by the first word of their name.
  // While a search query is active the list stays flat so that search
  // still matches against every model name.
  const isSearching = searchQuery.trim() !== "";

  const closePicker = (restoreFocus = false) => {
    setDropdownOpen(false);
    if (restoreFocus) {
      (triggerRef.current || searchRef.current)?.focus();
    }
  };

  const chooseModel = (model: BaseModelInfo) => {
    onChange?.(model);
    closePicker(!listOnly);
    onSelected?.();
  };

  const handleSearchEnter = () => {
    if (isSearching && filteredModelsList[0]) {
      chooseModel(filteredModelsList[0]);
    }
  };

  const handlePanelKeyDown = useRovingFocusNavigation({
    containerRef: resultsRef,
    searchRef,
    onEscape: () => closePicker(true),
    onSearchEnter: handleSearchEnter,
  });

  const groupedModels = useMemo(() => {
    if (isSearching) return null;
    const groups = new Map();
    for (const m of filteredModelsList) {
      const key = (m.name || "").trim().split(/\s+/)[0] || "Other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(m);
    }
    return Array.from(groups.entries())
      .sort((a, b) => {
        const aFolder = a[1].length > 1;
        const bFolder = b[1].length > 1;
        if (aFolder !== bFolder) return aFolder ? -1 : 1;
        return a[0].localeCompare(b[0]);
      })
      .map(([key, models]) => ({ key, models }));
  }, [filteredModelsList, isSearching]);

  const toggleGroup = (key: string) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  // use memo to not rerender on search input
  const ListElement = memo(({ idx, model, selected, onClick }: { idx: number, model: BaseModelInfo, selected: boolean, onClick: () => void }) => {
    return (
      <button
        type="button"
        onClick={onClick}
        data-index={idx} data-id={model.id}
        data-roving-item
        aria-label={model.company ? `${model.name}, ${model.company}` : model.name}
        aria-current={selected ? "true" : undefined}
        className={`item w-full cursor-pointer my-1 px-2 py-1 text-left hover:bg-base-200 rounded-2xl border bg-base-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? "border-info" : "border-base-300"}`}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="pl-1 shrink-0">
              <DemandIndicator demand={model.demand} status={model?.status} />
            </div>
            {isExternalModel(model) && (
              <Tooltip text={"External Model"}>
                <FontAwesomeIcon
                  icon={faTriangleExclamation}
                  className="shrink-0 text-warning"
                />
              </Tooltip>
            )}
            <span className="font-medium truncate">{model.name}</span>
            <E2eeLock modelId={model.id} size={12} />
          </div>
          <div className="ml-2 flex shrink-0 items-center gap-1 text-accent">
            {model.input?.includes("image") && <Tooltip text={"Image Input"}><FontAwesomeIcon icon={faImage} /></Tooltip>}
            {model.input?.includes("video") && <Tooltip text={"Video Input"}><FontAwesomeIcon icon={faVideo} /></Tooltip>}
            {model.input?.includes("audio") && <Tooltip text={"Audio Input"}><FontAwesomeIcon icon={faMicrophone} /></Tooltip>}
            {model.input?.includes("arcana") && <Tooltip text={"Arcana Input"}><FontAwesomeIcon icon={faBookOpen} /></Tooltip>}
            {modelSupportsReasoning(model) && <Tooltip text={"Thinking"}><FontAwesomeIcon icon={faBrain} /></Tooltip>}
          </div>
        </div>
      </button>
    );
  });

  return (

    <div ref={dropdownRef} className={`w-full relative ${listOnly ? "flex min-h-0 flex-1 flex-col" : ""}`}>
      {/** Trigger/Input — suppressed when the caller supplies its own **/}
      {!listOnly && (
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setDropdownOpen(!dropdownOpen)}
        aria-expanded={dropdownOpen}
        aria-controls={panelId}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          if (dropdownOpen) searchRef.current?.focus();
          else setDropdownOpen(true);
        }}
        className={`border border-base-300
                  ${!inHeader && "shadow-md shadow-sm"}  
 w-full text-center desktop:w-full rounded-xl bg-base-100
                  px-1 py-2.5 lg:px-3
                  hover:border-primary/60 focus:ring-2 focus:ring-primary/30`}>
        <div id="trigger-content" className="flex justify-between">
          {/* Left section - allow to shrink */}
          <div className="flex items-center gap-2 min-w-0">
            <div className="pl-2">
              <DemandIndicator demand={selectedModel?.demand} status={selectedModel?.status} />
            </div>
            <span className="font-medium truncate">{selectedModel?.name}</span>
            <E2eeLock modelId={selectedModel?.id} size={13} />
          </div>

          <div className="flex items-center gap-2">
            {/* A phone has no room for the capability icons beside the model
                name; keep them from pushing the trigger wider than the screen. */}
            <div className="ml-2 hidden items-center gap-1 text-accent sm:flex">
              {selectedModel?.input?.includes("image") && <Tooltip text={"Image Input"} placement="bottom"><FontAwesomeIcon icon={faImage} /></Tooltip>}
              {selectedModel?.input?.includes("video") && <Tooltip text={"Video Input"} placement="bottom"><FontAwesomeIcon icon={faVideo} /></Tooltip>}
              {selectedModel?.input?.includes("audio") && <Tooltip text={"Audio Input"} placement="bottom"><FontAwesomeIcon icon={faMicrophone} /></Tooltip>}
              {selectedModel?.input?.includes("arcana") && <Tooltip text={"Arcana Input"} placement="bottom"><FontAwesomeIcon icon={faBookOpen} /></Tooltip>}
              {modelSupportsReasoning(selectedModel) && <Tooltip text={"Thinking"} placement="bottom"><FontAwesomeIcon icon={faBrain} /></Tooltip>}

            </div>
            <FontAwesomeIcon icon={faChevronDown} />
          </div>
        </div>

      </button>
      )}


      {/** Dropdown Panel — rendered inline when there is no trigger **/}
      <div
        id={panelId}
        role="region"
        aria-label={t("model_selector.choose_model")}
        onKeyDown={handlePanelKeyDown}
        className={listOnly
          ? "bg-base-100 w-full rounded-2xl pb-2 flex min-h-0 flex-1 flex-col"
          : `${dropdownOpen ? "" : "hidden"} ${inHeader ? "fixed left-0 top-12 w-screen" : "absolute"} flex flex-col max-h-[80dvh] bg-base-100 z-50 mt-1 w-full rounded-2xl border border-base-300 shadow-2xl dark:shadow-dark pb-4`}>

        <div className="px-3 pt-3 pb-2 shrink-0">
          <div className="flex items-center gap-2 rounded-xl border border-base-300 bg-base-200 px-3 py-2 text-xs text-base-content/70">
            <FontAwesomeIcon icon={faCircleInfo} className="text-accent" />
            <span>
              {t("model_selector.docs_hint_text")}{" "}
              <a
                className="text-accent underline font-medium"
                href={modelsDocsUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                {t("model_selector.docs_hint_link")}
              </a>
            </span>
          </div>
        </div>
        {/** Controls **/}
        <div className={`text-sm flex items-center gap-2 p-2 border-b border-base-300 shrink-0`}>
          <div className="relative flex-1 min-w-0">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/70" />
            <input
              ref={searchRef}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              type="text" placeholder="Search models…" aria-label={t("model_selector.search_models")}
              aria-describedby={hintId}
              autoComplete="off" className="input w-full pl-9 text-sm" />
            <p id={hintId} className="sr-only">{t("model_selector.keyboard_hint")}</p>
          </div>

          {/** Internal / external scope filter **/}
          {showScopeFilter && (
            <Menu as="div" className="relative inline-block shrink-0 text-left">

              <MenuButton className="inline-flex w-full justify-between items-center rounded-xl border border-base-300 bg-base-100 px-3 py-2 text-sm font-medium text-base-content/70 shadow-sm hover:bg-base-200 focus:outline-none focus:ring-2 focus:ring-primary/40" title={t("model_selector.scope_filter")}>
                <span className="hidden sm:block">
                  {t(scopeOptions.find((opt) => opt.value === modelScope)?.labelKey)}
                  <FontAwesomeIcon size="sm" icon={faChevronDown} className="ml-1" />
                </span>
                <span className="sm:hidden">
                  <FontAwesomeIcon icon={faFilter} />
                </span>
              </MenuButton>

              <MenuItems className="absolute right-0 mt-2 w-40 origin-top-right rounded-xl bg-base-100 shadow-lg ring-1 ring-black/5 focus:outline-none z-50">
                <div className="py-1">
                  {scopeOptions.map((option) => (
                    <MenuItem key={option.value}>
                      {({ close }) => (
                        <button
                          onClick={() => { setModelScope(option.value); close() }}
                          className={`data-focus:bg-base-200 rounded-xl block w-full px-4 py-2 text-left text-sm ${
                            modelScope === option.value
                              ? "text-accent font-medium"
                              : "text-base-content"
                          }`}
                        >
                          {t(option.labelKey)}
                        </button>
                      )}
                    </MenuItem>
                  ))}
                </div>
              </MenuItems>
            </Menu>
          )}
        </div>

        {/** Results List **/}
        <div
          ref={resultsRef}
          id="model-listbox" role="group" aria-label={t("model_selector.models")}
          className="px-2 flex-1 min-h-0 max-h-96 overflow-auto"
        >
          <div className="rounded-xl overflow-hidden">
            {groupedModels ? (
              groupedModels.map((group) => {
                // A group with a single model is shown directly, no folder.
                if (group.models.length <= 1) {
                  return (
                    <ListElement
                      key={group.models[0].id}
                      onClick={() => chooseModel(group.models[0])}
                      idx={0} model={group.models[0]} selected={selectedModel?.id === group.models[0].id} />
                  );
                }
                const open = !!openGroups[group.key];
                return (
                  <div key={group.key}>
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                      data-roving-item
                      aria-expanded={open}
                      className="flex w-full items-center gap-2 my-1 px-2 py-1 text-left cursor-pointer hover:bg-base-200 rounded-2xl border bg-base-100 border-base-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <FontAwesomeIcon
                        icon={open ? faChevronDown : faChevronRight}
                        className="text-[10px]"
                      />
                      <FontAwesomeIcon icon={faFolder} className="text-accent" />
                      <span className="font-medium truncate">{group.key}</span>
                      <span className="ml-auto text-[10px] font-normal text-base-content/70">
                        {group.models.length}
                      </span>
                    </button>
                    {open && (
                      <div>
                        {group.models.map((m, idx) => (
                          <ListElement
                            key={m.id}
                            onClick={() => chooseModel(m)}
                            idx={idx} model={m} selected={selectedModel?.id === m.id} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              filteredModelsList.map((m, idx) => (
                <ListElement
                  key={m.id}
                  onClick={() => chooseModel(m)}
                  idx={idx} model={m} selected={selectedModel?.id === m.id} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
